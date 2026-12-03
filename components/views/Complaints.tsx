"use client";
import { useState } from "react";
import { Empty, FormModal, Head, type Field } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { addDays, nice, resolveComplaint } from "@/lib/engine";
import type { Complaint } from "@/lib/types";
import Queue, { useApprover } from "./Queue";
import { RunButton } from "./Today";

export default function Complaints() {
  const { ws: w, update } = useWorkspace();
  const who = useApprover();
  const [adding, setAdding] = useState(false);
  const [closing, setClosing] = useState<Complaint | null>(null);
  const [error, setError] = useState("");
  if (!w) return null;
  const { today } = stamp();
  const fields: Field[] = [
    { name: "from", label: "From", required: true },
    { name: "role", label: "They are a", type: "select", options: ["Tenant", "Owner", "Neighbour", "Other"].map((r) => [r, r]) },
    { name: "tenancyId", label: "Property", type: "select", wide: true, options: [["", "Not about one property"], ...w.tenancies.map((t): [string, string] => [t.id, `${t.code} · ${t.address}`])] },
    { name: "date", label: "Received", type: "date", value: today, required: true },
    { name: "text", label: "The complaint", type: "textarea", required: true },
  ];
  const state = (c: Complaint) => c.resolved ? "Resolved" : today > addDays(c.date, w.agency.resolveDays) ? "Response overdue" : !c.acknowledged ? (today > addDays(c.date, w.agency.ackDays) ? "Acknowledgement overdue" : "New") : "Open";
  return (
    <>
      <Head title="Complaints" sub="Every complaint, its due dates and how it ended. The shift drafts the acknowledgement; a person deals with the rest.">
        <button className="btn btn-ghost-dark" onClick={() => setAdding(true)}>Log complaint</button>
        <RunButton />
      </Head>
      <div className="card"><div className="card-head"><h3>Acknowledgements to approve</h3></div><Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && t.kind === "complaint")} /></div>
      <div className="card mt">
        <div className="card-head"><h3>Register</h3></div>
        {!w.complaints.length ? <Empty title="No complaints logged" /> : [...w.complaints].reverse().map((c) => (
          <div className="row-item" key={c.id}>
            <div>{c.from} · {c.role}
              <small>{w.tenancies.find((t) => t.id === c.tenancyId)?.address ?? "General"} · received {nice(c.date)}{c.resolved ? ` · resolved ${nice(c.resolved)} by ${c.by}` : ` · respond by ${nice(addDays(c.date, w.agency.resolveDays))}`}</small>
              <small>“{c.text}”</small>
              {c.resolution && <small>Outcome: {c.resolution}</small>}
            </div>
            <div className="q-acts">
              <span className={`pill-tag ${state(c).includes("overdue") ? "high" : c.resolved ? "" : "medium"}`}>{state(c)}</span>
              {!c.resolved && <button className="btn btn-sm btn-ghost-dark" onClick={() => { setError(""); setClosing(c); }}>Resolve</button>}
            </div>
          </div>
        ))}
      </div>
      {adding && <FormModal title="Log a complaint" fields={fields} onClose={() => setAdding(false)} onSubmit={(v) => {
        update((c) => ({ ...c, seq: c.seq + 1, complaints: [...c.complaints, { id: `c${c.seq}`, date: v.date, from: v.from, role: v.role as Complaint["role"], text: v.text, tenancyId: v.tenancyId || undefined }] }));
        setAdding(false);
      }} />}
      {closing && <FormModal title={`Resolve: ${closing.from}`} submit="Mark resolved" error={error} fields={[{ name: "resolution", label: "What was done", type: "textarea", required: true }]} onClose={() => setClosing(null)} onSubmit={(v) => {
        if (!w.agency.approvers.includes(who)) return setError("Only a named approver can resolve a complaint.");
        const s = stamp();
        update((c) => resolveComplaint(c, closing.id, v.resolution, who, s.today, s.now));
        setClosing(null);
      }} />}
    </>
  );
}
