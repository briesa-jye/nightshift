"use client";
import { useState } from "react";
import { Reveal, Pilot } from "./ui";

const tabs = [
  { k: "Money", big: "Daily", label: "reconciliation", h: "Trust account work, prepared every day.", p: "Small differences are easier to find the next morning than at month end.", l: ["Property ledgers and trial balance", "Three-way reconciliation", "Receipts matched and invoices coded"], q: "Is yesterday balanced, and if not, why?" },
  { k: "Tenancies", big: "90d", label: "look-ahead", h: "Dates that don’t slip.", p: "Arrears, renewals and inspections tracked against your own timelines.", l: ["Arrears steps in your wording", "Renewal packs with ledger history", "Inspection reports drafted from photos"], q: "What is about to become a problem?" },
  { k: "Maintenance", big: "24/7", label: "intake", h: "Requests sorted before you read them.", p: "Each request is graded for urgency and turned into a draft work order. Trades with expired licence or insurance dates cannot be assigned.", l: ["Triage by urgency", "Trades register with expiry checks", "Spend waits for approval"], q: "Which of these can’t wait?" },
  { k: "Records", big: "100%", label: "of actions logged", h: "A record for every decision.", p: "Who approved what, when and why is kept in one log. Your agency makes the call and stays responsible.", l: ["Complaints register with due dates", "Named approver on every action", "Audit log you can export"], q: "Could we show how we decided this?" },
];

