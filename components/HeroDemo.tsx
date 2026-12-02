"use client";
import { useEffect, useState } from "react";

const runs = [
  { t: "Overnight run", s: "Example rent roll · 312 managements", steps: [["Receipts matched", "184 of 187"], ["Bank reconciliation", "Prepared"], ["Arrears reminders", "23 drafted"], ["Supplier invoices", "41 coded"]], end: "3 receipts need your eye" },
  { t: "Month end", s: "Example run · 30 November", steps: [["Fees raised", "Checked"], ["Bills allocated", "96"], ["Owner statements", "288 drafted"], ["Close checklist", "Complete"]], end: "Ready for you to approve" },
  { t: "Renewals", s: "Example run · next 90 days", steps: [["Leases expiring", "27 found"], ["Ledger history", "Attached"], ["Owner letters", "27 drafted"], ["Rent decision", "Left to you"]], end: "27 packs waiting" },
];

export default function HeroDemo() {
  const [r, setR] = useState(0);
  const [n, setN] = useState(4);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = n < 4
      ? setTimeout(() => setN(n + 1), 850)
      : setTimeout(() => {
          setOut(true);
          setTimeout(() => { setR((x) => (x + 1) % runs.length); setN(0); setOut(false); }, 450);
        }, 3200);
    return () => clearTimeout(t);
  }, [n]);
  const run = runs[r];
  return (
    <div className={`hero-cards ${out ? "out" : ""}`} aria-label="Illustration of an overnight run">
      <div className="ui-card hc-1">
        <div className="who"><span className="avatar">NS</span><div><b>{run.t}</b><small>{run.s}</small></div></div>
        <div className="hc-list">
          {run.steps.slice(0, n).map(([a, b]) => (
            <div className="hc-step" key={r + a}><span className="hc-label">{a}</span><span className="hc-detail">{b}</span></div>
          ))}
        </div>
      </div>
      <div className={`ui-card hc-2 ${n === 4 ? "ok" : ""}`}>
        <span className="dots3"><b /><b /><b /></span>
        <b className="hc-msg" key={String(n === 4) + r}>{n === 4 ? run.end : "Working…"}</b>
      </div>
    </div>
  );
}
