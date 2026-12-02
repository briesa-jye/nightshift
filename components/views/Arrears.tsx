"use client";
import { Empty, Head, Stat } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { arrears, money, nice } from "@/lib/engine";
import Queue from "./Queue";
import { RunButton } from "./Today";

export default function Arrears() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const { today } = stamp();
  const rows = w.tenancies.map((t) => ({ t, a: arrears(t, today) })).filter((x) => x.a.step).sort((a, b) => b.a.days - a.a.days);
  return (
    <>
      <Head title="Arrears" sub="Reminder from day 1, follow-up from day 4, notice draft from day 14. A person approves every one."><RunButton /></Head>
      <div className="p-grid g3">
        <Stat dark label="Outstanding" value={money(rows.reduce((s, x) => s + x.a.owing, 0))} />
        <Stat label="Tenancies behind" value={rows.length} note={`of ${w.tenancies.length}`} />
        <Stat label="14 days or more" value={rows.filter((x) => x.a.step === "Notice").length} />
      </div>
      <div className="card mt">
        {!rows.length ? <Empty title="Nobody is behind" /> : (
          <div className="tbl-wrap"><table className="tbl tbl-stack">
            <thead><tr><th>Tenant</th><th>Paid to</th><th>Days</th><th>Next step</th><th className="r">Owing</th></tr></thead>
            <tbody>{rows.map(({ t, a }) => <tr key={t.id}><td><b>{t.tenant}</b><small>{t.address}</small></td><td data-l="Paid to">{nice(t.paidTo)}</td><td data-l="Days">{a.days}</td><td data-l="Next step"><span className={`pill-tag ${a.step === "Notice" ? "high" : a.step === "Follow-up" ? "medium" : ""}`}>{a.step}</span></td><td className="r" data-l="Owing">{money(a.owing)}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
      <div className="card mt">
        <div className="card-head"><h3>Drafts to approve</h3></div>
        <Queue w={w} tasks={w.tasks.filter((t) => t.status === "waiting" && (t.kind === "arrears" || t.kind === "notice"))} />
      </div>
    </>
  );
}
