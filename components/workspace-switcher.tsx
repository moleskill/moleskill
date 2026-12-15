"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, UserRound, UsersRound } from "lucide-react";
import { switchWorkspace } from "@/app/actions/workspace";

type Item = { id: string; name: string; personal: boolean };

export function WorkspaceSwitcher({ items, currentId, label, personalLabel }: { items: Item[]; currentId: string; label: string; personalLabel: string }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const current = items.find((item) => item.id === currentId);
  const currentName = current?.personal ? personalLabel : current?.name ?? personalLabel;
  const WorkspaceIcon = current?.personal ? UserRound : UsersRound;
  const alternatives = items.filter((item) => item.id !== currentId);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function chooseWorkspace(workspaceId: string) {
    setOpen(false);
    start(async () => {
      const result = await switchWorkspace(workspaceId);
      if (result.ok) router.refresh();
      else setOpen(true);
    });
  }

  return (
    <div ref={rootRef} className="ws-switcher" title={currentName}>
      <button
        type="button"
        className="ws-switcher-trigger"
        aria-label={`${label}: ${currentName}`}
        aria-expanded={open}
        aria-controls="ws-options"
        disabled={pending}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={`ws-switcher-icon ${current?.personal ? "is-personal" : "is-shared"}`} aria-hidden="true">
          {pending ? <LoaderCircle className="ws-switcher-loader" size={17} /> : <WorkspaceIcon size={17} strokeWidth={1.9} />}
        </span>
      </button>
      {open && alternatives.length > 0 && (
        <div id="ws-options" className="ws-switcher-options" role="group" aria-label={label}>
          {alternatives.map((workspace) => {
            const OptionIcon = workspace.personal ? UserRound : UsersRound;
            const name = workspace.personal ? personalLabel : workspace.name;
            return (
              <button
                key={workspace.id}
                type="button"
                className={`ws-switcher-option ${workspace.personal ? "is-personal" : "is-shared"}`}
                title={name}
                aria-label={`${label}: ${name}`}
                disabled={pending}
                onClick={() => chooseWorkspace(workspace.id)}
              >
                <OptionIcon size={17} strokeWidth={1.9} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
