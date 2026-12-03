"use client";
import { useRef, useState } from "react";
import { Empty } from "@/components/kit";
import { useToast } from "@/components/toast";
import { useUser } from "@/lib/auth";
import { stamp, useWorkspace } from "@/lib/store";
import { approve, blocker, CATEGORIES, needsReview, release, reopen, sendBack, tradeProblem } from "@/lib/engine";
import type { Task, Workspace } from "@/lib/types";

const LABEL: Record<Task["kind"], string> = {
  receipt: "Receipt", arrears: "Arrears", notice: "Notice", invoice: "Coding", payment: "Payment", workorder: "Work order",
  renewal: "Renewal", inspection: "Inspection", reply: "Reply", fee: "Fee", disbursement: "Owner payment", complaint: "Complaint",
};
const ACTION: Partial<Record<Task["kind"], string>> = { payment: "I’ve paid it, record it", disbursement: "I’ve paid it, record it", fee: "I’ve transferred it, record it", arrears: "Approve wording", reply: "Approve wording", workorder: "Approve work order", complaint: "Approve acknowledgement" };
const SENDABLE: Task["kind"][] = ["arrears", "notice", "reply", "renewal", "workorder", "inspection", "disbursement", "complaint"];

/** Whoever is signed in. The engine refuses anyone not named as an approver in Settings. */
export function useApprover() {
  const { user } = useUser();
  return user?.name ?? "";
}

function Item({ task, w, open, toggle, desk }: { task: Task; w: Workspace; open: boolean; toggle: () => void; desk?: boolean }) {
  const { update } = useWorkspace();
  const who = useApprover();
  const toast = useToast();
  const [body, setBody] = useState<string | null>(null);
  const [pick, setPick] = useState(task.tenancyId ?? "");
  const [note, setNote] = useState("");
  const [trade, setTrade] = useState("");
  const [error, setError] = useState("");
  const opened = useRef(0);
  const text = body ?? task.body ?? "";
  const seconds = () => (opened.current ? Math.min(900, Math.round((Date.now() - opened.current) / 1000)) : 0);
  const needsProperty = task.kind === "receipt" || (task.kind === "invoice" && !task.tenancyId);

  const click = () => { if (!open) opened.current = Date.now(); setError(""); toggle(); };
  const ok = () => {
    const d = { who, ...stamp(), body: task.body === undefined ? undefined : text, tenancyId: pick || undefined, tradeId: trade || undefined, seconds: seconds() };
    const why = blocker(w, task, d);
    if (why) return setError(why);
    update((cur) => approve(cur, task.id, d));
    toast("Approved");
  };
  const pass = () => {
    const d = { now: stamp().now, seconds: seconds(), body: task.body === undefined ? undefined : text, tenancyId: pick || undefined, note };
    update((cur) => release(cur, task.id, d));
    toast("Released to the agency");
  };
  const back = () => { update((cur) => sendBack(cur, task.id, { who, now: stamp().now, seconds: seconds() }, note)); toast("Sent back"); };

  return (
    <div className="q">
      <button className="q-head" aria-expanded={open} onClick={click}>
        <span><b>{task.title}</b><small>{task.detail}</small></span>
        <span className={`pill-tag ${task.status !== "waiting" ? "" : task.check ? "medium" : ""}`}>{task.status === "waiting" ? (task.reviewed ? `${LABEL[task.kind]} · reviewed` : task.check ? `${LABEL[task.kind]} · check` : LABEL[task.kind]) : task.status}</span>
      </button>
      {open && (
        <div className="q-body">
          <div className="q-reason">{task.reason}{task.reviewed && ` Checked by Nightshift${task.reviewed.changed ? " and corrected" : ""}.${task.reviewed.note ? ` ${task.reviewed.note}` : ""}`}</div>
          {task.status === "waiting" && needsProperty && (
            <div className="rec-field"><label htmlFor={`p-${task.id}`}>Property</label>
              <select id={`p-${task.id}`} value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">Choose…</option>
                {w.tenancies.map((t) => <option key={t.id} value={t.id}>{t.code} · {t.address} · {t.tenant}</option>)}
              </select>
            </div>
          )}
          {task.status === "waiting" && task.kind === "workorder" && (
            <div className="rec-field"><label htmlFor={`t-${task.id}`}>Trade</label>
              <select id={`t-${task.id}`} value={trade} onChange={(e) => { setTrade(e.target.value); setError(""); }}>
                <option value="">Choose…</option>
                {w.trades.map((t) => { const bad = tradeProblem(t, stamp().today); return <option key={t.id} value={t.id}>{t.business} · {t.category}{bad ? ` · ${bad}` : ""}</option>; })}
              </select>
            </div>
          )}
          {task.body !== undefined && (task.status !== "waiting" ? <pre className="doc">{task.body}</pre>
            : task.kind === "invoice" ? (
              <div className="rec-field"><label htmlFor={`b-${task.id}`}>Category</label>
                <select id={`b-${task.id}`} value={text} onChange={(e) => setBody(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            ) : (
              <div className="rec-field"><label htmlFor={`b-${task.id}`}>Draft (edit as you like)</label>
                <textarea id={`b-${task.id}`} rows={Math.min(16, text.split("\n").length + 2)} value={text} onChange={(e) => setBody(e.target.value)} />
              </div>
            ))}
          {error && <p className="err" role="alert">{error}</p>}
          {desk && task.status === "waiting" && (
            <div className="q-acts">
              <div className="field"><input aria-label="Note for the agency" placeholder="Note for the agency (optional)" value={note} onChange={(e) => setNote(e.target.value)} /></div>
              <button className="btn btn-sm btn-dark" onClick={pass}>Release to agency</button>
            </div>
          )}
          {!desk && task.status === "waiting" && (
            <>
              <div className="q-acts">
                <button className="btn btn-sm btn-dark" onClick={ok}>{ACTION[task.kind] ?? "Approve"}</button>
                {SENDABLE.includes(task.kind) && task.body !== undefined && (
                  <button className="btn btn-sm btn-ghost-dark" onClick={() => navigator.clipboard.writeText(text).then(() => toast("Copied"), () => setError("Could not copy. Select the text instead."))}>Copy</button>
                )}
              </div>
              <div className="q-acts">
                <div className="field"><input aria-label="Reason for sending back" placeholder="Why send it back? (optional)" value={note} onChange={(e) => setNote(e.target.value)} /></div>
                <button className="btn btn-sm btn-ghost-dark" onClick={back}>Send back</button>
              </div>
            </>
          )}
          {task.status !== "waiting" && <small>{task.status === "approved" ? "Approved" : "Sent back"} by {task.by} on {new Date(task.at!).toLocaleString("en-AU")}{task.note ? `: ${task.note}` : ""}</small>}
          {task.status === "returned" && <div><button className="btn btn-sm btn-ghost-dark" onClick={() => update((cur) => reopen(cur, task.id, who, stamp().now))}>Reopen</button></div>}
        </div>
      )}
    </div>
  );
}

export default function Queue({ w, tasks, empty = "Nothing waiting", desk }: { w: Workspace; tasks: Task[]; empty?: string; desk?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  // The agency never sees an item our reviewer has not finished with; the desk sees only those.
  const shown = tasks.filter((t) => needsReview(t) === Boolean(desk));
  if (!shown.length) return <Empty title={empty} />;
  return <>{shown.map((t) => <Item desk={desk} key={t.id} task={t} w={w} open={open === t.id} toggle={() => setOpen(open === t.id ? null : t.id)} />)}</>;
}
