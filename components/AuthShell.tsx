import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./ui";

export default function AuthShell({ children, title, sub, alt }: { children: ReactNode; title: string; sub: string; alt: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-side on-dark">
        <div className="auth-glow" />
        <Link href="/" aria-label="Nightshift home"><Logo /></Link>
        <div className="auth-quote">
          <h2>Close the office. Wake up to it done.</h2>
          <p>Receipts matched, arrears drafted, invoices coded and month end prepared, waiting for your approval.</p>
          <div className="auth-pills"><span>Receipting</span><span>Arrears</span><span>Maintenance</span><span>Month end</span></div>
        </div>
        <small>Preview. Your data stays in this browser. Do not enter real tenant or owner details.</small>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="auth-sub">{sub}</p>
          {children}
          <p className="auth-alt">{alt}</p>
        </div>
      </main>
    </div>
  );
}
