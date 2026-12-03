"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "./ui";
import Boot from "./Boot";
import { ToastProvider } from "./toast";
import { OPEN_PREVIEW, signOut, useUser } from "@/lib/auth";
import { enterPreview } from "@/lib/preview";
import { CLOUD } from "@/lib/supabase";
import { cloudStatus, connect, disconnect, retrySave } from "@/lib/cloud";
import { stamp, useWorkspace } from "@/lib/store";
import { autoRun, forAgency, monthlyFee, money, needsReview } from "@/lib/engine";

const groups: { h: string; items: [string, string, string][] }[] = [
  { h: "", items: [["/dashboard", "Morning report", "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"], ["/dashboard/approvals", "Approvals", "M4 12l5 5L20 6"]] },
  { h: "The work", items: [["/dashboard/trust", "Trust account", "M4 10l8-6 8 6M6 10v8M10 10v8M14 10v8M18 10v8M3 20h18"], ["/dashboard/money", "Money", "M12 2v20M17 6H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"], ["/dashboard/arrears", "Arrears", "M12 7v5l3 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"], ["/dashboard/inbox", "Inbox", "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z"], ["/dashboard/trades", "Trades", "M14 6a4 4 0 0 0 5 5l-9 9-4-4 9-9zM14 6l3-3"], ["/dashboard/complaints", "Complaints", "M4 5h16v11H9l-5 4zM12 8v3M12 13h.01"], ["/dashboard/safety", "Safety checks", "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4"], ["/dashboard/tenancies", "Tenancies", "M4 21V5l8-2v18M12 9h8v12M3 21h18"], ["/dashboard/month-end", "Month end", "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"]] },
  { h: "Our side (preview)", items: [["/dashboard/desk", "Reviewer desk", "M12 5c5 0 9 7 9 7s-4 7-9 7-9-7-9-7 4-7 9-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"], ["/dashboard/metrics", "Metrics", "M4 20V10M10 20V4M16 20v-7M22 20H2"]] },
  { h: "Workspace", items: [["/dashboard/import", "Import", "M12 16V4M7 9l5-5 5 5M4 20h16"], ["/dashboard/audit", "Audit log", "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"], ["/dashboard/settings", "Settings", "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"]] },
];
const all = groups.flatMap((g) => g.items);
const tabs = ["/dashboard", "/dashboard/approvals", "/dashboard/money", "/dashboard/inbox"];
const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, ready } = useUser();
  const { ws, ready: wsReady, update } = useWorkspace();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // Let the switch finish flipping before the platform appears. This layout stays mounted between screens, so it plays once.
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFlipped(true), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300);
    return () => clearTimeout(t);
  }, []);

  const loaded = ready && wsReady;

  // A signed-in account is checked and its workspace loaded before anything is shown.
  const accountId = user?.id;
  const [linked, setLinked] = useState<string | null>(null);
  const [saving, setSaving] = useState(cloudStatus());
  useEffect(() => {
    if (!CLOUD || !accountId) return;
    connect().then(
      (u) => (u ? setLinked(u.id!) : disconnect().then(() => router.replace("/signin"))),
      () => router.replace("/signin?offline"),
    );
    const change = () => setSaving(cloudStatus());
    window.addEventListener("nightshift:cloud", change);
    window.addEventListener("online", retrySave);
    return () => { window.removeEventListener("nightshift:cloud", change); window.removeEventListener("online", retrySave); };
  }, [accountId, router]);
  const waitingForAccount = CLOUD && Boolean(accountId) && linked !== accountId;
  // The shift runs by itself whenever something new arrives. autoRun writes nothing when nothing changed.
  useEffect(() => {
    if (!ws || waitingForAccount) return;
    const s = stamp();
    if (autoRun(ws, s.today, s.now) !== ws) update((c) => autoRun(c, s.today, s.now));
  }, [ws, update, waitingForAccount]);
  useEffect(() => {
    if (!loaded || waitingForAccount || (user && ws)) return;
    if (OPEN_PREVIEW) enterPreview(user);
    else router.replace(user ? "/signup" : "/signin");
  }, [loaded, waitingForAccount, user, ws, router]);
  useEffect(() => setOpen(false), [path]);

  if (!flipped || !loaded || waitingForAccount || !user || !ws) return <Boot />;

  const isOn = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  const waiting = forAgency(ws.tasks).length;
  const checking = ws.tasks.filter(needsReview).length;
  const link = ([href, label, d]: [string, string, string]) => (
    <Link key={href} href={href} className={isOn(href) ? "on" : ""} aria-current={isOn(href) ? "page" : undefined}>
      <Icon d={d} />{label}{href === "/dashboard/approvals" && waiting > 0 && <span className="pill-tag medium" style={{ marginLeft: "auto" }}>{waiting}</span>}
      {href === "/dashboard/desk" && checking > 0 && <span className="pill-tag medium" style={{ marginLeft: "auto" }}>{checking}</span>}
    </Link>
  );

  return (
    <ToastProvider>
      <div className="p-shell">
        <a href="#main" className="skip">Skip to content</a>
        <aside className={`p-side ${open ? "open" : ""}`} aria-label="Sidebar">
          <Link href="/dashboard" className="p-brand" aria-label="Nightshift today"><Logo /></Link>
          <nav aria-label="Platform">
            {groups.map((g) => <div key={g.h} className="p-navgroup">{g.h && <span className="p-navh">{g.h}</span>}{g.items.map(link)}</div>)}
          </nav>
          <div className="p-side-foot">
            <div className="p-goal">
              <span className="eyebrow">{ws.agency.name}</span>
              <b>{ws.tenancies.length} properties</b>
              <small>{money(monthlyFee(ws.tenancies.length, ws.agency.plan))} a month on {ws.agency.plan === "office" ? "Back office" : "Close"}</small>
            </div>
          </div>
        </aside>
        {open && <div className="p-scrim" onClick={() => setOpen(false)} />}
        <div className="p-main">
          <header className="p-top">
            <button className="p-burger" aria-label="Open menu" onClick={() => setOpen(true)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 17h16" /></svg>
            </button>
            <span className="p-crumb">{all.find((n) => isOn(n[0]))?.[1] ?? "Morning report"}</span>
            <div className="p-top-r" style={{ marginLeft: "auto" }}>
              {!accountId ? <span className="pill-tag">{CLOUD ? "Demo · this browser only" : "Preview · this browser only"}</span>
                : saving === "offline" ? <button className="pill-tag high" onClick={retrySave}>Not saved · retry</button>
                : <span className="pill-tag" role="status">{saving === "saving" ? "Saving…" : saving === "replaced" ? "Updated from another device" : "Saved"}</span>}
              <button className="btn btn-sm btn-ghost-dark" onClick={async () => {
                if (!accountId) { signOut(); return router.push("/"); }
                if (saving !== "saved" && saving !== "replaced" && !window.confirm("Some changes are not saved yet and will be lost. Sign out anyway?")) return;
                await disconnect();
                router.push("/");
              }}>Sign out</button>
            </div>
          </header>
          <main id="main" className="p-content" key={path}>{children}</main>
        </div>
        <nav className="p-tabbar" aria-label="Quick navigation">
          {all.filter((n) => tabs.includes(n[0])).map(([href, label, d]) => <Link key={href} href={href} className={isOn(href) ? "on" : ""}><Icon d={d} /><span>{label}</span></Link>)}
          <button onClick={() => setOpen(true)} aria-label="More"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg><span>More</span></button>
        </nav>
      </div>
    </ToastProvider>
  );
}
