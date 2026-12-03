// The overnight run. Pure functions only: workspace in, workspace out. No clock, storage or network,
// so the same code can move to a server later. Nothing here ever moves money.
import type { Agency, BankLine, Kind, Task, Tenancy, Trade, Workspace } from "./types";

export const round = (n: number) => Math.round(n * 100) / 100;
export const money = (n: number) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DAY = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const addDays = (d: string, n: number) => new Date(toMs(d) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY);
export const nice = (d: string) => new Date(toMs(d)).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const CATEGORIES = ["Plumbing", "Electrical", "Locks and security", "Garden", "Cleaning", "Appliances", "Pest control", "Rates and water", "General repairs"] as const;
const WORDS: [string, RegExp][] = [
  ["Plumbing", /plumb|tap|leak|toilet|drain|hot water|pipe|sewage|shower/i],
  ["Electrical", /electric|power|switch|light|smoke alarm|spark|wiring/i],
  ["Locks and security", /lock|key|door|window|glass/i],
  ["Garden", /garden|lawn|mow|tree|gutter|reticulation/i],
  ["Cleaning", /clean|carpet/i],
  ["Appliances", /oven|stove|dishwasher|air ?con|heater|rangehood|appliance/i],
  ["Pest control", /pest|termite|rat|mice|cockroach|ant\b|ants\b/i],
  ["Rates and water", /council|rates|water corp|water usage|strata|levy/i],
];
export const categorise = (text: string) => WORDS.find(([, re]) => re.test(text))?.[0];

const URGENT = /gas|flood|burst|no water|no power|no hot water|sewage|smoke|spark|fire|can't lock|cannot lock|broken window|ceiling|electric shock/i;
export const triage = (text: string) => ({ urgent: URGENT.test(text), trade: categorise(text) ?? "General repairs" });

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
const has = (hay: string, needle: string) => needle !== "" && ` ${hay} `.includes(` ${needle} `);

export type Match = { tenancy?: Tenancy; check: boolean; reason: string };
/** Strongest evidence first. Two tenancies fitting equally well is never a match. */
export function matchReceipt(line: Pick<BankLine, "description" | "amount">, tenancies: Tenancy[]): Match {
  const d = norm(line.description);
  const only = (list: Tenancy[]) => (list.length === 1 ? list[0] : undefined);
  const byCode = only(tenancies.filter((t) => has(d, norm(t.code))));
  if (byCode) return { tenancy: byCode, check: false, reason: `Reference ${byCode.code} is in the bank description.` };
  const byAlias = only(tenancies.filter((t) => t.aliases.some((a) => has(d, norm(a)))));
  if (byAlias) return { tenancy: byAlias, check: false, reason: "Payer name was confirmed by your team before." };
  const named = tenancies.filter((t) => has(d, norm(t.tenant).split(" ").pop() ?? ""));
  const weeks = (t: Tenancy) => t.rent > 0 && Math.abs(line.amount / t.rent - Math.round(line.amount / t.rent)) < 0.0001;
  const nameAndAmount = only(named.filter(weeks));
  if (nameAndAmount) return { tenancy: nameAndAmount, check: false, reason: "Surname matches and the amount is whole weeks of rent." };
  const byName = only(named);
  if (byName) return { tenancy: byName, check: true, reason: "Surname matches, but the amount is not whole weeks of rent." };
  const byAmount = only(tenancies.filter((t) => Math.abs(t.rent - line.amount) < 0.005 || Math.abs(t.rent * 2 - line.amount) < 0.005));
  if (byAmount && !named.length) return { tenancy: byAmount, check: true, reason: "Only the amount matches. Confirm who paid." };
  return { check: true, reason: named.length > 1 ? "More than one tenant has this surname." : "No reference, name or amount match." };
}

/** Whole days of rent covered; anything left over is held as credit. */
export function applyRent(t: Tenancy, amount: number): Tenancy {
  const daily = t.rent / 7;
  const total = t.credit + amount;
  const days = daily > 0 ? Math.floor(total / daily + 1e-6) : 0;
  return { ...t, paidTo: addDays(t.paidTo, days), credit: Math.max(0, round(total - days * daily)) };
}

