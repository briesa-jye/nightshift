"use client";
import { Empty, Head } from "@/components/kit";
import { download, useWorkspace } from "@/lib/store";
import { toCsv } from "@/lib/csv";

export default function AuditLog() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  return (
    <>
      <Head title="Audit log" sub="Who did what, and when. The latest 2,000 events are kept in this preview.">
        <button className="btn btn-ghost-dark" disabled={!w.audit.length} onClick={() => download("audit-log.csv", toCsv([["When", "Who", "Action", "Detail"], ...w.audit.map((a) => [a.at, a.who, a.action, a.detail])]))}>Download CSV</button>
      </Head>
      <div className="card">
        {!w.audit.length ? <Empty title="Nothing logged yet" /> : w.audit.slice(0, 200).map((a) => <div className="row-item" key={a.id}><div><b>{a.action}</b> · {a.detail}<small>{a.who}</small></div><small style={{ whiteSpace: "nowrap" }}>{new Date(a.at).toLocaleString("en-AU")}</small></div>)}
      </div>
    </>
  );
}
