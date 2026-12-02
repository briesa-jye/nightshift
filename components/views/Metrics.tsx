"use client";
import { Head, Stat } from "@/components/kit";
import { useWorkspace } from "@/lib/store";
import { money, monthlyFee } from "@/lib/engine";

export default function Metrics() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const decided = w.tasks.filter((t) => t.status !== "waiting");
  const approved = decided.filter((t) => t.status === "approved");
  const minutes = decided.reduce((s, t) => s + (t.seconds ?? 0), 0) / 60;
  const edited = decided.length ? Math.round(((decided.length - approved.length) / decided.length) * 100) : 0;
  const per = w.tenancies.length ? minutes / w.tenancies.length : 0;
  const kinds = [...new Set(w.tasks.map((t) => t.kind))];
  return (
    <>
      <Head title="Metrics" sub="The figures that decide whether this works. Time is counted from opening an item to deciding it, capped at 15 minutes." />
      <div className="p-grid g4">
        <Stat dark label="Approval minutes per property" value={per.toFixed(2)} note="All time, in this workspace" />
        <Stat label="Items decided" value={decided.length} note={`${approved.length} approved`} />
        <Stat label="Sent back" value={`${edited}%`} note="Lower is better" />
        <Stat label="Fee at this size" value={money(monthlyFee(w.tenancies.length, w.agency.plan))} note="A month, ex GST" />
      </div>
      <div className="card mt">
        <div className="tbl-wrap"><table className="tbl tbl-stack">
          <thead><tr><th>Work</th><th>Waiting</th><th>Approved</th><th>Sent back</th><th className="r">Minutes</th></tr></thead>
          <tbody>{kinds.map((k) => { const of = w.tasks.filter((t) => t.kind === k); return <tr key={k}><td><b style={{ textTransform: "capitalize" }}>{k === "aml" ? "AML" : k}</b></td><td data-l="Waiting">{of.filter((t) => t.status === "waiting").length}</td><td data-l="Approved">{of.filter((t) => t.status === "approved").length}</td><td data-l="Sent back">{of.filter((t) => t.status === "returned").length}</td><td className="r" data-l="Minutes">{(of.reduce((s, t) => s + (t.seconds ?? 0), 0) / 60).toFixed(1)}</td></tr>; })}</tbody>
        </table></div>
      </div>
      <p className="disc">This is the agency’s approval time. The business model’s other measure, Nightshift reviewer time, needs a reviewer service that this preview does not have.</p>
    </>
  );
}
