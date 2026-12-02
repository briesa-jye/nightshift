"use client";
import { useState } from "react";
import { Empty, FormModal, Head } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { nice } from "@/lib/engine";
import type { AmlChecks } from "@/lib/types";
import Queue from "./Queue";
import { RunButton } from "./Today";

const LABELS: [keyof AmlChecks, string][] = [["identity", "Identity document sighted"], ["address", "Proof of address"], ["ownership", "Beneficial ownership established"], ["screening", "Sanctions and PEP screening done"], ["funds", "Source of funds recorded"]];

export default function Aml() {
  const { ws: w, update } = useWorkspace();
  const [adding, setAdding] = useState(false);
  if (!w) return null;
  return (
    <>
      <Head title="AML files" sub="A working checklist, not a compliance program. Confirm what your program requires. Do not store identity documents or real client details in this preview.">
        <button className="btn btn-ghost-dark" onClick={() => setAdding(true)}>Open a file</button><RunButton />
      </Head>
      <div className="card"><div className="card-head"><h3>Complete files awaiting your rating</h3></div><Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && t.kind === "aml")} /></div>
      {!w.aml.length ? <div className="card mt"><Empty title="No files yet" /></div> : (
        <div className="p-grid g2 mt">
          {w.aml.map((f) => (
            <div className="card" key={f.id}>
              <div className="card-head"><div><h3>{f.client}</h3><small>{f.role} · opened {nice(f.opened)}</small></div><span className={`pill-tag ${f.risk === "High" ? "high" : ""}`}>{f.risk ? `${f.risk} risk` : `${Object.values(f.checks).filter(Boolean).length} of 5`}</span></div>
              {LABELS.map(([k, label]) => (
                <label className="check-row" key={k}>
                  <input type="checkbox" checked={f.checks[k]} disabled={!!f.risk} onChange={(e) => update((c) => ({ ...c, aml: c.aml.map((x) => (x.id === f.id ? { ...x, checks: { ...x.checks, [k]: e.target.checked } } : x)) }))} />
                  {label}
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
      {adding && (
        <FormModal title="Open a due diligence file" onClose={() => setAdding(false)} fields={[{ name: "client", label: "Client or entity name", required: true, wide: true }, { name: "role", label: "Role", type: "select", options: [["Seller", "Seller"], ["Buyer", "Buyer"]] }]}
          onSubmit={(v) => { update((c) => ({ ...c, seq: c.seq + 1, aml: [...c.aml, { id: `f${c.seq}`, client: v.client, role: v.role as "Seller" | "Buyer", opened: stamp().today, checks: { identity: false, address: false, ownership: false, screening: false, funds: false } }] })); setAdding(false); }} />
      )}
    </>
  );
}