export function arrears(t: Tenancy, today: string) {
  const days = Math.max(0, daysBetween(t.paidTo, today));
  const owing = Math.max(0, round((days * t.rent) / 7 - t.credit));
  const step = days === 0 || owing === 0 ? null : days < 4 ? "Reminder" : days < 14 ? "Follow-up" : "Notice";
  return { days, owing, step } as const;
}

export const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const first = (name: string) => name.split(" ")[0];

export const bankBalance = (w: Workspace) => round(w.agency.openingBalance + w.bank.reduce((s, l) => s + l.amount, 0));

export function reconcile(w: Workspace) {
  const bank = bankBalance(w);
  const cashbook = round(w.agency.openingBalance + w.ledger.reduce((s, e) => s + (e.type === "rent" ? e.amount : -e.amount), 0));
  const unallocated = round(w.bank.filter((l) => !l.receiptedTo).reduce((s, l) => s + l.amount, 0));
  return { bank, cashbook, unallocated, difference: round(bank - cashbook - unallocated) };
}

/** What is held for a property: rent in, less bills, fees and money already paid to the owner. */
export const held = (w: Workspace, tenancyId: string) =>
  round(w.ledger.filter((e) => e.tenancyId === tenancyId).reduce((s, e) => s + (e.type === "rent" ? e.amount : -e.amount), 0));
const unfeed = (w: Workspace, tenancyId: string) => {
  const sum = (type: string) => w.ledger.filter((e) => e.tenancyId === tenancyId && e.type === type).reduce((s, e) => s + e.amount, 0);
  return round((sum("rent") * w.agency.feePct) / 100 - sum("fee"));
};

type Draft = Omit<Task, "id" | "created" | "status">;
const address = (w: Workspace, id?: string) => w.tenancies.find((t) => t.id === id)?.address ?? "Property not set";

