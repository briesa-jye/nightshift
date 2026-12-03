"use client";
import { useState } from "react";
import Link from "next/link";
import { Head } from "@/components/kit";
import { download, stamp, useWorkspace } from "@/lib/store";
import { parseCsv, toCsv } from "@/lib/csv";
import { importRows, TEMPLATES, type ImportKind } from "@/lib/importers";

const KINDS: [ImportKind, string, string][] = [["tenancies", "Properties", "Do this first."], ["bank", "Bank deposits", "Date, description, amount."], ["invoices", "Supplier invoices", "Add the property reference if you know it."]];

export default function Import() {
  const { ws: w, update } = useWorkspace();
  const [result, setResult] = useState<{ title: string; errors: string[] } | null>(null);
  if (!w) return null;
  const read = async (kind: ImportKind, file?: File) => {
    if (!file) return;
    if (file.size > 1_000_000) return setResult({ title: "That file is over 1 MB, too large for this preview.", errors: [] });
    const rows = parseCsv(await file.text());
    if (!rows.length) return setResult({ title: "No rows found. Use the template’s headings.", errors: [] });
    let summary = { title: "", errors: [] as string[] };
    update((c) => {
      const r = importRows(c, kind, rows);
      summary = { title: `${r.added} added, ${r.skipped} already there, ${r.errors.length} rejected.`, errors: r.errors };
      const s = stamp();
      return { ...r.workspace, seq: r.workspace.seq + 1, audit: [{ id: `a${r.workspace.seq}`, at: s.now, who: "Import", action: "Imported", detail: `${file.name}: ${summary.title}` }, ...r.workspace.audit] };
    });
    setResult(summary);
  };
  return (
    <>
      <Head title="Import" sub="CSV only, read in your browser. With an account, the imported rows are saved online. Use made-up data in this preview." />
      {result && <div className={`flash ${result.errors.length ? "bad" : "ok"}`} role="status"><span>{result.title} {result.errors.slice(0, 5).join(" · ")}</span><Link href="/dashboard">Go to Today</Link></div>}
      <div className="p-grid g3">
        {KINDS.map(([kind, title, note]) => (
          <div className="card" key={kind}>
            <h3>{title}</h3>
            <p className="soft">{note}</p>
            <div className="rec-field mt"><label htmlFor={`f-${kind}`}>CSV file</label><input id={`f-${kind}`} type="file" accept=".csv,text/csv" onChange={(e) => { read(kind, e.target.files?.[0]); e.target.value = ""; }} /></div>
            <button className="linkbtn mt" onClick={() => download(`${kind}-template.csv`, toCsv(TEMPLATES[kind]))}>Download template</button>
          </div>
        ))}
      </div>
    </>
  );
}
