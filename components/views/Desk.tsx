"use client";
import { Head, Stat } from "@/components/kit";
import { stamp, useWorkspace } from "@/lib/store";
import { needsReview, reviewStats } from "@/lib/engine";
import Queue from "./Queue";

export default function Desk() {
  const { ws: w } = useWorkspace();
  if (!w) return null;
  const s = reviewStats(w, stamp().today.slice(0, 7));
  return (
    <>
      <Head title="Reviewer desk" sub="Nightshift’s side, shown here for the preview. Check what the rules were unsure about, fix it, and release it. A reviewer never approves or moves anything." />
      <div className="p-grid g3">
        <Stat dark label="To check" value={w.tasks.filter(needsReview).length} />
        <Stat label="Checked this month" value={s.reviewed} note={`${s.corrected} corrected`} />
        <Stat label="Minutes per property" value={s.per.toFixed(2)} note="Timed from opening to release" />
      </div>
      <div className="card mt"><Queue w={w} desk tasks={w.tasks.filter(needsReview)} empty="Nothing to check" /></div>
    </>
  );
}
