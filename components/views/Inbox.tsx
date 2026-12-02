"use client";
import { useState } from "react";
import { FormModal, Head, type Field } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import Queue from "./Queue";
import { RunButton } from "./Today";

type Add = "request" | "inspection" | "question";

export default function Inbox() {
  const { ws: w, update } = useWorkspace();
  const [add, setAdd] = useState<Add | null>(null);
  if (!w) return null;
  const property: Field = { name: "tenancyId", label: "Property", type: "select", required: true, wide: true, options: w.tenancies.map((t) => [t.id, `${t.code} · ${t.address}`]) };
  const fields: Record<Add, Field[]> = {
    request: [property, { name: "text", label: "What the tenant reported", type: "textarea", required: true }],
    inspection: [property, { name: "date", label: "Inspection date", type: "date", value: stamp().today, required: true }, { name: "text", label: "Your notes, one per line", type: "textarea", required: true }],
    question: [property, { name: "from", label: "From", required: true, wide: true }, { name: "text", label: "Their question", type: "textarea", required: true }],
  };
  const titles: Record<Add, string> = { request: "Log a maintenance request", inspection: "Add inspection notes", question: "Log an owner question" };
  const save = (v: Record<string, string>) => {
    update((c) => {
      const base = { date: v.date || stamp().today, tenancyId: v.tenancyId };
      const n = { ...c, seq: c.seq + 1 };
      if (add === "request") n.requests = [...c.requests, { ...base, id: `q${c.seq}`, text: v.text }];
      if (add === "inspection") n.inspections = [...c.inspections, { ...base, id: `n${c.seq}`, notes: v.text }];
      if (add === "question") n.questions = [...c.questions, { ...base, id: `m${c.seq}`, from: v.from, text: v.text }];
      return n;
    });
    setAdd(null);
  };
  const waiting = (kind: string) => w.tasks.filter((t) => t.status === "waiting" && t.kind === kind);
  const sections: [string, Add | null, string][] = [["Maintenance", "request", "workorder"], ["Inspections", "inspection", "inspection"], ["Owner questions", "question", "reply"], ["Lease renewals", null, "renewal"]];
  return (
    <>
      <Head title="Inbox" sub="Add what came in, then run the shift to get drafts. Renewals appear 90 days before a lease ends."><RunButton /></Head>
      {sections.map(([title, kind, task]) => (
        <div className="card mt" key={title}>
          <div className="card-head"><h3>{title}</h3>{kind && <button className="btn btn-sm btn-ghost-dark" disabled={!w.tenancies.length} onClick={() => setAdd(kind)}>Add</button>}</div>
          <Queue w={w} tasks={waiting(task)} />
        </div>
      ))}
      {add && <FormModal title={titles[add]} fields={fields[add]} onClose={() => setAdd(null)} onSubmit={save} />}
    </>
  );
}
