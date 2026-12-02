"use client";
import Link from "next/link";
import { Head, Stat } from "@/components/kit";
import { useToast } from "@/components/toast";
import { stamp, useWorkspace } from "@/lib/store";
import { arrears, money, nice, reconcile, runOvernight } from "@/lib/engine";
import Queue from "./Queue";

export function RunButton() {
  const { update } = useWorkspace();
  const toast = useToast();
  return (
    <button className="btn btn-dark" onClick={() => {
      update((w) => {
        const s = stamp();
        const next = runOvernight(w, s.today, s.now);
        toast(next.runs[0].created ? `${next.runs[0].created} new items prepared` : "Nothing new to prepare");
        return next;
      });
    }}>Run the shift now</button>
  );
}

export default function Today() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const { today } = stamp();
  const waiting = w.tasks.filter((t) => t.status === "waiting");
  const urgent = waiting.filter((t) => t.check);
  const late = w.tenancies.map((t) => arrears(t, today)).filter((a) => a.step);
  const r = reconcile(w);
  const steps: [string, boolean, string][] = [
    ["Add your properties", w.tenancies.length > 0, "/dashboard/tenancies"],
    ["Import a bank statement", w.bank.length > 0, "/dashboard/import"],
    ["Run the shift", w.runs.length > 0, "/dashboard"],
    ["Approve the first item", w.tasks.some((t) => t.status === "approved"), "/dashboard/approvals"],
  ];
  return (
    <>
      <Head title="Today" sub={`${nice(today)}. ${w.runs[0] ? `Last run ${new Date(w.runs[0].at).toLocaleString("en-AU")}.` : "No run yet."} In this preview you start the run yourself.`}><RunButton /></Head>
      {steps.some((s) => !s[1]) && (
        <div className="card onboard">
          <h3>Getting started</h3>
          <div className="onboard-steps">
            {steps.map(([label, done, href]) => <Link key={label} href={href} className={`ob ${done ? "done" : ""}`}><span className="tick">{done ? "✓" : ""}</span><b>{label}</b></Link>)}
          </div>
        </div>
      )}
      <div className="p-grid g4">
        <Stat dark label="Waiting for you" value={waiting.length} note={`${urgent.length} marked to check`} />
        <Stat label="Behind on rent" value={late.length} note={money(late.reduce((s, a) => s + a.owing, 0))} />
        <Stat label="Unallocated deposits" value={money(r.unallocated)} note="Cleared by approving receipts" />
        <Stat label="Reconciliation difference" value={money(r.difference)} note={r.difference === 0 ? "Books agree" : "Needs attention"} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Check these first</h3><Link href="/dashboard/approvals">All approvals</Link></div>
        <Queue w={w} tasks={(urgent.length ? urgent : waiting).slice(0, 6)} empty={w.runs.length ? "Nothing waiting" : "Run the shift to prepare your queue"} />
      </div>
    </>
  );
}
