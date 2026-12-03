"use client";
import { Head, Stat } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { COSTS, money, monthlyFee, reviewStats } from "@/lib/engine";

export default function Metrics() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const decided = w.tasks.filter((t) => t.status !== "waiting");
  const approved = decided.filter((t) => t.status === "approved");
  const minutes = decided.reduce((s, t) => s + (t.seconds ?? 0), 0) / 60;
  const edited = decided.length ? Math.round(((decided.length - approved.length) / decided.length) * 100) : 0;
  const per = w.tenancies.length ? minutes / w.tenancies.length : 0;
  const r = reviewStats(w, stamp().today.slice(0, 7));
  const kinds = [...new Set(w.tasks.map((t) => t.kind))];
  return (
    <>
      <Head title="Metrics" sub="The figures that decide whether this works. Time is counted from opening an item to deciding it, capped at 15 minutes." />
      <div className="p-grid g4">
        <Stat dark label="Reviewer minutes per property" value={r.per.toFixed(2)} note="This month. About 3.9 gives 50% margin, 2.0 gives 70%" />
        <Stat label="Modelled gross margin" value={r.reviewed ? `${Math.round(r.margin * 100)}%` : "—"} note={r.reviewed ? `At $${COSTS.reviewerHour} an hour and $${COSTS.softwarePerProperty.toFixed(2)} software` : "Review something first"} />
        <Stat label="Straight to the agency" value={`${Math.round(r.straight * 100)}%`} note="No reviewer needed" />
        <Stat label="Corrected by reviewer" value={`${r.corrected} of ${r.reviewed}`} />
      </div>
      <div className="p-grid g4 mt">
        <Stat label="Approval minutes per property" value={per.toFixed(2)} note="All time, in this workspace" />
        <Stat label="Items decided" value={decided.length} note={`${approved.length} approved`} />
        <Stat label="Sent back" value={`${edited}%`} note="Lower is better" />
        <Stat label="Fee at this size" value={money(monthlyFee(w.tenancies.length, w.agency.plan))} note="A month, ex GST" />
      </div>
      <div className="card mt">
        <div className="tbl-wrap"><table className="tbl tbl-stack">
          <thead><tr><th>Work</th><th>Waiting</th><th>Approved</th><th>Sent back</th><th className="r">Minutes</th></tr></thead>
          <tbody>{kinds.map((k) => { const of = w.tasks.filter((t) => t.kind === k); return <tr key={k}><td><b style={{ textTransform: "capitalize" }}>{k}</b></td><td data-l="Waiting">{of.filter((t) => t.status === "waiting").length}</td><td data-l="Approved">{of.filter((t) => t.status === "approved").length}</td><td data-l="Sent back">{of.filter((t) => t.status === "returned").length}</td><td className="r" data-l="Minutes">{(of.reduce((s, t) => s + (t.seconds ?? 0), 0) / 60).toFixed(1)}</td></tr>; })}</tbody>
        </table></div>
      </div>
      <p className="disc">Approval minutes are the agency’s time. Reviewer minutes are ours. In this preview one person plays both, and a small sample rent roll makes per-property figures far rougher than a real month.</p>
    </>
  );
}
