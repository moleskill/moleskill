"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { House, RefreshCw, Wifi, WifiOff } from "lucide-react";

export type ErrorCopy = {
  title: string;
  body: string;
  retry: string;
  home: string;
  offlineTitle: string;
  offlineBody: string;
  checkConnection: string;
};

export function ErrorState({ copy, retry, embedded = false }: { copy: ErrorCopy; retry: () => void; embedded?: boolean }) {
  const [online, setOnline] = useState(true);
  const Shell = embedded ? "div" : "main";

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <Shell className="global-error-page">
      <section className="global-error-card" role="alert">
        <div className={`global-error-illustration ${online ? "is-online" : "is-offline"}`} aria-hidden="true">
          <span className="global-error-cloud"><span className="global-error-cloud-icon">{online ? <Wifi size={36} strokeWidth={1.7} /> : <WifiOff size={36} strokeWidth={1.7} />}</span></span>
          <i className="global-error-spark global-error-spark-one" />
          <i className="global-error-spark global-error-spark-two" />
          <i className="global-error-spark global-error-spark-three" />
        </div>
        <span className="global-error-brand">MoleSkill</span>
        <h1>{online ? copy.title : copy.offlineTitle}</h1>
        <p className="global-error-description">{online ? copy.body : copy.offlineBody}</p>
        <div className="global-error-actions">
          <button className="global-error-retry" onClick={retry}><RefreshCw size={17} />{online ? copy.retry : copy.checkConnection}</button>
          <Link className="global-error-home" href="/"><House size={17} />{copy.home}</Link>
        </div>
        {!online && <p className="global-error-hint" role="status">Когда соединение восстановится, нажмите «{copy.checkConnection}».</p>}
      </section>
    </Shell>
  );
}
