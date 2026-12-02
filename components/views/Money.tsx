"use client";
import { useState } from "react";
import { Empty, FormModal, Head, Stat } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { money, nice, reconcile } from "@/lib/engine";
import { parseAmount } from "@/lib/csv";
import Queue from "./Queue";
import { RunButton } from "./Today";

export default function Money() {
  const { ws: w, update } = useWorkspace();
  const [add, setAdd] = useState<"bank" | "invoice" | null>(null);
  const [error, setError] = useState("");
  if (!w) return null;
  const r = reconcile(w);
  const options: [string, string][] = [["", "Not set"], ...w.tenancies.map((t): [string, string] => [t.id, `${t.code} · ${t.address}`])];
  const name = (id?: string) => w.tenancies.find((t) => t.id === id)?.address ?? "—";
  const save = (v: Record<string, string>) => {
    const amount = parseAmount(v.amount);
    if (!amount || amount <= 0) return setError("Enter an amount above zero.");
    update((c) => add === "bank"
      ? { ...c, seq: c.seq + 1, bank: [...c.bank, { id: `b${c.seq}`, date: v.date, description: v.description, amount }] }
      : { ...c, seq: c.seq + 1, invoices: [...c.invoices, { id: `i${c.seq}`, date: v.date, supplier: v.supplier, description: v.description, amount, tenancyId: v.tenancyId || undefined }] });
    setAdd(null);
  };
  return (
    <>
      <Head title="Money" sub="Receipts, supplier invoices and the reconciliation. You move the money from your own bank.">
        <button className="btn btn-ghost-dark" onClick={() => { setError(""); setAdd("bank"); }}>Add deposit</button>
        <button className="btn btn-ghost-dark" onClick={() => { setError(""); setAdd("invoice"); }}>Add invoice</button>
        <RunButton />
      </Head>
      <div className="p-grid g4">
        <Stat label="Bank balance" value={money(r.bank)} note="Opening balance plus every line" />
        <Stat label="Cash book" value={money(r.cashbook)} note="Opening balance plus ledger" />
        <Stat label="Unallocated" value={money(r.unallocated)} />
        <Stat dark label="Difference" value={money(r.difference)} note={r.difference === 0 ? "Reconciled" : "Does not reconcile"} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>To approve</h3></div>
        <Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && ["receipt", "invoice", "payment"].includes(t.kind))} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Bank lines</h3></div>
        {!w.bank.length ? <Empty title="No bank lines">Import a statement or add a deposit.</Empty> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Description</th><th>Date</th><th>Allocated to</th><th className="r">Amount</th></tr></thead>
            <tbody>{[...w.bank].reverse().map((l) => <tr key={l.id}><td><b>{l.description}</b></td><td data-l="Date">{nice(l.date)}</td><td data-l="Allocated to">{l.receiptedTo ? name(l.receiptedTo) : <span className="pill-tag medium">Unallocated</span>}</td><td className="r" data-l="Amount">{money(l.amount)}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Supplier invoices</h3></div>
        {!w.invoices.length ? <Empty title="No invoices" /> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Supplier</th><th>Property</th><th>Category</th><th>Status</th><th className="r">Amount</th></tr></thead>
            <tbody>{[...w.invoices].reverse().map((i) => <tr key={i.id}><td><b>{i.supplier}</b><small>{i.description}</small></td><td data-l="Property">{name(i.tenancyId)}</td><td data-l="Category">{i.category ?? "Not coded"}</td><td data-l="Status">{i.paid ? `Paid ${nice(i.paid)}` : "Open"}</td><td className="r" data-l="Amount">{money(i.amount)}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
      {add && (
        <FormModal title={add === "bank" ? "Add a deposit" : "Add a supplier invoice"} error={error} onClose={() => setAdd(null)} onSubmit={save} fields={[
          { name: "date", label: "Date", type: "date", value: stamp().today, required: true },
          { name: "amount", label: "Amount ($)", type: "number", step: "0.01", required: true },
          ...(add === "invoice" ? [{ name: "supplier", label: "Supplier", required: true }, { name: "tenancyId", label: "Property", type: "select" as const, options }] : []),
          { name: "description", label: add === "bank" ? "Bank description" : "What it is for", required: true, wide: true },
        ]} />
      )}
    </>
  );
}
