"use client";
import { useState, type FormEvent } from "react";
import { Empty, Head, Stat } from "@/components/kit";
import { useToast } from "@/components/toast";
import { download, stamp, useWorkspace } from "@/lib/store";
import { money, nice, reconBlocker, round, signReconciliation, trustPosition } from "@/lib/engine";
import { parseAmount, toCsv } from "@/lib/csv";
import { useApprover } from "./Queue";

export default function Trust() {
  const { ws: w, update } = useWorkspace();
  const who = useApprover();
  const toast = useToast();
  const [statement, setStatement] = useState("");
  const [error, setError] = useState("");
  const [pick, setPick] = useState("");
  if (!w) return null;
  const p = trustPosition(w);
  const property = w.tenancies.find((t) => t.id === pick) ?? w.tenancies[0];
  const signed = w.ledger.filter((e) => e.tenancyId === property?.id).map((e) => ({ ...e, signed: e.type === "rent" ? e.amount : -e.amount }));
  const rows = signed.map((e, i) => ({ ...e, running: round(signed.slice(0, i + 1).reduce((sum, x) => sum + x.signed, 0)) }));
  const sign = (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(statement) ?? NaN;
    const why = reconBlocker(w, value, who);
    if (why) return setError(why);
    const s = stamp();
    update((c) => signReconciliation(c, value, who, s.today, s.now));
    setStatement("");
    setError("");
    toast("Reconciliation signed");
  };
  const trial = () => download(`trial-balance-${stamp().today}.csv`, toCsv([
    ["Trial balance", w.agency.name, stamp().today], [],
    ["Reference", "Address", "Owner", "Balance"],
    ...p.properties.map((x) => [x.tenancy.code, x.tenancy.address, x.tenancy.owner, x.balance]),
    ["", "Unallocated deposits", "", p.unallocated], ["", "Opening money not in a ledger", "", p.opening], ["", "Removed properties", "", p.orphaned], ["", "Total", "", p.ledgers],
  ]));
  const journal = () => download(`ledger-${stamp().today}.csv`, toCsv([
    ["Date", "Reference", "Address", "Type", "Amount", "Memo"],
    ...w.ledger.map((e) => { const t = w.tenancies.find((x) => x.id === e.tenancyId); return [e.date, t?.code ?? "", t?.address ?? "Removed property", e.type, e.type === "rent" ? e.amount : -e.amount, e.memo]; }),
  ]));

  return (
    <>
      <Head title="Trust account" sub="Bank statement, cash book and ledgers, side by side. This does not replace your trust accounting software or your audit.">
        <button className="btn btn-ghost-dark" onClick={trial}>Download trial balance</button>
        <button className="btn btn-ghost-dark" onClick={journal}>Download ledger</button>
      </Head>
      <div className="p-grid g3">
        <Stat label="Cash book" value={money(p.cashbook)} note="Opening balance plus every bank line" />
        <Stat label="Ledgers" value={money(p.ledgers)} note="Properties, unallocated and opening" />
        <Stat dark label="Difference" value={money(round(p.cashbook - p.ledgers))} note={Math.abs(p.cashbook - p.ledgers) < 0.005 ? "They agree" : "Find this before signing"} />
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Three-way reconciliation</h3></div>
        <form onSubmit={sign}>
          <div className="rec-field"><label htmlFor="statement">Balance on your bank statement today ($)</label><input id="statement" inputMode="decimal" value={statement} onChange={(e) => { setStatement(e.target.value); setError(""); }} /></div>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="q-acts mt"><button className="btn btn-sm btn-dark" type="submit">Sign off as {who || "approver"}</button></div>
        </form>
        {w.recons.slice(0, 6).map((r) => <div className="row-item" key={r.id}><div>{nice(r.date)}<small>Signed by {r.by}</small></div><b>{money(r.balance)}</b></div>)}
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Trial balance</h3></div>
        {!w.tenancies.length ? <Empty title="No properties yet" /> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Ledger</th><th>Owner</th><th className="r">Balance</th></tr></thead>
            <tbody>
              {p.properties.map((x) => <tr key={x.tenancy.id}><td><b>{x.tenancy.address}</b><small>{x.tenancy.code}</small></td><td data-l="Owner">{x.tenancy.owner}{x.balance < 0 && <span className="pill-tag high"> Overdrawn</span>}</td><td className="r" data-l="Balance">{money(x.balance)}</td></tr>)}
              <tr><td><b>Unallocated deposits</b></td><td data-l="Owner">Suspense</td><td className="r" data-l="Balance">{money(p.unallocated)}</td></tr>
              {p.opening !== 0 && <tr><td><b>Opening money not in a ledger</b></td><td data-l="Owner"><span className="pill-tag medium">Assign this</span></td><td className="r" data-l="Balance">{money(p.opening)}</td></tr>}
              {p.orphaned !== 0 && <tr><td><b>Removed properties</b></td><td data-l="Owner">Still held</td><td className="r" data-l="Balance">{money(p.orphaned)}</td></tr>}
            </tbody>
            <tfoot><tr><td>Total</td><td /><td className="r">{money(p.ledgers)}</td></tr></tfoot>
          </table></div>
        )}
      </div>
      {property && (
        <div className="card mt">
          <div className="card-head"><h3>Property ledger</h3></div>
          <div className="rec-field"><label htmlFor="property">Property</label>
            <select id="property" value={property.id} onChange={(e) => setPick(e.target.value)}>{w.tenancies.map((t) => <option key={t.id} value={t.id}>{t.code} · {t.address}</option>)}</select>
          </div>
          {!rows.length ? <Empty title="No transactions yet" /> : (
            <div className="tbl-wrap mt"><table className="tbl tbl-stack">
              <thead><tr><th>Memo</th><th>Date</th><th>Type</th><th className="r">Amount</th><th className="r">Balance</th></tr></thead>
              <tbody>{rows.map((e) => <tr key={e.id}><td><b>{e.memo}</b></td><td data-l="Date">{nice(e.date)}</td><td data-l="Type">{e.type}</td><td className="r" data-l="Amount">{money(e.signed)}</td><td className="r" data-l="Balance">{money(e.running)}</td></tr>)}</tbody>
            </table></div>
          )}
        </div>
      )}
    </>
  );
}
