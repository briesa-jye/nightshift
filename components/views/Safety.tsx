"use client";
import { useState } from "react";
import { Empty, FormModal, Head, type Field } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { dueState, nice } from "@/lib/engine";

const TYPES = ["Smoke alarm", "Gas appliances", "Electrical", "Pool barrier", "Other"];

export default function Safety() {
  const { ws: w, update } = useWorkspace();
  const [adding, setAdding] = useState(false);
  if (!w) return null;
  const { today } = stamp();
  const fields: Field[] = [
    { name: "tenancyId", label: "Property", type: "select", required: true, wide: true, options: w.tenancies.map((t) => [t.id, `${t.code} · ${t.address}`]) },
    { name: "type", label: "Check", type: "select", options: TYPES.map((x) => [x, x]) },
    { name: "due", label: "Due", type: "date", required: true },
  ];
  const open = w.safety.filter((s) => !s.done).sort((a, b) => a.due.localeCompare(b.due));
  const done = w.safety.filter((s) => s.done);
  const address = (id: string) => w.tenancies.find((t) => t.id === id)?.address ?? "Removed property";
  return (
    <>
      <Head title="Safety checks" sub="Due dates you set for each property. Intervals and rules differ by state: confirm yours."><button className="btn btn-dark" disabled={!w.tenancies.length} onClick={() => setAdding(true)}>Add check</button></Head>
      <div className="card">
        <div className="card-head"><h3>Coming up</h3></div>
        {!open.length ? <Empty title="Nothing scheduled" /> : open.map((s) => { const state = dueState(s.due, today); return (
          <div className="row-item" key={s.id}>
            <div>{s.type}<small>{address(s.tenancyId)} · due {nice(s.due)}</small></div>
            <div className="q-acts">
              <span className={`pill-tag ${state === "Overdue" ? "high" : state === "Due soon" ? "medium" : ""}`}>{state}</span>
              <button className="btn btn-sm btn-ghost-dark" onClick={() => update((c) => ({ ...c, safety: c.safety.map((x) => (x.id === s.id ? { ...x, done: today } : x)) }))}>Done today</button>
            </div>
          </div>
        ); })}
      </div>
      {done.length > 0 && <div className="card mt"><div className="card-head"><h3>Completed</h3></div>{done.map((s) => <div className="row-item" key={s.id}><div>{s.type}<small>{address(s.tenancyId)} · done {nice(s.done!)}</small></div></div>)}</div>}
      {adding && <FormModal title="Add a safety check" fields={fields} onClose={() => setAdding(false)} onSubmit={(v) => {
        update((c) => ({ ...c, seq: c.seq + 1, safety: [...c.safety, { id: `h${c.seq}`, tenancyId: v.tenancyId, type: v.type, due: v.due }] }));
        setAdding(false);
      }} />}
    </>
  );
}
