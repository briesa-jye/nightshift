import Link from "next/link";
import { Logo } from "./ui";

export function Cta() {
  return (
    <section className="cta on-dark bg-primary section-lg" id="pilot">
      <div className="wrap">
        <div>
          <h2>Give us one month end.</h2>
          <p className="sub">Walk through a full shift on a made-up rent roll: run it, approve the queue and close the month.</p>
        </div>
        <div className="cta-form">
          <h4>Try the platform</h4>
          <p className="hint">A preview. Try the demo in your browser, or create an account to save your work. No card needed.</p>
          <div className="hero-ctas">
            <Link href="/signup" className="btn btn-lg btn-lime">Create a workspace</Link>
            <Link href="/signin" className="btn btn-lg btn-ghost-light">Sign in</Link>
          </div>
          <p className="fine">Use made-up data only. Pilot places are not open yet.</p>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Service", [["How it works", "/#how"], ["The work", "/#work"], ["Pricing", "/#pricing"], ["Try the platform", "/signup"]]],
    ["Jobs", [["Arrears", "/#jobs"], ["Reconciliation", "/#jobs"], ["Month end", "/#jobs"]]],
    ["Trust", [["Controls", "/#controls"], ["FAQ", "/#faq"], ["Sign in", "/signin"]]],
  ];
  return (
    <>
      <section className="trust on-dark">
        <div className="wrap"><span>You stay in control of trust money, notices and decisions.</span><span>Preview platform · data stays in your browser</span></div>
      </section>
      <footer className="footer">
        <div className="wrap">
          <div className="footer-grid">
            <div><Logo /><p className="blurb">The property management back office, delivered as finished work.</p></div>
            {cols.map(([h, l]) => (
              <div key={h}>
                <h6>{h}</h6>
                <ul>{l.map(([t, href]) => <li key={t}><Link href={href}>{t}</Link></li>)}</ul>
              </div>
            ))}
          </div>
          <div className="footer-bottom"><span>© 2026 Nightshift</span></div>
          <p className="disclaimer">Nightshift is a concept in development. Figures shown in product illustrations are examples. Nothing here is legal, accounting or financial advice. Agencies remain responsible for their trust accounting and tenancy obligations.</p>
        </div>
        <div className="footer-mark" aria-hidden><span>night</span></div>
      </footer>
    </>
  );
}