function nightlyDrafts(w: Workspace, today: string): Draft[] {
  const out: Draft[] = [];
  const A: Agency = w.agency;

  for (const l of w.bank) {
    if (l.receiptedTo || l.amount <= 0) continue;
    const m = matchReceipt(l, w.tenancies);
    out.push({
      key: `receipt:${l.id}`, kind: "receipt", refId: l.id, tenancyId: m.tenancy?.id, amount: l.amount, check: m.check, reason: m.reason,
      title: m.tenancy ? `Receipt ${money(l.amount)} to ${m.tenancy.address}` : `Unidentified receipt ${money(l.amount)}`,
      detail: `${nice(l.date)} · “${l.description}”`,
    });
  }

  for (const t of w.tenancies) {
    const a = arrears(t, today);
    // Money already in the bank but not yet receipted must be dealt with before anyone is chased.
    const pending = w.bank.some((l) => !l.receiptedTo && l.amount > 0 && matchReceipt(l, w.tenancies).tenancy?.id === t.id);
    if (a.step && !pending) {
      const v = { tenant: first(t.tenant), address: t.address, amount: money(a.owing), days: String(a.days), paidTo: nice(t.paidTo), signoff: A.signoff };
      const notice = a.step === "Notice";
      out.push({
        key: `arrears:${t.id}:${t.paidTo}:${a.step}`, kind: notice ? "notice" : "arrears", refId: t.id, tenancyId: t.id, amount: a.owing, check: notice,
        reason: notice ? "14 days or more behind. Check the form and timeframe for your state before serving anything." : `${a.days} days behind.`,
        title: `${a.step}: ${t.tenant}, ${money(a.owing)}`,
        detail: `${t.address} · paid to ${nice(t.paidTo)}`,
        body: notice
          ? fill("DRAFT FOR REVIEW — not a statutory notice\n\nTenant: {tenant}\nProperty: {address}\nPaid to: {paidTo}\nDays behind: {days}\nAmount outstanding: {amount}\n\nPrepare the prescribed form for your state and serve it only after checking the timeframes.\n\n{signoff}", v)
          : fill(a.step === "Reminder" ? A.reminder : A.followup, v),
      });
    }
    const left = daysBetween(today, t.leaseEnd);
    if (left >= 0 && left <= 90) {
      const history = arrears(t, today).days;
      out.push({
        key: `renewal:${t.id}:${t.leaseEnd}`, kind: "renewal", refId: t.id, tenancyId: t.id, check: false,
        reason: `Lease ends in ${left} days. Rent and term are your decision.`,
        title: `Renewal pack: ${t.address}`, detail: `${t.tenant} · ends ${nice(t.leaseEnd)} · ${money(t.rent)} a week`,
        body: `Dear ${t.owner},\n\nThe lease at ${t.address} ends on ${nice(t.leaseEnd)}.\n\nCurrent rent: ${money(t.rent)} per week\nRent position: ${history ? `${history} days behind` : "up to date"}\nHeld for you today: ${money(held(w, t.id))}\n\nProposed rent: [your decision]\nProposed term: [your decision]\n\n${A.signoff}`,
      });
    }
  }

  for (const i of w.invoices) {
    if (i.paid) continue;
    const rule = w.supplierRules.find((r) => norm(r.supplier) === norm(i.supplier));
    const category = i.category ?? rule?.category ?? categorise(`${i.supplier} ${i.description}`);
    const coded = i.category !== undefined;
    if (!coded) {
      out.push({
        key: `invoice:${i.id}`, kind: "invoice", refId: i.id, tenancyId: i.tenancyId, amount: i.amount,
        check: !category || !i.tenancyId,
        reason: !i.tenancyId ? "No property on this invoice." : rule ? "Coded the way you coded this supplier before." : category ? `Description suggests ${category}.` : "Could not tell what this is for.",
        title: `Code invoice: ${i.supplier}, ${money(i.amount)}`, detail: `${address(w, i.tenancyId)} · ${i.description}`, body: category ?? "General repairs",
      });
    } else if (i.tenancyId) {
      const funds = held(w, i.tenancyId);
      out.push({
        key: `payment:${i.id}`, kind: "payment", refId: i.id, tenancyId: i.tenancyId, amount: i.amount, check: funds < i.amount,
        reason: funds < i.amount ? `Only ${money(funds)} is held for this property.` : "Funds are held. Pay it from your bank, then approve to record it.",
        title: `Pay supplier: ${i.supplier}, ${money(i.amount)}`, detail: `${address(w, i.tenancyId)} · ${category}`,
      });
    }
  }

  for (const r of w.requests) {
    if (r.closed) continue;
    const g = triage(r.text);
    out.push({
      key: `workorder:${r.id}`, kind: "workorder", refId: r.id, tenancyId: r.tenancyId, check: g.urgent,
      reason: g.urgent ? "Reads as urgent. Follow your escalation list now." : "Routine. Spend needs your approval.",
      title: `${g.urgent ? "URGENT " : ""}${g.trade}: ${address(w, r.tenancyId)}`, detail: `${nice(r.date)} · “${r.text}”`,
      body: `WORK ORDER\nTrade: ${g.trade}\nPriority: ${g.urgent ? "Urgent" : "Routine"}\nProperty: ${address(w, r.tenancyId)}\nTenant: ${w.tenancies.find((t) => t.id === r.tenancyId)?.tenant ?? ""}\nReported: ${r.text}\nSpend limit: [your decision]\n\n${A.signoff}`,
    });
  }

  for (const s of w.inspections) {
    const lines = s.notes.split(/\n|;/).map((x) => x.trim()).filter(Boolean);
    const bad = lines.filter((x) => /damage|broken|crack|leak|mould|mold|stain|missing|torn|dirty|repair|not working/i.test(x));
    const good = lines.filter((x) => !bad.includes(x));
    const list = (x: string[]) => (x.length ? x.map((y) => `- ${y}`).join("\n") : "- None noted");
    out.push({
      key: `inspection:${s.id}`, kind: "inspection", refId: s.id, tenancyId: s.tenancyId, check: bad.length > 0,
      reason: bad.length ? `${bad.length} item${bad.length > 1 ? "s" : ""} may need attention.` : "Nothing flagged in your notes.",
      title: `Inspection report: ${address(w, s.tenancyId)}`, detail: `Inspected ${nice(s.date)}`,
      body: `ROUTINE INSPECTION\n${address(w, s.tenancyId)}\n${nice(s.date)}\n\nNeeds attention\n${list(bad)}\n\nOther observations\n${list(good)}\n\n${A.signoff}`,
    });
  }

  for (const q of w.questions) {
    const t = w.tenancies.find((x) => x.id === q.tenancyId);
    if (!t) continue;
    const a = arrears(t, today);
    const facts = [
      /rent|paid|arrears|money|statement|when/i.test(q.text) && `Rent is ${money(t.rent)} a week and is paid to ${nice(t.paidTo)}${a.days ? `, which is ${a.days} days behind` : ""}. We currently hold ${money(held(w, t.id))} for the property.`,
      /lease|renew|expir|end/i.test(q.text) && `The current lease ends on ${nice(t.leaseEnd)}.`,
    ].filter(Boolean);
    out.push({
      key: `reply:${q.id}`, kind: "reply", refId: q.id, tenancyId: t.id, check: facts.length === 0,
      reason: facts.length ? "Answered from the ledger and tenancy record." : "No ledger fact answers this. Write the reply yourself.",
      title: `Reply to ${q.from}`, detail: `${t.address} · “${q.text}”`,
      body: `Dear ${q.from},\n\n${facts.length ? facts.join("\n\n") : "[your answer]"}\n\n${A.signoff}`,
    });
  }

  for (const c of w.complaints) {
    if (c.resolved || c.acknowledged) continue;
    const due = addDays(c.date, A.ackDays);
    out.push({
      key: `complaint:${c.id}`, kind: "complaint", refId: c.id, tenancyId: c.tenancyId, check: true,
      reason: today > due ? `Acknowledgement was due ${nice(due)}.` : `Acknowledge by ${nice(due)}. A person handles the complaint itself.`,
      title: `Acknowledge complaint: ${c.from}`, detail: `${address(w, c.tenancyId)} · “${c.text}”`,
      body: `Dear ${c.from},\n\nWe received your complaint on ${nice(c.date)}:\n“${c.text}”\n\nWe are looking into it and aim to respond by ${nice(addDays(c.date, A.resolveDays))}.\n\n${A.signoff}`,
    });
  }

  return out;
}

