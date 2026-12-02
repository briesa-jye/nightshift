"use client";
import { useState } from "react";
import { Head } from "@/components/kit";
import { useToast } from "@/components/toast";
import { stamp, useWorkspace } from "@/lib/store";
import { approve } from "@/lib/engine";
import Queue, { useApprover } from "./Queue";
import { RunButton } from "./Today";
import type { Workspace } from "@/lib/types";

function Body({ w }: { w: Workspace }) {
  const { update } = useWorkspace();
  const who = useApprover();
  const toast = useToast();
  const [tab, setTab] = useState<"waiting" | "approved" | "returned">("waiting");
  const clear = w.tasks.filter((t) => t.status === "waiting" && t.kind === "receipt" && !t.check);
  return (
    <>
      <Head title="Approvals" sub="Nothing here has been sent, paid or lodged. Items marked check need a closer look."><RunButton /></Head>
      <div className="filters">
        {(["waiting", "approved", "returned"] as const).map((s) => <button key={s} className={tab === s ? "on" : ""} aria-pressed={tab === s} onClick={() => setTab(s)}>{s === "returned" ? "Sent back" : s[0].toUpperCase() + s.slice(1)} ({w.tasks.filter((t) => t.status === s).length})</button>)}
        {tab === "waiting" && clear.length > 1 && (
          <button onClick={() => {
            if (!window.confirm(`Approve ${clear.length} receipts that matched with no doubts?`)) return;
            update((cur) => clear.reduce((n, t) => approve(n, t.id, { who, ...stamp(), seconds: 0 }), cur));
            toast("Receipts approved");
          }}>Approve {clear.length} clean receipts</button>
        )}
      </div>
      <div className="card"><Queue w={w} tasks={w.tasks.filter((t) => t.status === tab)} empty={tab === "waiting" ? "Nothing waiting" : "Nothing here yet"} /></div>
    </>
  );
}
export default function Approvals() {
  const { ws } = useWorkspace();
  return ws ? <Body w={ws} /> : null;
}
