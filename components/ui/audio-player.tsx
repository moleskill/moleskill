"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

type Copy = { playAudio: string; pauseAudio: string; seekAudio: string; audioVolume: string; audioSpeed: string; audioUnavailable: string; audioSkipBack: string; audioSkipForward: string };

function stamp(value: number) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const seconds = Math.floor(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function AudioPlayer({ src, meetingId, durationSec, label, copy, audioRef, waveformEnabled = false }: { src: string; meetingId?: string; durationSec: number | null; label: string; copy: Copy; audioRef?: RefObject<HTMLAudioElement | null>; waveformEnabled?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [resolvedSource, setResolvedSource] = useState({ source: src, url: src });
  const resolvedSrc = resolvedSource.source === src ? resolvedSource.url : src;
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(0);
  const [actualDuration, setActualDuration] = useState<number | null>(null);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const duration = actualDuration && Number.isFinite(actualDuration) ? actualDuration : durationSec ?? 0;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const savedVolume = localStorage.getItem("moleskill-audio-volume");
        const savedSpeed = Number(localStorage.getItem("moleskill-audio-speed"));
        if (savedVolume !== null && Number.isFinite(Number(savedVolume))) setVolume(Math.min(1, Math.max(0, Number(savedVolume))));
        if ([0.75, 1, 1.25, 1.5, 2].includes(savedSpeed)) setSpeed(savedSpeed);
      } catch { /* storage may be unavailable */ }
      setPreferencesReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    if (audio.current) { audio.current.volume = volume; audio.current.playbackRate = speed; }
    try { localStorage.setItem("moleskill-audio-volume", String(volume)); localStorage.setItem("moleskill-audio-speed", String(speed)); } catch { /* storage may be unavailable */ }
  }, [volume, speed, preferencesReady]);

  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      const active = (event as CustomEvent<HTMLAudioElement>).detail;
      if (active !== audio.current) { audio.current?.pause(); setPlaying(false); }
    };
    window.addEventListener("moleskill:audio-play", onOtherPlay);
    return () => window.removeEventListener("moleskill:audio-play", onOtherPlay);
  }, []);

  useEffect(() => {
    let disposed = false;
    if (!waveformEnabled || !resolvedSrc) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(resolvedSrc, { signal: controller.signal });
        if (!response.ok) throw new Error(`audio_fetch_${response.status}`);
        const declaredLength = Number(response.headers.get("content-length") ?? 0);
        if (declaredLength > 35 * 1024 * 1024) return;
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > 35 * 1024 * 1024) return;
        const context = new AudioContext();
        try {
          const decoded = await context.decodeAudioData(bytes);
          const channel = decoded.getChannelData(0);
          const bins = 140;
          const step = Math.max(1, Math.floor(channel.length / bins));
          const values = Array.from({ length: bins }, (_, index) => {
            const end = Math.min(channel.length, (index + 1) * step);
            let peak = 0;
            for (let sample = index * step; sample < end; sample += 1) peak = Math.max(peak, Math.abs(channel[sample]));
            return peak;
          });
          if (!disposed) {
            setPeaks(values);
            setActualDuration(decoded.duration);
          }
        } finally { await context.close(); }
      } catch (error) {
        if (!disposed && !(error instanceof DOMException && error.name === "AbortError")) setPeaks([]);
      }
    })();
    return () => { disposed = true; controller.abort(); };
  }, [resolvedSrc, waveformEnabled]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || !peaks.length) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(element.clientWidth * ratio));
    const height = Math.max(1, Math.floor(element.clientHeight * ratio));
    element.width = width; element.height = height;
    context.clearRect(0, 0, width, height);
    const gap = Math.max(1, ratio);
    const barWidth = Math.max(1, width / peaks.length - gap);
    const progress = duration > 0 ? current / duration : 0;
    peaks.forEach((peak, index) => {
      const barHeight = Math.max(2 * ratio, peak * height * .88);
      context.fillStyle = index / peaks.length <= progress ? "#5135d6" : "#c8c4df";
      context.globalAlpha = .45 + peak * .55;
      context.fillRect(index * (width / peaks.length), (height - barHeight) / 2, barWidth, barHeight);
    });
    context.globalAlpha = 1;
  }, [peaks, current, duration]);

  const toggle = async () => {
    const player = audio.current;
    if (!player) return;
    if (!resolvedSrc && meetingId) {
      setLoading(true);
      try {
        const response = await fetch(`/api/meetings/${encodeURIComponent(meetingId)}/audio-url`, { cache: "no-store" });
        const data = await response.json() as { url?: string };
        if (!response.ok || !data.url) throw new Error("audio_url_unavailable");
        setResolvedSource({ source: src, url: data.url });
        player.src = data.url;
        player.load();
        await player.play();
      } catch { setFailed(true); }
      finally { setLoading(false); }
      return;
    }
    if (player.paused) { try { await player.play(); } catch { setFailed(true); } }
    else player.pause();
  };

  return <div className="custom-audio-player" aria-label={label}>
    <audio ref={(element) => { audio.current = element; if (audioRef) audioRef.current = element; }} src={resolvedSrc || undefined} preload="none" onLoadedMetadata={(event) => {
      const value = event.currentTarget.duration;
      if (Number.isFinite(value) && value > 0) setActualDuration(value);
    }} onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)} onPlay={(event) => { setFailed(false); setPlaying(true); window.dispatchEvent(new CustomEvent("moleskill:audio-play", { detail: event.currentTarget })); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} />
    <button type="button" className="audio-play-button" aria-label={playing ? copy.pauseAudio : copy.playAudio} title={playing ? copy.pauseAudio : copy.playAudio} aria-busy={loading} disabled={loading} onClick={() => void toggle()}>
      {loading ? <svg className="audio-loading-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="34 16" /></svg> : playing ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zm5 0h3v14h-3z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8c0-.8.9-1.3 1.6-.9l11 7.2a1.1 1.1 0 0 1 0 1.8l-11 7.2c-.7.4-1.6-.1-1.6-.9z" /></svg>}
    </button>
    <div className="audio-skip"><button type="button" aria-label={copy.audioSkipBack} title={copy.audioSkipBack} onClick={() => { if (audio.current) audio.current.currentTime = Math.max(0, audio.current.currentTime - 10); }}>−10</button><button type="button" aria-label={copy.audioSkipForward} title={copy.audioSkipForward} onClick={() => { if (audio.current) audio.current.currentTime = Math.min(duration || Infinity, audio.current.currentTime + 10); }}>+10</button></div>
    <div className="audio-timeline">
      <canvas ref={canvas} className="audio-waveform" aria-hidden="true" />
      <input aria-label={copy.seekAudio} type="range" min="0" max={Math.max(duration, 0.01)} step="0.1" value={Math.min(current, duration || 0)} onChange={(event) => {
        const next = Number(event.currentTarget.value); setCurrent(next); if (audio.current) audio.current.currentTime = next;
      }} />
    </div>
    {failed ? <span className="audio-time" role="status">{copy.audioUnavailable}</span> : <span className="audio-time" aria-live="off">{stamp(current)} / {stamp(duration)}</span>}
    <details className="audio-volume-control"><summary aria-label={copy.audioVolume} title={copy.audioVolume}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12.5-.5a5 5 0 0 1 0 7m2.5-9.5a9 9 0 0 1 0 12" /></svg></summary><label><span className="sr-only">{copy.audioVolume}</span><input aria-label={copy.audioVolume} type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => { const next = Number(event.currentTarget.value); setVolume(next); if (audio.current) audio.current.volume = next; }} /></label></details>
    <label className="audio-speed-control"><span className="sr-only">{copy.audioSpeed}</span><select aria-label={copy.audioSpeed} value={speed} onChange={(event) => { const next = Number(event.currentTarget.value); setSpeed(next); if (audio.current) audio.current.playbackRate = next; }}><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
  </div>;
}