function monthEndDrafts(w: Workspace, today: string): Draft[] {
  const out: Draft[] = [];
  const month = today.slice(0, 7);
  for (const t of w.tenancies) {
    const fee = unfeed(w, t.id);
    if (fee > 0.004) out.push({ key: `fee:${t.id}:${month}:${fee}`, kind: "fee", refId: t.id, tenancyId: t.id, amount: fee, check: false, reason: `${w.agency.feePct}% of rent received. Transfer it from trust, then approve to record it.`, title: `Management fee ${money(fee)}`, detail: t.address });
    const pay = round(held(w, t.id) - Math.max(0, fee));
    if (pay > 0.004) {
      const rows = w.ledger.filter((e) => e.tenancyId === t.id && e.date.startsWith(month)).map((e) => `${nice(e.date)}  ${e.type.padEnd(12)} ${money(e.type === "rent" ? e.amount : -e.amount)}  ${e.memo}`);
      out.push({
        key: `disbursement:${t.id}:${month}:${pay}`, kind: "disbursement", refId: t.id, tenancyId: t.id, amount: pay,
        check: w.invoices.some((i) => i.tenancyId === t.id && !i.paid), reason: w.invoices.some((i) => i.tenancyId === t.id && !i.paid) ? "An unpaid invoice is still open for this property." : "Pay it from your bank, then approve to record it.",
        title: `Owner payment: ${t.owner}, ${money(pay)}`, detail: t.address,
        body: `OWNER STATEMENT ${month}\n${t.owner}\n${t.address}\n\n${rows.join("\n") || "No transactions this month."}\n\nManagement fee this run: ${money(Math.max(0, fee))}\nPayable to you: ${money(pay)}\n\n${w.agency.signoff}`,
      });
    }
  }
  return out;
}

