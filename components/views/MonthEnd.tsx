"use client";
import { Head } from "@/components/kit";
import { useToast } from "@/components/toast";
import { download, stamp, useWorkspace } from "@/lib/store";
import { held, monthEndChecklist, prepareMonthEnd, reconcile } from "@/lib/engine";
import { toCsv } from "@/lib/csv";
import Queue from "./Queue";

export default function MonthEnd() {
  const { ws: w, update } = useWorkspace();
  const toast = useToast();
  if (!w) return null;
  const list = monthEndChecklist(w);
  const month = stamp().today.slice(0, 7);
  const pack = () => {
    const r = reconcile(w);
    const sum = (id: string, type: string) => w.ledger.filter((e) => e.tenancyId === id && e.type === type && e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
    download(`close-pack-${month}.csv`, toCsv([
      ["Close pack", w.agency.name, month], [],
      ["Bank balance", r.bank], ["Cash book", r.cashbook], ["Unallocated", r.unallocated], ["Difference", r.difference], [],
      ["Reference", "Address", "Owner", "Rent received", "Bills", "Fees", "Paid to owner", "Still held"],
      ...w.tenancies.map((t) => [t.code, t.address, t.owner, sum(t.id, "rent"), sum(t.id, "bill"), sum(t.id, "fee"), sum(t.id, "disbursement"), held(w, t.id)]), [],
      ["Checklist", "Done", "Note"], ...list.map((c) => [c.label, c.ok ? "Yes" : "No", c.note]),
    ]));
  };
  return (
    <>
      <Head title="Month end" sub={`${month}. Clear receipts and invoices first, then prepare fees, owner payments and statements.`}>
        <button className="btn btn-ghost-dark" onClick={pack}>Download close pack</button>
        <button className="btn btn-dark" onClick={() => update((c) => { const s = stamp(); toast("Month end prepared"); return prepareMonthEnd(c, s.today, s.now); })}>Prepare month end</button>
      </Head>
      <div className="card">
        <div className="card-head"><h3>Close checklist</h3><span className="pill-tag">{list.filter((c) => c.ok).length} of {list.length}</span></div>
        {list.map((c) => <div className="check-row" key={c.label}><span className={`chk ${c.ok ? "on" : ""}`} aria-label={c.ok ? "Done" : "Not done"}>{c.ok ? "✓" : ""}</span>{c.label}<small>{c.note}</small></div>)}
      </div>
      <div className="card mt"><div className="card-head"><h3>1. Management fees</h3></div><Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && t.kind === "fee")} /></div>
      <div className="card mt"><div className="card-head"><h3>2. Owner payments and statements</h3></div><Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && t.kind === "disbursement")} /></div>
    </>
  );
}
