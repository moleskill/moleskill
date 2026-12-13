import Link from "next/link";
export { Skeleton } from "./primitives";
export { Modal, ConfirmSheet } from "./sheet";
export { ToastProvider } from "./toast";
export { AudioPlayer } from "./audio-player";

export function PageHeader({ title, subtitle, action }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode }) {
  return <header className="dashboard-page-heading"><div><h1 className="page-title">{title}</h1>{subtitle && <p className="page-subtitle">{subtitle}</p>}</div>{action && <div className="page-header-action">{action}</div>}</header>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`app-card ${className}`}>{children}</section>;
}

export function Button({ children, className = "", variant = "primary", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  return <button {...props} className={`btn ${variant === "primary" ? "btn-primary" : "btn-ghost"} ${className}`}>{children}</button>;
}

export function IconButton({ label, children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...props} type={props.type ?? "button"} className={`btn-icon app-icon-button ${className}`} aria-label={label} title={label}>{children}</button>;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={`input ${props.className ?? ""}`} />; }
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={`input ${props.className ?? ""}`} />; }
export function Checkbox(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} type="checkbox" className={`app-checkbox ${props.className ?? ""}`} />; }
export function Badge({ children, className = "" }: { children: React.ReactNode; className?: string }) { return <span className={`app-badge ${className}`}>{children}</span>; }

export function Tabs({ items, active, onChange, className = "" }: { items: { href?: string; label: React.ReactNode; id: string }[]; active: string; onChange?: (id: string) => void; className?: string }) {
  const keyNav = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!onChange || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    const index = items.findIndex((item) => item.id === active);
    const next = (index + (event.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    onChange(items[next]!.id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };
  return <nav className={`app-tabs ${className}`} role="tablist" onKeyDown={keyNav}>{items.map((item) => onChange ? <button key={item.id} type="button" role="tab" aria-selected={active === item.id} tabIndex={active === item.id ? 0 : -1} className={active === item.id ? "is-active" : ""} onClick={() => onChange(item.id)}>{item.label}</button> : <Link key={item.id} href={item.href ?? "#"} role="tab" aria-selected={active === item.id} className={active === item.id ? "is-active" : ""}>{item.label}</Link>)}</nav>;
}

export function EmptyState({ title, description, action }: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode }) {
  return <section className="app-empty-state"><h2>{title}</h2>{description && <p>{description}</p>}{action}</section>;
}