const log = (w: Workspace, at: string, who: string, action: string, detail: string): Workspace => ({
  ...w, seq: w.seq + 1, audit: [{ id: `a${w.seq}`, at, who, action, detail }, ...w.audit].slice(0, 2000),
});

function sync(w: Workspace, drafts: Draft[], scope: Kind[], now: string) {
  const live = new Set(drafts.map((d) => d.key));
  // Waiting items whose reason has gone (rent arrived, lease changed) are withdrawn. Decided items are history.
  const kept = w.tasks.filter((t) => t.status !== "waiting" || !scope.includes(t.kind) || live.has(t.key));
  const known = new Map(kept.map((t) => [t.key, t]));
  let seq = w.seq;
  const fresh: Task[] = [];
  const tasks = kept.map((t) => {
    const d = t.status === "waiting" ? drafts.find((x) => x.key === t.key) : undefined;
    // Refresh figures but keep any wording a person has already edited.
    // What a reviewer has checked or corrected is not overwritten.
    return d && !t.reviewed ? { ...t, ...d, body: t.body ?? d.body } : t;
  });
  for (const d of drafts) if (!known.has(d.key)) fresh.push({ ...d, id: `k${seq++}`, created: now, status: "waiting" });
  return { w: { ...w, seq, tasks: [...fresh, ...tasks] }, created: fresh.length, cleared: w.tasks.length - kept.length };
}

const NIGHTLY: Kind[] = ["receipt", "arrears", "notice", "invoice", "payment", "workorder", "renewal", "inspection", "reply", "complaint"];

export function runOvernight(w: Workspace, today: string, now: string): Workspace {
  const r = sync(w, nightlyDrafts(w, today), NIGHTLY, now);
  const next = { ...r.w, runs: [{ id: `r${r.w.seq}`, at: now, date: today, created: r.created, cleared: r.cleared }, ...r.w.runs].slice(0, 60) };
  return log(next, now, "Nightshift", "Overnight run", `${r.created} prepared, ${r.cleared} withdrawn`);
}

export function prepareMonthEnd(w: Workspace, today: string, now: string): Workspace {
  const r = sync(w, monthEndDrafts(w, today), ["fee", "disbursement"], now);
  return log(r.w, now, "Nightshift", "Month end prepared", `${r.created} items for ${today.slice(0, 7)}`);
}

export type Decision = { who: string; today: string; now: string; body?: string; tenancyId?: string; tradeId?: string; seconds?: number };

/** Why an item cannot be approved yet, or null. */
export function blocker(w: Workspace, task: Task, d: Pick<Decision, "who" | "body" | "tenancyId" | "tradeId"> & { today?: string }): string | null {
  if (!w.agency.approvers.includes(d.who)) return "Choose a named approver.";
  if (needsReview(task)) return "A Nightshift reviewer is still checking this.";
  const body = d.body ?? task.body ?? "";
  if (task.kind === "receipt" && !(d.tenancyId ?? task.tenancyId)) return "Choose which property paid.";
  if (task.kind === "invoice" && !w.invoices.find((i) => i.id === task.refId)?.tenancyId && !(d.tenancyId ?? task.tenancyId)) return "Choose a property for this invoice.";
  if ((task.kind === "payment" || task.kind === "disbursement" || task.kind === "fee") && held(w, task.tenancyId!) + 0.004 < (task.amount ?? 0)) return "Not enough is held for this property.";
  if (/\[your (decision|answer)\]/.test(body)) return "Fill in the parts marked for you.";
  if (task.kind === "workorder") {
    const trade = w.trades.find((t) => t.id === d.tradeId);
    if (!trade) return "Choose a trade. Add them under Trades if they are not listed.";
    const problem = tradeProblem(trade, d.today ?? task.created.slice(0, 10));
    if (problem) return `${trade.business}: ${problem}. Update their record or choose someone else.`;
  }
  return null;
}

