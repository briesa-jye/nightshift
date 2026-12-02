"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Logo } from "./ui";

const sizes = ["Under 150", "150–300", "300–600", "600+"];

export function Cta() {
  const [size, setSize] = useState(sizes[1]);
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  // Preview only: there is no backend yet, so the request stays in this browser.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    try { localStorage.setItem("nightshift:pilot", JSON.stringify({ email, size })); } catch {}
    setDone(true);
  };
  return (
    <section className="cta on-dark bg-primary section-lg" id="pilot">
      <div className="wrap">
        <div>
          <h2>Give us one month end.</h2>
          <p className="sub">We are looking for a small group of agencies to run Nightshift beside their current process.</p>
        </div>
        <form className="cta-form" onSubmit={submit}>
          <h4>Join the pilot</h4>
          <p className="hint">How many properties do you manage?</p>
          <div className="chips">
            {sizes.map((s) => <button type="button" key={s} className={`chip-btn ${size === s ? "on" : ""}`} aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}
          </div>
          <div className="email-row">
            <input type="email" required placeholder="Work email" aria-label="Work email" value={email} onChange={(e) => { setEmail(e.target.value); setDone(false); }} />
            <button className="btn btn-lime" type="submit">Register</button>
          </div>
          {done && <p className="cta-ok" role="status">Saved in this browser. Nothing has been sent yet.</p>}
          <p className="fine">Preview site: the form is not connected, so nothing leaves your device.</p>
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Service", [["How it works", "/#how"], ["The work", "/#work"], ["Pricing", "/#pricing"]]],
    ["Jobs", [["Arrears", "/#jobs"], ["Reconciliation", "/#jobs"], ["Month end", "/#jobs"]]],
    ["Trust", [["Controls", "/#controls"], ["FAQ", "/#faq"], ["Join the pilot", "/#pilot"]]],
  ];
  return (
    <>
      <section className="trust on-dark">
        <div className="wrap"><span>You stay in control of trust money, notices and decisions.</span><span>Preview release · pilot not yet open to the public</span></div>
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
          <p className="disclaimer">Nightshift is a concept in development. Figures shown in product illustrations are examples. Nothing here is legal, accounting or financial advice. Agencies remain responsible for their trust accounting, tenancy and AML/CTF obligations.</p>
        </div>
        <div className="footer-mark" aria-hidden><span>night</span></div>
      </footer>
    </>
  );
}
