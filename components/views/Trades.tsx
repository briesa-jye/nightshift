"use client";
import { useState } from "react";
import { Empty, FormModal, Head, type Field } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { CATEGORIES, nice, tradeProblem } from "@/lib/engine";
import type { Trade } from "@/lib/types";
import Queue from "./Queue";

export default function Trades() {
  const { ws: w, update } = useWorkspace();
  const [edit, setEdit] = useState<Trade | "new" | null>(null);
  if (!w) return null;
  const { today } = stamp();
  const t = edit && edit !== "new" ? edit : undefined;
  const fields: Field[] = [
    { name: "business", label: "Business name", required: true, value: t?.business, wide: true },
    { name: "category", label: "Trade", type: "select", value: t?.category, options: CATEGORIES.map((c) => [c, c]) },
    { name: "phone", label: "Phone", value: t?.phone }, { name: "email", label: "Email", value: t?.email },
    { name: "licence", label: "Licence number", value: t?.licence },
    { name: "licenceExpiry", label: "Licence expires", type: "date", value: t?.licenceExpiry },
    { name: "insuranceExpiry", label: "Public liability expires", type: "date", value: t?.insuranceExpiry },
  ];
  const save = (v: Record<string, string>) => {
    update((c) => t
      ? { ...c, trades: c.trades.map((x) => (x.id === t.id ? { ...x, ...(v as Omit<Trade, "id">) } : x)) }
      : { ...c, seq: c.seq + 1, trades: [...c.trades, { ...(v as Omit<Trade, "id">), id: `s${c.seq}` }] });
    setEdit(null);
  };
  const jobs = w.requests.filter((r) => r.closed && r.tradeId && !r.completed);
  return (
    <>
      <Head title="Trades" sub="Who you send work to. Anyone with an expired licence or insurance date cannot be given a work order."><button className="btn btn-dark" onClick={() => setEdit("new")}>Add trade</button></Head>
      <div className="card"><div className="card-head"><h3>Work orders to approve</h3></div><Queue w={w} tasks={w.tasks.filter((x) => x.status === "waiting" && x.kind === "workorder")} /></div>
      <div className="card mt">
        <div className="card-head"><h3>Jobs in progress</h3></div>
        {!jobs.length ? <Empty title="No open jobs" /> : jobs.map((r) => (
          <div className="row-item" key={r.id}>
            <div>{w.tenancies.find((x) => x.id === r.tenancyId)?.address ?? "Removed property"}<small>{w.trades.find((x) => x.id === r.tradeId)?.business ?? "Removed trade"} · {r.text}</small></div>
            <button className="btn btn-sm btn-ghost-dark" onClick={() => update((c) => ({ ...c, requests: c.requests.map((x) => (x.id === r.id ? { ...x, completed: today } : x)) }))}>Mark done</button>
          </div>
        ))}
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Register</h3></div>
        {!w.trades.length ? <Empty title="No trades yet">Add one before approving a work order.</Empty> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Business</th><th>Licence</th><th>Insurance</th><th>Status</th><th /></tr></thead>
            <tbody>{w.trades.map((x) => { const bad = tradeProblem(x, today); return (
              <tr key={x.id}>
                <td><b>{x.business}</b><small>{x.category}{x.phone ? ` · ${x.phone}` : ""}</small></td>
                <td data-l="Licence">{x.licenceExpiry ? nice(x.licenceExpiry) : "Not recorded"}</td>
                <td data-l="Insurance">{x.insuranceExpiry ? nice(x.insuranceExpiry) : "Not recorded"}</td>
                <td data-l="Status"><span className={`pill-tag ${bad ? "high" : !x.insuranceExpiry ? "medium" : ""}`}>{bad ? "Do not use" : !x.insuranceExpiry ? "Check insurance" : "OK"}</span></td>
                <td className="r"><button className="linkbtn" onClick={() => setEdit(x)}>Edit</button></td>
              </tr>
            ); })}</tbody>
          </table></div>
        )}
      </div>
      {edit && <FormModal title={t ? "Edit trade" : "Add a trade"} fields={fields} onClose={() => setEdit(null)} onSubmit={save}
        onDelete={t ? () => { if (window.confirm(`Remove ${t.business}?`)) { update((c) => ({ ...c, trades: c.trades.filter((x) => x.id !== t.id) })); setEdit(null); } } : undefined} />}
    </>
  );
}