export function approve(w: Workspace, taskId: string, d: Decision): Workspace {
  const task = w.tasks.find((t) => t.id === taskId);
  if (!task || task.status !== "waiting" || blocker(w, task, d)) return w;
  const body = d.body ?? task.body;
  const tid = d.tenancyId ?? task.tenancyId;
  let n: Workspace = { ...w };
  const entry = (type: "rent" | "bill" | "fee" | "disbursement", amount: number, memo: string) => {
    n = { ...n, seq: n.seq + 1, ledger: [...n.ledger, { id: `e${n.seq}`, date: d.today, tenancyId: tid!, type, amount, memo }] };
  };
  const outgoing = (description: string, amount: number, to: string) => {
    // The agency pays from its own bank; this records the line so the books stay level until the statement import.
    n = { ...n, seq: n.seq + 1, bank: [...n.bank, { id: `b${n.seq}`, date: d.today, description, amount: -amount, receiptedTo: to }] };
  };

  if (task.kind === "receipt") {
    const line = n.bank.find((l) => l.id === task.refId)!;
    entry("rent", line.amount, line.description);
    n = {
      ...n,
      bank: n.bank.map((l) => (l.id === line.id ? { ...l, receiptedTo: tid } : l)),
      tenancies: n.tenancies.map((t) => {
        if (t.id !== tid) return t;
        const paid = applyRent(t, line.amount);
        // Learn the payer only when a person had to pick or confirm it.
        const alias = norm(line.description);
        return task.check && !paid.aliases.includes(alias) ? { ...paid, aliases: [...paid.aliases, alias] } : paid;
      }),
    };
  }
  if (task.kind === "invoice") {
    const inv = n.invoices.find((i) => i.id === task.refId)!;
    const category = body || "General repairs";
    n = {
      ...n,
      invoices: n.invoices.map((i) => (i.id === inv.id ? { ...i, category, tenancyId: tid ?? i.tenancyId } : i)),
      supplierRules: [...n.supplierRules.filter((r) => norm(r.supplier) !== norm(inv.supplier)), { supplier: inv.supplier, category }],
    };
  }
  if (task.kind === "payment") {
    const inv = n.invoices.find((i) => i.id === task.refId)!;
    entry("bill", inv.amount, `${inv.supplier}: ${inv.description}`);
    outgoing(`PAID ${inv.supplier}`, inv.amount, tid!);
    n = { ...n, invoices: n.invoices.map((i) => (i.id === inv.id ? { ...i, paid: d.today } : i)) };
  }
  if (task.kind === "fee") {
    entry("fee", task.amount!, "Management fee");
    outgoing(`FEE TRANSFER ${n.tenancies.find((t) => t.id === tid)?.code ?? ""}`, task.amount!, tid!);
  }
  if (task.kind === "disbursement") {
    entry("disbursement", task.amount!, "Paid to owner");
    outgoing(`PAID OWNER ${n.tenancies.find((t) => t.id === tid)?.owner ?? ""}`, task.amount!, tid!);
  }
  let sent = body;
  if (task.kind === "workorder") {
    const trade = n.trades.find((t) => t.id === d.tradeId)!;
    sent = `${body}\n\nAssigned to: ${trade.business}${trade.phone ? `, ${trade.phone}` : ""}`;
    n = { ...n, requests: n.requests.map((r) => (r.id === task.refId ? { ...r, closed: true, tradeId: trade.id } : r)) };
  }
  if (task.kind === "complaint") n = { ...n, complaints: n.complaints.map((c) => (c.id === task.refId ? { ...c, acknowledged: d.today } : c)) };

  n = { ...n, tasks: n.tasks.map((t) => (t.id === taskId ? { ...t, body: sent, tenancyId: tid, status: "approved", by: d.who, at: d.now, seconds: d.seconds } : t)) };
  return log(n, d.now, d.who, "Approved", task.title);
}

export function sendBack(w: Workspace, taskId: string, d: Pick<Decision, "who" | "now" | "seconds">, note: string): Workspace {
  const task = w.tasks.find((t) => t.id === taskId);
  if (!task || task.status !== "waiting") return w;
  const n = { ...w, tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, status: "returned" as const, by: d.who, at: d.now, note, seconds: d.seconds } : t)) };
  return log(n, d.now, d.who, "Sent back", `${task.title}${note ? `: ${note}` : ""}`);
}

