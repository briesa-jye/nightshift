"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Head } from "@/components/kit";
import { useToast } from "@/components/toast";
import { forget, useUser } from "@/lib/auth";
import { deleteWorkspace } from "@/lib/cloud";
import { download, useWorkspace, writeWorkspace } from "@/lib/store";
import { upgrade } from "@/lib/upgrade";
import { monthlyFee, money } from "@/lib/engine";
import type { Workspace } from "@/lib/types";

function Form({ w }: { w: Workspace }) {
  const { update } = useWorkspace();
  const toast = useToast();
  const router = useRouter();
  const account = useUser().user?.id;
  const [error, setError] = useState("");
  const a = w.agency;
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const approvers = get("approvers").split("\n").map((x) => x.trim()).filter(Boolean);
    const feePct = Number(get("feePct")), openingBalance = Number(get("openingBalance"));
    if (!approvers.length) return setError("Keep at least one approver.");
    const ackDays = Number(get("ackDays")), resolveDays = Number(get("resolveDays"));
    if (!(ackDays >= 0 && resolveDays >= 0)) return setError("Check the complaint timeframes.");
    if (!(feePct >= 0 && feePct <= 100) || !Number.isFinite(openingBalance)) return setError("Check the fee and opening balance.");
    setError("");
    update((c) => ({ ...c, agency: { ...c.agency, name: get("name") || c.agency.name, plan: get("plan") as "close" | "office", feePct, openingBalance, ackDays, resolveDays, approvers, signoff: get("signoff"), reminder: get("reminder"), followup: get("followup") } }));
    toast("Settings saved");
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try {
      const next = upgrade(JSON.parse(await file.text()) as Workspace);
      const lists = ["tenancies", "bank", "invoices", "requests", "inspections", "questions", "trades", "complaints", "safety", "recons", "ledger", "tasks", "supplierRules", "audit", "runs"] as const;
      if (next.v !== 1 || !next.agency?.approvers || lists.some((k) => !Array.isArray(next[k]))) throw new Error("shape");
      if (window.confirm("Replace this workspace with the backup?")) { writeWorkspace(next); toast("Backup restored"); }
    } catch { setError("That file is not a Nightshift backup."); }
  };
  const area = (name: "signoff" | "reminder" | "followup", label: string, rows: number) => (
    <div className="rec-field wide"><label htmlFor={name}>{label}</label><textarea id={name} name={name} rows={rows} defaultValue={a[name]} required /></div>
  );
  return (
    <>
      <Head title="Settings" sub={`Current fee: ${money(monthlyFee(w.tenancies.length, a.plan))} a month, ex GST. No billing happens in this preview.`} />
      <form className="card" onSubmit={save} key={JSON.stringify(a)}>
        <h3>Agency</h3>
        <div className="rec-grid">
          <div className="rec-field"><label htmlFor="name">Agency name</label><input id="name" name="name" defaultValue={a.name} required /></div>
          <div className="rec-field"><label htmlFor="plan">Plan</label><select id="plan" name="plan" defaultValue={a.plan}><option value="close">Close</option><option value="office">Back office</option></select></div>
          <div className="rec-field"><label htmlFor="feePct">Management fee (%)</label><input id="feePct" name="feePct" type="number" step="0.01" min="0" defaultValue={a.feePct} required /></div>
          <div className="rec-field"><label htmlFor="openingBalance">Trust bank opening balance ($)</label><input id="openingBalance" name="openingBalance" type="number" step="0.01" defaultValue={a.openingBalance} required /><small>Money already held that is not in the ledger will show as a difference.</small></div>
          <div className="rec-field"><label htmlFor="ackDays">Acknowledge complaints within (days)</label><input id="ackDays" name="ackDays" type="number" min="0" step="1" defaultValue={a.ackDays} required /></div>
          <div className="rec-field"><label htmlFor="resolveDays">Respond to complaints within (days)</label><input id="resolveDays" name="resolveDays" type="number" min="0" step="1" defaultValue={a.resolveDays} required /><small>Your own targets. Check what your state and your agency policy require.</small></div>
          <div className="rec-field wide"><label htmlFor="approvers">Named approvers, one per line</label><textarea id="approvers" name="approvers" rows={3} defaultValue={a.approvers.join("\n")} required /><small>Include your own sign-up name to approve from this browser.</small></div>
          {area("signoff", "Sign-off", 3)}{area("reminder", "Arrears reminder wording", 7)}{area("followup", "Arrears follow-up wording", 6)}
        </div>
        <p className="su-hint">You can use {"{tenant} {address} {amount} {days} {paidTo} {signoff}"}.</p>
        {error && <p className="rec-error" role="alert">{error}</p>}
        <div className="rec-acts"><button className="btn btn-dark" type="submit">Save</button></div>
      </form>
      <div className="card mt">
        <h3>Learned from your corrections</h3>
        {!w.supplierRules.length && !w.tenancies.some((t) => t.aliases.length) && <p className="soft mt">Nothing yet. Confirm a doubtful receipt or code an invoice.</p>}
        {w.supplierRules.map((r) => <div className="row-item" key={r.supplier}><div>{r.supplier}<small>Always coded as {r.category}</small></div><button className="linkbtn danger" onClick={() => update((c) => ({ ...c, supplierRules: c.supplierRules.filter((x) => x.supplier !== r.supplier) }))}>Forget</button></div>)}
        {w.tenancies.flatMap((t) => t.aliases.map((al) => <div className="row-item" key={t.id + al}><div>“{al}”<small>Pays for {t.address}</small></div><button className="linkbtn danger" onClick={() => update((c) => ({ ...c, tenancies: c.tenancies.map((x) => (x.id === t.id ? { ...x, aliases: x.aliases.filter((y) => y !== al) } : x)) }))}>Forget</button></div>))}
      </div>
      <div className="card mt">
        <h3>Your data</h3>
        <p className="soft mt">{account ? "Saved to your account, with a copy in this browser while you are signed in." : "Everything is stored in this browser only. Clearing browser data deletes it."}</p>
        <div className="q-acts mt">
          <button className="btn btn-sm btn-ghost-dark" onClick={() => download("nightshift-backup.json", JSON.stringify(w, null, 2), "application/json")}>Download backup</button>
          <label className="rec-field">Restore a backup<input type="file" accept=".json,application/json" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ""; }} /></label>
        </div>
      </div>
      <div className="card mt danger-zone">
        <h3>Delete workspace</h3>
        <p className="soft mt">{account ? "Removes the saved workspace from your account and signs you out. The sign-in itself stays." : "Removes every record from this browser."} This cannot be undone.</p>
        <button className="btn btn-sm btn-danger mt" onClick={async () => {
          if (!window.confirm("Delete everything in this workspace? This cannot be undone.")) return;
          try {
            if (account) await deleteWorkspace();
            else { forget(); writeWorkspace(null); }
            router.push("/");
          } catch { setError("Could not delete. Check your connection and try again."); }
        }}>Delete everything</button>
      </div>
    </>
  );
}
export default function Settings() {
  const { ws } = useWorkspace();
  return ws ? <Form w={ws} /> : null;
}
