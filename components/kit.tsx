"use client";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

export function Head({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="p-head">
      <div><h1>{title}</h1><p>{sub}</p></div>
      {children && <div className="q-acts">{children}</div>}
    </div>
  );
}
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="empty"><b>{title}</b>{children}</div>;
export const Stat = ({ label, value, note, dark }: { label: string; value: ReactNode; note?: string; dark?: boolean }) => (
  <div className={`card ${dark ? "dark" : ""}`}><span className="eyebrow">{label}</span><div className="stat-big">{value}</div>{note && <div className="delta">{note}</div>}</div>
);

export type Field = { name: string; label: string; type?: "text" | "number" | "date" | "textarea" | "select"; options?: [string, string][]; value?: string | number; required?: boolean; wide?: boolean; step?: string; min?: number };

/** Native <dialog>: focus trapping and Escape come from the browser. */
export function FormModal({ title, fields, submit = "Save", onSubmit, onClose, onDelete, error }: {
  title: string; fields: Field[]; submit?: string; error?: string;
  onSubmit: (v: Record<string, string>) => void; onClose: () => void; onDelete?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()])));
  };
  return (
    <dialog ref={ref} className="wiz rec" onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title}>
      <h3>{title}</h3>
      <button type="button" className="wiz-x" aria-label="Close" onClick={onClose}>×</button>
      <form onSubmit={send}>
        <div className="rec-grid">
          {fields.map((f) => (
            <div key={f.name} className={`rec-field ${f.wide || f.type === "textarea" ? "wide" : ""}`}>
              <label htmlFor={`f-${f.name}`}>{f.label}</label>
              {f.type === "textarea" ? <textarea id={`f-${f.name}`} name={f.name} rows={5} defaultValue={f.value} required={f.required} />
                : f.type === "select" ? <select id={`f-${f.name}`} name={f.name} defaultValue={f.value} required={f.required}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                : <input id={`f-${f.name}`} name={f.name} type={f.type ?? "text"} step={f.step} min={f.min} defaultValue={f.value} required={f.required} />}
            </div>
          ))}
        </div>
        {error && <p className="rec-error" role="alert">{error}</p>}
        <div className="rec-acts">
          {onDelete && <button type="button" className="linkbtn danger" onClick={onDelete}>Delete</button>}
          <button type="button" className="btn btn-ghost-dark" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-dark">{submit}</button>
        </div>
      </form>
    </dialog>
  );
}