export function reopen(w: Workspace, taskId: string, who: string, now: string): Workspace {
  const task = w.tasks.find((t) => t.id === taskId);
  if (!task || task.status !== "returned") return w;
  return log({ ...w, tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, status: "waiting" } : t)) }, now, who, "Reopened", task.title);
}

export function monthEndChecklist(w: Workspace) {
  const waiting = (...k: Kind[]) => w.tasks.filter((t) => t.status === "waiting" && k.includes(t.kind)).length;
  const r = reconcile(w);
  return [
    { label: "Every receipt allocated", ok: w.bank.every((l) => l.receiptedTo || l.amount <= 0), note: `${w.bank.filter((l) => !l.receiptedTo && l.amount > 0).length} unallocated` },
    { label: "Bank reconciles to the cash book", ok: r.difference === 0 && r.unallocated === 0, note: `Difference ${money(r.difference)}, unallocated ${money(r.unallocated)}` },
    { label: "Supplier invoices coded and paid", ok: w.invoices.every((i) => i.paid), note: `${w.invoices.filter((i) => !i.paid).length} open` },
    { label: "Management fees charged", ok: w.tenancies.every((t) => unfeed(w, t.id) < 0.005) && waiting("fee") === 0, note: `${w.tenancies.filter((t) => unfeed(w, t.id) >= 0.005).length} properties to charge` },
    { label: "No property ledger overdrawn", ok: w.tenancies.every((t) => held(w, t.id) > -0.005), note: `${w.tenancies.filter((t) => held(w, t.id) <= -0.005).length} overdrawn` },
    { label: "Owners paid", ok: w.tenancies.every((t) => held(w, t.id) < 0.005), note: `${w.tenancies.filter((t) => held(w, t.id) >= 0.005).length} with money held` },
  ];
}

export const PRICE: Record<Workspace["agency"]["plan"], number> = { close: 6, office: 11 };
export const monthlyFee = (properties: number, plan: Workspace["agency"]["plan"]) => Math.max(600, properties * PRICE[plan]);

/** Why a trade should not be given work today, or null. A blank date means the agency has not recorded one. */
export function tradeProblem(t: Trade, today: string): string | null {
  if (t.licenceExpiry && t.licenceExpiry < today) return `licence expired ${nice(t.licenceExpiry)}`;
  if (t.insuranceExpiry && t.insuranceExpiry < today) return `insurance expired ${nice(t.insuranceExpiry)}`;
  return null;
}

export const dueState = (due: string, today: string, soon = 30) => (due < today ? "Overdue" : daysBetween(today, due) <= soon ? "Due soon" : "Current");

/**
 * Three-way position. Cash book: the opening balance plus every recorded bank line.
 * Ledgers: what each property is owed, plus unallocated deposits and any opening money not yet given to a ledger.
 */
export function trustPosition(w: Workspace) {
  const cashbook = bankBalance(w);
  const properties = w.tenancies.map((t) => ({ tenancy: t, balance: held(w, t.id) }));
  const { unallocated } = reconcile(w);
  // Ledger entries for a property that has since been removed still count: the money is still held.
  const orphaned = round(w.ledger.filter((e) => !w.tenancies.some((t) => t.id === e.tenancyId)).reduce((s, e) => s + (e.type === "rent" ? e.amount : -e.amount), 0));
  const opening = w.agency.openingBalance;
  const ledgers = round(properties.reduce((s, p) => s + p.balance, 0) + unallocated + opening + orphaned);
  return { cashbook, ledgers, properties, unallocated, opening, orphaned };
}

/** Why today's reconciliation cannot be signed, or null. */
export function reconBlocker(w: Workspace, statement: number, who: string): string | null {
  if (!w.agency.approvers.includes(who)) return "Choose a named approver.";
  const p = trustPosition(w);
  if (!Number.isFinite(statement)) return "Enter the balance on your bank statement.";
  if (Math.abs(statement - p.cashbook) >= 0.005) return `The statement and cash book differ by ${money(round(statement - p.cashbook))}.`;
  if (Math.abs(p.cashbook - p.ledgers) >= 0.005) return `The cash book and ledgers differ by ${money(round(p.cashbook - p.ledgers))}.`;
  if (p.properties.some((x) => x.balance <= -0.005)) return "A property ledger is overdrawn.";
  return null;
}

