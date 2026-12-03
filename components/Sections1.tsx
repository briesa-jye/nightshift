"use client";
import { useEffect, useRef, useState } from "react";
import { Reveal, Pilot, Arrow, Chev } from "./ui";

const people = [
  ["Principal", "Licensee in charge", "Sees what balanced and what did not.", "PR"],
  ["Head of PM", "Runs the rent roll", "Starts the day on exceptions, not data entry.", "HP"],
  ["Property manager", "Owners and tenants", "Gets time back for people.", "PM"],
  ["Trust accounts", "Month end", "Checks a prepared close instead of building one.", "TA"],
  ["New agency", "First 150 managements", "Back office without a first hire.", "NA"],
  ["Growing agency", "Adding a rent roll", "Takes on more without rebuilding the team.", "GA"],
];

export function Band() {
  const row = [...people, ...people];
  return (
    <section className="logo-band">
      <div className="wrap band-top">
        <Reveal><h2>Your team was hired to look after people. Not to match bank lines.</h2></Reveal>
        <div className="persona-mask" aria-label="Who Nightshift is for">
          <div className="persona-track">
            {row.map(([n, r, t, i], k) => (
              <div className="persona" key={k} aria-hidden={k >= people.length}>
                <span className="avatar">{i}</span>
                <div><b>{n}</b><small>{r}</small><p>{t}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const typed = ["Matching rent receipts…", "Coding the plumber’s invoice…", "Drafting arrears reminders…", "Preparing owner statements…"];

function Typer() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = n < typed[i].length
      ? setTimeout(() => setN(n + 1), 65)
      : setTimeout(() => { setI((i + 1) % typed.length); setN(0); }, 1400);
    return () => clearTimeout(t);
  }, [i, n]);
  return (
    <div className="type-in">
      <span>{typed[i].slice(0, n)}<span className="caret" /></span>
      <span className="go"><Arrow /></span>
    </div>
  );
}

export function Handover() {
  return (
    <section className="pshow on-dark section-md" id="how">
      <div className="wrap">
        <Reveal><h2 className="h-h2">Hand over the work, not another login.</h2></Reveal>
        <Reveal delay={80}><p className="sub">Software gives your team a better way to do the job. Nightshift does the repeatable part of the job and brings it back for a decision.</p></Reveal>
        <div className="pcards">
          <Reveal className="pcard">
            <div className="pcard-vis"><Typer /></div>
            <h3>It runs after hours</h3>
            <p>We work from your trust accounting platform, bank files and inbox once the office closes.</p>
          </Reveal>
          <Reveal delay={100} className="pcard">
            <div className="pcard-vis">
              <div className="ui-card bio-card">
                <div className="row"><span>Receipts matched</span><span className="live">Example</span></div>
                <div className="big">184/187</div>
                <div className="dotgrid" aria-hidden>{Array.from({ length: 36 }, (_, i) => <b key={i} className={i < 33 ? "on" : "mid"} />)}</div>
              </div>
            </div>
            <h3>It shows what it could not do</h3>
            <p>Anything uncertain is listed with the reason. Nothing is guessed through to your ledger.</p>
          </Reveal>
          <Reveal delay={200} className="pcard">
            <div className="pcard-vis">
              <div className="ui-card bio-card">
                <div className="toast"><b>Waiting for you</b>Arrears notices</div>
                <div className="row"><span>Approval queue</span></div>
                <div className="big">5</div>
                <small>Payments, notices and anything with legal effect wait for a named person.</small>
              </div>
            </div>
            <h3>You make the call</h3>
            <p>Approve, edit or send back. Your correction becomes the rule for next time.</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const jobs = [
  { k: "Chase arrears", chips: [["Day 1", "Reminder drafted"], ["Day 4", "Follow-up logged"], ["Notice", "Waits for approval"]] },
  { k: "Balance the trust account", chips: [["Receipts", "Matched daily"], ["Exceptions", "Listed with reasons"], ["Sign-off", "Yours"]] },
  { k: "Pay suppliers on time", chips: [["Invoice", "Read and coded"], ["Work order", "Matched"], ["Payment", "You authorise"]] },
  { k: "Get through month end", chips: [["Fees", "Checked"], ["Statements", "Drafted"], ["Disbursement", "You approve"]] },
  { k: "Stay ahead of renewals", chips: [["90 days", "Lease flagged"], ["Pack", "History attached"], ["Rent", "Your decision"]] },
  { k: "Close out complaints", chips: [["Received", "Logged with dates"], ["Reply", "Acknowledgement drafted"], ["Outcome", "You resolve it"]] },
  { k: "Answer owner questions", chips: [["Question", "Logged"], ["Reply", "Drafted from the ledger"], ["Send", "You approve"]] },
];
const spots = [{ left: "4%", top: "14%" }, { right: "6%", top: "38%" }, { left: "18%", bottom: "10%" }];

export function Jobs() {
  const [a, setA] = useState(0);
  return (
    <div className="goals">
      <div className="wrap">
        <div className="goals-head">
          <Reveal><h2 className="h-h2">What do you want off your desk first?</h2></Reveal>
          <Reveal delay={100}>
            <div className="copy">
              <p>Start with one job. Run it beside your current process for a month, then compare the two line by line.</p>
              <p>Hand over more only when the first one has earned it.</p>
            </div>
          </Reveal>
        </div>
        <div className="goals-body">
          <div className="picker">
            <small>Pick a job</small>
            {jobs.map((j, i) => (
              <button key={j.k} className={a === i ? "active" : ""} aria-pressed={a === i} onClick={() => setA(i)}>
                {j.k}<span className="chev"><Chev /></span>
              </button>
            ))}
          </div>
          <div className="dotmap">
            <div className="glow" />
            {jobs[a].chips.map(([h, t], i) => (
              <div className="chip fade-swap" key={jobs[a].k + h} style={spots[i]}><b>{h}</b><span>{t}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const doors = [
  ["d1", "Overnight", "Daily work, ready at 7am.", "Receipts matched, reconciliation prepared, new invoices coded and today’s arrears list ready.", "Reconciliation", 92],
  ["d2", "Month end", "A close you check, not build.", "Fees, bills, owner statements and the checklist, prepared before you sit down.", "Close pack", 100],
  ["d3", "Records", "Every action has a reason.", "Approvals, send-backs and overnight runs are logged, so you can show what happened and who decided.", "Audit trail", 100],
] as const;

export function Doors() {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * 450, behavior: "smooth" });
  return (
    <div className="doors">
      <div className="doors-track wrap" ref={ref}>
        {doors.map(([c, h, b, p, label, v]) => (
          <article className={`door ${c}`} key={h}>
            <h3>{h}</h3>
            <p><b>{b}</b>{p}</p>
            <div className="art" aria-hidden>
              <div className="orb" />
              <div className="ui-card"><b>{label}</b> · example<div className="bar"><i style={{ width: `${v}%` }} /></div></div>
            </div>
          </article>
        ))}
      </div>
      <div className="wrap doors-arrows">
        <button className="arrow-btn" aria-label="Previous" onClick={() => go(-1)}><Arrow dir="left" /></button>
        <button className="arrow-btn" aria-label="Next" onClick={() => go(1)}><Arrow /></button>
      </div>
    </div>
  );
}

export function Story() {
  return (
    <section className="story section-md bg-white">
      <div className="wrap story-grid">
        <Reveal><h2 className="h-h2" style={{ maxWidth: "9em" }}>Most of the back office follows rules. Some of it never will.</h2></Reveal>
        <Reveal delay={100}>
          <div className="copy">
            <p>Matching a receipt, coding an invoice or counting days in arrears follows rules. That work can be done for you and checked.</p>
            <p>Deciding what to do about a tenant in hardship, how to advise an owner on rent or when to escalate a dispute takes experience. <strong>That stays with your people.</strong></p>
            <p>Nightshift is built around that line. It does the first kind and puts the second kind in front of the right person with the facts attached.</p>
            <div style={{ marginTop: 10 }}><Pilot variant="dark" /></div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Stats() {
  return (
    <section className="mkt on-dark bg-primary section-lg">
      <div className="wrap">
        <div className="mkt-head">
          <Reveal><h2 className="h-h2" style={{ maxWidth: "9em" }}>The promises we want to be held to.</h2></Reveal>
          <Reveal delay={100}><p>These are how the service is designed, not results we have measured.<b>The pilot is where we prove them.</b></p></Reveal>
        </div>
        <div className="stats">
          {[["7am", "Daily work waiting for you"], ["$0", "Trust money we can move"], ["1", "Parallel month end before you switch"], ["100%", "Of actions logged with a reason"]].map(([n, t], i) => (
            <Reveal key={t} delay={i * 80} className="stat"><div className="n">{n}</div><p>{t}</p></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
