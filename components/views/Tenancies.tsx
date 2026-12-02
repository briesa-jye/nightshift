"use client";
import { useState } from "react";
import { Empty, FormModal, Head } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { addDays, held, money, nice } from "@/lib/engine";
import { parseAmount } from "@/lib/csv";
import type { Tenancy } from "@/lib/types";

export default function Tenancies() {
  const { ws: w, update } = useWorkspace();
  const [edit, setEdit] = useState<Tenancy | "new" | null>(null);
  const [ledger, setLedger] = useState("");
  const [find, setFind] = useState("");
  const [error, setError] = useState("");
  if (!w) return null;
  const cur = edit && edit !== "new" ? edit : undefined;
  const list = w.tenancies.filter((t) => `${t.code} ${t.address} ${t.owner} ${t.tenant}`.toLowerCase().includes(find.toLowerCase()));
  const close = () => { setEdit(null); setError(""); };
  const save = (v: Record<string, string>) => {
    const rent = parseAmount(v.rent);
    if (!rent || rent <= 0) return setError("Weekly rent must be above zero.");
    if (w.tenancies.some((t) => t.id !== cur?.id && t.code.toLowerCase() === v.code.toLowerCase())) return setError("Another property already uses that reference.");
    const data = { code: v.code, address: v.address, owner: v.owner, tenant: v.tenant, rent, paidTo: v.paidTo, leaseEnd: v.leaseEnd };
    update((c) => cur
      ? { ...c, tenancies: c.tenancies.map((t) => (t.id === cur.id ? { ...t, ...data } : t)) }
      : { ...c, seq: c.seq + 1, tenancies: [...c.tenancies, { ...data, id: `t${c.seq}`, credit: 0, aliases: [] }] });
    close();
  };
  const used = (id: string) => w.ledger.some((e) => e.tenancyId === id) || w.invoices.some((i) => i.tenancyId === id);
  const remove = () => {
    if (!cur) return;
    if (used(cur.id)) return setError("This property has ledger entries or invoices, so it is kept for your records.");
    if (!window.confirm(`Delete ${cur.address}?`)) return;
    const gone = (x: { tenancyId?: string }) => x.tenancyId !== cur.id;
    update((c) => ({ ...c, tenancies: c.tenancies.filter((t) => t.id !== cur.id), requests: c.requests.filter(gone), inspections: c.inspections.filter(gone), questions: c.questions.filter(gone), tasks: c.tasks.filter((t) => t.status !== "waiting" || gone(t)) }));
    close();
  };
  const entries = w.ledger.filter((e) => e.tenancyId === ledger);
  return (
    <>
      <Head title="Tenancies" sub="The bank reference is how receipts are matched, so make sure tenants use it."><button className="btn btn-dark" onClick={() => setEdit("new")}>Add property</button></Head>
      <div className="toolbar"><div className="field"><input aria-label="Search properties" placeholder="Search address, owner, tenant or reference" value={find} onChange={(e) => setFind(e.target.value)} /></div></div>
      <div className="card">
        {!list.length ? <Empty title={w.tenancies.length ? "No match" : "No properties yet"}>{!w.tenancies.length && "Add one, or import a CSV."}</Empty> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Property</th><th>Tenant</th><th>Rent / week</th><th>Paid to</th><th>Lease ends</th><th>Held</th><th /></tr></thead>
            <tbody>{list.map((t) => (
              <tr key={t.id}>
                <td><b>{t.address}</b><small>{t.code} · {t.owner}</small></td>
                <td data-l="Tenant">{t.tenant}</td><td data-l="Rent / week">{money(t.rent)}</td><td data-l="Paid to">{nice(t.paidTo)}</td><td data-l="Lease ends">{nice(t.leaseEnd)}</td>
                <td data-l="Held"><button className="linkbtn" aria-expanded={ledger === t.id} onClick={() => setLedger(ledger === t.id ? "" : t.id)}>{money(held(w, t.id))}</button></td>
                <td className="act r"><button className="edit-btn" aria-label={`Edit ${t.address}`} onClick={() => setEdit(t)}>✎</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {ledger && (
        <div className="card mt">
          <div className="card-head"><h3>Ledger: {w.tenancies.find((t) => t.id === ledger)?.address}</h3><button className="x-btn" aria-label="Close ledger" onClick={() => setLedger("")}>×</button></div>
          {!entries.length ? <Empty title="No entries" /> : entries.map((e) => <div className="row-item" key={e.id}><div>{e.memo}<small>{nice(e.date)} · {e.type}</small></div><b>{money(e.type === "rent" ? e.amount : -e.amount)}</b></div>)}
        </div>
      )}
      {edit && (
        <FormModal title={cur ? "Edit property" : "Add a property"} error={error} onClose={close} onSubmit={save} onDelete={cur ? remove : undefined} fields={[
          { name: "address", label: "Address", value: cur?.address, required: true, wide: true },
          { name: "code", label: "Bank reference", value: cur?.code, required: true },
          { name: "rent", label: "Weekly rent ($)", type: "number", step: "0.01", value: cur?.rent, required: true },
          { name: "owner", label: "Owner", value: cur?.owner, required: true },
          { name: "tenant", label: "Tenant", value: cur?.tenant, required: true },
          { name: "paidTo", label: "Rent paid to", type: "date", value: cur?.paidTo ?? stamp().today, required: true },
          { name: "leaseEnd", label: "Lease ends", type: "date", value: cur?.leaseEnd ?? addDays(stamp().today, 364), required: true },
        ]} />
      )}
    </>
  );
}