export function signReconciliation(w: Workspace, statement: number, who: string, today: string, now: string): Workspace {
  if (reconBlocker(w, statement, who)) return w;
  const n = { ...w, seq: w.seq + 1, recons: [{ id: `t${w.seq}`, date: today, balance: statement, by: who, at: now }, ...w.recons] };
  return log(n, now, who, "Signed reconciliation", `${nice(today)} at ${money(statement)}`);
}

/** Close a complaint. Needs a named person and what was done about it. */
export function resolveComplaint(w: Workspace, id: string, resolution: string, who: string, today: string, now: string): Workspace {
  const c = w.complaints.find((x) => x.id === id);
  if (!c || c.resolved || !resolution.trim() || !w.agency.approvers.includes(who)) return w;
  const n = {
    ...w,
    complaints: w.complaints.map((x) => (x.id === id ? { ...x, resolved: today, resolution: resolution.trim(), by: who } : x)),
    tasks: w.tasks.filter((t) => !(t.status === "waiting" && t.key === `complaint:${id}`)),
  };
  return log(n, now, who, "Resolved complaint", `${c.from}: ${resolution.trim()}`);
}

/** Doubtful preparation is ours to check first. Urgent work and the agency's own judgement calls go straight through. */
const REVIEWABLE: Kind[] = ["receipt", "invoice", "reply", "inspection"];
export const needsReview = (t: Task) => t.status === "waiting" && t.check && !t.reviewed && REVIEWABLE.includes(t.kind);
export const forAgency = (tasks: Task[]) => tasks.filter((t) => t.status === "waiting" && !needsReview(t));

export const REVIEWER = "Nightshift reviewer";
/** A reviewer passes an item to the agency, with any correction. This never approves it. */
export function release(w: Workspace, taskId: string, d: { now: string; seconds?: number; body?: string; tenancyId?: string; note?: string }): Workspace {
  const task = w.tasks.find((t) => t.id === taskId);
  if (!task || !needsReview(task)) return w;
  const body = d.body ?? task.body;
  const tenancyId = d.tenancyId ?? task.tenancyId;
  const changed = body !== task.body || tenancyId !== task.tenancyId;
  const next = { ...task, body, tenancyId, reviewed: { at: d.now, seconds: d.seconds ?? 0, changed, note: d.note?.trim() || undefined } };
  return log({ ...w, tasks: w.tasks.map((t) => (t.id === taskId ? next : t)) }, d.now, REVIEWER, changed ? "Corrected and released" : "Checked and released", task.title);
}

/** The run happens by itself. Returns the same workspace when there is nothing new, so it is safe to call on every change. */
export function autoRun(w: Workspace, today: string, now: string): Workspace {
  if (!w.tenancies.length) return w;
  const next = runOvernight(w, today, now);
  const ranToday = w.runs.some((r) => r.date === today);
  return ranToday && JSON.stringify(next.tasks) === JSON.stringify(w.tasks) ? w : next;
}

/** The business model's assumptions, used to turn review time into a margin. */
export const COSTS = { reviewerHour: 55, softwarePerProperty: 0.9 };
export function reviewStats(w: Workspace, month: string) {
  const reviewed = w.tasks.filter((t) => t.reviewed?.at.startsWith(month));
  const minutes = reviewed.reduce((s, t) => s + t.reviewed!.seconds, 0) / 60;
  const properties = w.tenancies.length;
  const per = properties ? minutes / properties : 0;
  const price = PRICE[w.agency.plan];
  const margin = (price - (per / 60) * COSTS.reviewerHour - COSTS.softwarePerProperty) / price;
  const prepared = w.tasks.length;
  const doubtful = w.tasks.filter((t) => t.reviewed || needsReview(t)).length;
  return { reviewed: reviewed.length, corrected: reviewed.filter((t) => t.reviewed!.changed).length, minutes, per, margin, straight: prepared ? (prepared - doubtful) / prepared : 0 };
}