export function Features() {
  const [t, setT] = useState(0);
  const f = tabs[t];
  return (
    <section className="feat section-md bg-white">
      <div className="wrap">
        <Reveal><h2 className="h-h2">One service across the whole rent roll.</h2></Reveal>
        <div className="pills" role="tablist">
          {tabs.map((x, i) => (
            <button key={x.k} role="tab" aria-selected={t === i} className={`pill ${t === i ? "active" : ""}`} onClick={() => setT(i)}>{x.k}</button>
          ))}
        </div>
        <div className="feat-stage" key={f.k}>
          <div className="feat-card glass fade-swap">
            <div><div className="big">{f.big}</div><div className="big-label">{f.label}</div></div>
            <div><q>{f.q}</q><div className="who"><b>The question it answers</b></div></div>
          </div>
          <div className="feat-card visual fade-swap">
            <span className="label-tag">{f.k}</span>
            <h3>{f.h}</h3>
            <p>{f.p}</p>
            <div className="feat-list">{f.l.map((x) => <span key={x}>{x}</span>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

const work: [string, string, string, string][] = [
  ["Receipting and reconciliation", "Receipts matched and the daily reconciliation prepared.", "Matches and flags", "Approve"],
  ["Arrears", "Reminders sent as agreed and every contact logged.", "Chases and drafts", "Approve notices, handle hardship"],
  ["Supplier invoices", "Read, coded and matched to the work order.", "Reads and codes", "Authorise payment"],
  ["Maintenance", "Requests triaged and work orders drafted.", "Sorts and drafts", "Approve spend"],
  ["Lease renewals", "Expiry dates tracked and packs assembled.", "Assembles the pack", "Decide rent and terms"],
  ["Inspections", "Report drafted from your photos and notes.", "Drafts the report", "Inspect and sign off"],
  ["Month end", "Owner statements and the close checklist.", "Prepares the close", "Approve disbursements"],
  ["Owner questions", "Answers drafted from the ledger and file.", "Drafts replies", "Own the relationship"],
  ["Trust accounting", "Property ledgers, trial balance and three-way reconciliation.", "Prepares and checks", "Sign off"],
  ["Trades", "Licence and insurance dates checked before work is given.", "Tracks jobs and expiries", "Choose the trade"],
  ["Complaints", "Logged with response dates, from receipt to outcome.", "Drafts the acknowledgement", "Resolve it"],
  ["Safety checks", "Smoke alarm, gas and pool dates you set, in one list.", "Flags what is due", "Book and certify"],
];

export function Work() {
  return (
    <section className="mods section-md bg-white" id="work">
      <div className="wrap">
        <Reveal><h2 className="h-h2" style={{ maxWidth: "10em" }}>Who does what, written down.</h2></Reveal>
        <Reveal delay={80}><p style={{ marginTop: 16, maxWidth: "36em", color: "var(--primary-dark)", fontSize: "var(--text-sm)" }}>Every job has a line between what we prepare and what your agency decides.</p></Reveal>
        <div className="mod-grid">
          {work.map(([n, d, us, you], i) => (
            <Reveal key={n} delay={(i % 3) * 90}>
              <div className="mod">
                <div className="mod-top"><span className="eyebrow">{String(i + 1).padStart(2, "0")}</span></div>
                <h3>{n}</h3>
                <p>{d}</p>
                <ul><li><span><b>Nightshift:</b> {us}</span></li><li><span><b>You:</b> {you}</span></li></ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  { k: "Connect", ico: "↑", h: "Show us how your office does it.", items: [["Give access", "A limited user on your platform, or exports to start with."], ["Shadow a month end", "We learn your codes, wording and exceptions."], ["Agree the line", "What we prepare, what you approve and who approves it."]] },
  { k: "Run", ico: "◎", h: "We work while the office is closed.", items: [["Overnight run", "Daily work prepared against your rules."], ["Human check", "A reviewer looks at low-confidence items before you do."], ["Morning queue", "Finished work and exceptions, in one list."]] },
  { k: "Approve", ico: "✓", h: "Nothing consequential happens without you.", items: [["Approve or edit", "One queue for the people you name."], ["Teach by correcting", "Corrections become rules for your agency."], ["Audit trail", "What was done, why and who approved it."]] },
];
const rows = [["Receipts", "184 matched", "100", "Ready"], ["Reconciliation", "1 account", "100", "Ready"], ["Invoices", "41 coded", "88", "Check"], ["Arrears", "23 drafts", "100", "Ready"], ["Maintenance", "9 requests", "70", "Check"], ["Renewals", "4 packs", "100", "Ready"]];

export function Platform() {
  const [t, setT] = useState(0);
  const [o, setO] = useState(0);
  const s = steps[t];
  return (
    <section className="smg section-md bg-accent">
      <div className="wrap">
        <div className="smg-head">
          <Reveal><h2 className="h-h2">Connect, run, approve.</h2></Reveal>
          <Reveal delay={100}><p>Your trust accounting platform stays the record. We work alongside it.</p></Reveal>
        </div>
        <div className="smg-tabs">
          {steps.map((x, i) => (
            <button key={x.k} className={`smg-tab ${t === i ? "active" : ""}`} aria-pressed={t === i} onClick={() => { setT(i); setO(0); }}><i>{x.ico}</i>{x.k}</button>
          ))}
        </div>
        <div className="smg-stage" key={s.k}>
          <div className="smg-left fade-swap">
            <h3>{s.h}</h3>
            <div className="smg-items">
              {s.items.map(([h, p], i) => (
                <button key={h} className={`smg-item ${o === i ? "open" : ""}`} aria-expanded={o === i} onClick={() => setO(i)}>
                  <b>{h}<span>{o === i ? "−" : "+"}</span></b>
                  <p>{p}</p>
                </button>
              ))}
            </div>
            <div className="smg-cta"><Pilot variant="dark" /></div>
          </div>
          <div className="smg-right fade-swap">
            <div className="dash" aria-label="Morning queue preview (illustrative)">
              <div className="dash-side">
                <div className="logo">nightshift<i /></div>
                {["This morning", "Money", "Tenancies", "Maintenance", "Month end", "Audit log"].map((x, i) => <span key={x} className={i === 0 ? "on" : ""}>{x}</span>)}
              </div>
              <div className="dash-main">
                <h5>Morning queue · Example data</h5>
                <div className="trow th"><span>Job</span><span>Done</span><span>Confidence</span><span>Status</span></div>
                {rows.map(([m, v, w, c]) => (
                  <div className="trow" key={m}>
                    <b style={{ fontWeight: 600 }}>{m}</b>
                    <span>{v}</span>
                    <div className="share-bar"><i style={{ width: `${w}%` }} /></div>
                    <span className={`tag ${c === "Ready" ? "ok" : "watch"}`}>{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="float-img"><span className="eyebrow">To approve</span><b>5</b>before disbursement</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Systems() {
  const s = ["Trust accounting exports", "Bank statement files", "Supplier invoices", "Maintenance requests", "Inspection photos", "Shared inbox", "Lease documents", "Your arrears wording"];
  return (
    <section className="sources section-md">
      <div className="wrap">
        <Reveal><h2 className="h-h2">Starts with what you already have.</h2></Reveal>
        <Reveal delay={80}><p className="sub">The pilot begins with files and a limited user account. Direct platform connections are planned and depend on each provider.</p></Reveal>
        <div className="src-grid">
          {s.map((x, i) => <Reveal key={x} delay={i * 40}><span className="src"><i />{x}</span></Reveal>)}
        </div>
      </div>
    </section>
  );
}

const plans = [
  { n: "Close", rate: 6, tag: "The money side, daily and monthly.", l: ["Receipting", "Trust ledgers and reconciliation", "Supplier invoices", "Month-end pack"] },
  { n: "Back office", rate: 11, tag: "The whole repeatable load.", pop: true, l: ["Everything in Close", "Arrears follow-up", "Maintenance triage", "Renewal packs", "Inspection report drafts", "Trades, complaints and safety dates"] },
];
const MIN = 600;
const aud = (n: number) => "A$" + Math.round(n).toLocaleString("en-AU");

export function Pricing() {
  const [props, setProps] = useState(300);
  const [spend, setSpend] = useState(4000);
  const [p, setP] = useState(1);
  const fee = Math.max(MIN, props * plans[p].rate);
  const diff = spend - fee;
  return (
    <section className="section-md bg-white" id="pricing">
      <div className="wrap">
        <Reveal><h2 className="h-h2" style={{ maxWidth: "10em" }}>Priced by the property, not the seat.</h2></Reveal>
        <Reveal delay={80}><p style={{ marginTop: 16, maxWidth: "38em", color: "var(--primary-dark)", fontSize: "var(--text-sm)" }}>Pilot pricing, excluding GST. Minimum {aud(MIN)} a month.</p></Reveal>
        <div className="price-grid flat">
          {plans.map((x) => (
            <div key={x.n} className={`price ${x.pop ? "pop" : ""}`}>
              {x.pop && <span className="popbadge">Most complete</span>}
              <h3>{x.n}</h3>
              <div className="amt">A${x.rate}<small> / property / month</small></div>
              <p className="tagline">{x.tag}</p>
              <ul>{x.l.map((i) => <li key={i}>{i}</li>)}</ul>
              <Pilot variant={x.pop ? "lime" : "dark"} />
            </div>
          ))}
          <div className="price">
            <h3>First month end</h3>
            <div className="amt">A$0</div>
            <p className="tagline">Run beside your current process.</p>
            <ul><li>Same work, done twice</li><li>Differences listed line by line</li><li>No change to how you pay or lodge</li><li>Stop there if it isn’t better</li></ul>
            <Pilot variant="dark" />
          </div>
        </div>
        <div className="calc">
          <div>
            <div className="pills" style={{ margin: "0 0 22px", justifyContent: "flex-start" }}>
              {plans.map((x, i) => <button key={x.n} className={`pill ${p === i ? "active" : ""}`} aria-pressed={p === i} onClick={() => setP(i)}>{x.n}</button>)}
            </div>
            <label htmlFor="props">Properties under management <span>{props}</span></label>
            <input id="props" type="range" min={50} max={1000} step={10} value={props} onChange={(e) => setProps(+e.target.value)} />
            <label htmlFor="spend">What this work costs you now, per month <span>{aud(spend)}</span></label>
            <input id="spend" type="range" min={500} max={20000} step={250} value={spend} onChange={(e) => setSpend(+e.target.value)} />
          </div>
          <div className="calc-out" aria-live="polite">
            <div>Nightshift per month <b>{aud(fee)}</b></div>
            <div>{diff >= 0 ? "Less than today by" : "More than today by"} <b className="hl">{aud(Math.abs(diff))}</b></div>
            <div>Over a year <b>{aud(Math.abs(diff) * 12)}</b></div>
            <small>Uses your own figure. Count wages, on-costs and any outsourced help for these jobs only. Your team still reviews and approves, so keep time for that.</small>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Controls() {
  const c = [
    ["$0", "No payment authority", "We prepare payments. Only your authorised people can release them.", "DESIGN RULE"],
    ["ID", "Named approvals", "Notices and anything with legal effect wait for a named person.", "DESIGN RULE"],
    ["LOG", "Full audit trail", "Each action records the source, the reason and who approved it.", "PLANNED"],
    ["APP", "Privacy Act", "Being designed around the Australian Privacy Principles, with Australian data hosting.", "PLANNED"],
  ];
  return (
    <section className="sec section-md bg-white" id="controls">
      <div className="wrap">
        <Reveal><h2 className="h-h2">Built for money that isn’t yours.</h2></Reveal>
        <Reveal delay={80}><p className="sub">Trust money belongs to your clients. The controls come first.</p></Reveal>
        <div className="sec-grid">
          {c.map(([s, h, p, b], i) => (
            <Reveal key={h} delay={i * 80}>
              <div className="sec-card">
                <div className="top"><span className="seal">{s}</span><span className="badge">{b}</span></div>
                <div><h4>{h}</h4><p>{p}</p></div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Start() {
  const s: [string, string, string, boolean][] = [
    ["Week 1", "01", "We sit with your team and time each job as it is done today.", true],
    ["Week 2", "02", "We set up access and write down your rules and approvers.", false],
    ["Weeks 3–6", "03", "We run a full month beside you and list every difference.", false],
    ["Week 7", "04", "You decide, with the comparison in front of you.", true],
  ];
  return (
    <section className="sources section-md bg-white" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <Reveal><h2 className="h-h2">How a pilot goes.</h2></Reveal>
        <div className="sci-grid">
          {s.map(([h, n, p, dark], i) => (
            <Reveal key={h} delay={i * 70}>
              <div className={`sci ${dark ? "dark" : ""}`}>
                <div><span className="eyebrow">{h}</span><h4 className="n">{n}</h4></div>
                <p>{p}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const faqs = [
  ["Is this software?", "It is a service that uses software. You pay for the work to be prepared and checked. Your team decides on what is ready; it does not have to run the process."],
  ["Does it replace our property managers?", "No. It takes the repeatable back office. Owners, tenants, disputes, hardship and pricing advice stay with your people."],
  ["Can you move trust money?", "No. We prepare the work. Payments and disbursements are authorised and released by your agency."],
  ["Who is responsible for compliance?", "Your agency and licensee keep their legal obligations, including trust accounting and tenancy duties. We prepare records to help you meet them."],
  ["Which platforms do you work with?", "The pilot starts with exports and a limited user account. We will confirm what is possible with your platform before you commit."],
  ["Do people see our data?", "A reviewer checks items the system is unsure about. Access, hosting and handling are agreed in writing before any real data is shared."],
  ["Is Nightshift available now?", "Not as a service. You can try a preview of the platform in your browser: it applies fixed rules to made-up or imported data, and does not connect to banks or trust accounting software. The demo stays on your device; an account saves your workspace online. Do not enter real tenant or owner details yet."],
];

export function Faq() {
  const [o, setO] = useState<number | null>(0);
  return (
    <section className="faq section-md bg-white" id="faq" style={{ paddingBottom: "var(--section-lg)" }}>
      <div className="wrap faq-grid">
        <Reveal><h2 className="h-h2" style={{ maxWidth: "7em" }}>Frequently asked questions</h2></Reveal>
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <div key={q} className={`faq-item ${o === i ? "open" : ""}`}>
              <button aria-expanded={o === i} onClick={() => setO(o === i ? null : i)}>
                {q}<span className="plus"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></span>
              </button>
              <div className="ans"><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
