"use client";
import Link from "next/link";
import { Head, Stat } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { arrears, forAgency, money, needsReview, nice, reconcile } from "@/lib/engine";
import Queue from "./Queue";

export default function Today() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const { today } = stamp();
  const yours = forAgency(w.tasks);
  const urgent = yours.filter((t) => t.check);
  const checking = w.tasks.filter(needsReview).length;
  const late = w.tenancies.map((t) => arrears(t, today)).filter((a) => a.step);
  const r = reconcile(w);
  const steps: [string, boolean, string][] = [
    ["Add your properties", w.tenancies.length > 0, "/dashboard/tenancies"],
    ["Send in a bank statement", w.bank.length > 0, "/dashboard/import"],
    ["Make your first decision", w.tasks.some((t) => t.status === "approved"), "/dashboard/approvals"],
  ];
  return (
    <>
      <Head title="Morning report" sub={`${nice(today)}. The work is prepared as it arrives. You decide; we do the rest.`} />
      {steps.some((s) => !s[1]) && (
        <div className="card onboard">
          <h3>Getting started</h3>
          <div className="onboard-steps">
            {steps.map(([label, done, href]) => <Link key={label} href={href} className={`ob ${done ? "done" : ""}`}><span className="tick">{done ? "✓" : ""}</span><b>{label}</b></Link>)}
          </div>
        </div>
      )}
      <div className="p-grid g4">
        <Stat dark label="Ready for your decision" value={yours.length} note={`${urgent.length} marked to check`} />
        <Stat label="With our reviewer" value={checking} note="Reaches you once checked" />
        <Stat label="Behind on rent" value={late.length} note={money(late.reduce((s, a) => s + a.owing, 0))} />
        <Stat label="Reconciliation difference" value={money(r.difference)} note={r.difference === 0 ? "Books agree" : "Needs attention"} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Decide these first</h3><Link href="/dashboard/approvals">All approvals</Link></div>
        <Queue w={w} tasks={(urgent.length ? urgent : yours).slice(0, 6)} empty={w.tenancies.length ? "Nothing needs you" : "Add your properties to begin"} />
      </div>
    </>
  );
}
