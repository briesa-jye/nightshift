import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, applyRent, approve, arrears, held, matchReceipt, monthEndChecklist, prepareMonthEnd, reconcile, runOvernight, sendBack, triage, resolveComplaint, signReconciliation, trustPosition, autoRun, forAgency, needsReview, release, reviewStats } from "../lib/engine.ts";
import { sampleWorkspace } from "../lib/seed.ts";
import { parseCsv, parseDate, toCsv } from "../lib/csv.ts";
import { importRows } from "../lib/importers.ts";
import type { Task, Workspace } from "../lib/types.ts";

const today = "2026-12-03", now = "2026-12-03T07:00:00Z", who = "Alex";
const fresh = () => sampleWorkspace("Test Agency", "WA", who, "office", today);
const run = () => runOvernight(fresh(), today, now);
const d = { who, today, now };
const find = (w: Workspace, kind: Task["kind"], refId?: string) => w.tasks.find((t) => t.kind === kind && t.status === "waiting" && (!refId || t.refId === refId))!;

test("sample books reconcile before and after the run", () => {
  assert.equal(reconcile(fresh()).difference, 0);
  assert.equal(reconcile(run()).difference, 0);
});

/** Everything our reviewer would pass on. */
const checked = (w: ReturnType<typeof run>) => w.tasks.filter(needsReview).reduce((n, t) => release(n, t.id, { now }), w);

test("receipt matching grades its own confidence", () => {
  const { tenancies } = fresh();
  assert.deepEqual([matchReceipt({ description: "SAM101 RENT", amount: 1240 }, tenancies).tenancy?.id, matchReceipt({ description: "E NOVAK", amount: 1180 }, tenancies).check], ["t1", false]);
  assert.equal(matchReceipt({ description: "OSKO ORTIZ", amount: 650 }, tenancies).check, true);
  assert.equal(matchReceipt({ description: "HELLO", amount: 3 }, tenancies).tenancy, undefined);
  const twins = [...tenancies, { ...tenancies[4], id: "t9", code: "SAM109" }];
  assert.equal(matchReceipt({ description: "NOVAK", amount: 590 }, twins).tenancy, undefined);
});

test("rent advances paid-to by whole days and keeps the rest as credit", () => {
  const t = fresh().tenancies[0];
  const paid = applyRent(t, t.rent * 2);
  assert.equal(paid.paidTo, addDays(t.paidTo, 14));
  assert.equal(applyRent(t, 10).paidTo, t.paidTo);
  assert.equal(applyRent(t, 10).credit, 10);
});

test("arrears steps, and nobody is chased while their money waits to be receipted", () => {
  const w = run();
  assert.equal(arrears(w.tenancies[1], today).step, "Reminder");
  assert.equal(arrears(w.tenancies[2], today).step, "Follow-up");
  assert.equal(find(w, "notice").tenancyId, "t4");
  const waiting = { ...fresh() };
  waiting.bank = [...waiting.bank, { id: "bx", date: today, description: "SAM102", amount: 540 }];
  assert.equal(runOvernight(waiting, today, now).tasks.filter((t) => t.kind === "arrears" && t.tenancyId === "t2").length, 0);
});

test("running twice does not duplicate, and keeps edited wording", () => {
  const w = run();
  const edited = { ...w, tasks: w.tasks.map((t) => (t.kind === "reply" ? { ...t, body: "mine" } : t)) };
  const again = runOvernight(edited, today, now);
  assert.equal(again.tasks.length, w.tasks.length);
  assert.equal(find(again, "reply").body, "mine");
});

test("approving a receipt updates ledger, tenancy and books", () => {
  const w = run();
  const task = find(w, "receipt", "b1");
  const n = approve(w, task.id, d);
  assert.equal(held(n, "t1"), 2480);
  assert.equal(reconcile(n).difference, 0);
  assert.equal(approve(n, task.id, d), n, "cannot approve twice");
  assert.equal(approve(w, task.id, { ...d, who: "Stranger" }), w, "only named approvers");
});

test("a confirmed payer is remembered", () => {
  const w = run();
  const task = find(w, "receipt", "b4");
  const n = approve(checked(w), task.id, { ...d, tenancyId: "t2" });
  assert.equal(matchReceipt({ description: "TRANSFER FROM MUM", amount: 540 }, n.tenancies).check, false);
});

test("invoice coding teaches a rule, then payment needs funds", () => {
  let w = run();
  w = approve(w, find(w, "invoice", "i1").id, { ...d, body: "Plumbing" });
  assert.deepEqual(w.supplierRules, [{ supplier: "Quickflow Plumbing", category: "Plumbing" }]);
  w = approve(w, find(w, "invoice", "i2").id, d);
  w = runOvernight(w, today, now);
  const short = find(w, "payment", "i2");
  assert.equal(short.check, true);
  assert.equal(approve(w, short.id, d), w, "no payment without funds");
  const ok = approve(w, find(w, "payment", "i1").id, d);
  assert.equal(held(ok, "t1"), 976);
  assert.equal(reconcile(ok).difference, 0);
});

test("items needing a decision cannot be approved blank", () => {
  const w = run();
  for (const k of ["renewal", "workorder"] as const) assert.equal(approve(w, find(w, k).id, d), w, k);
  assert.equal(sendBack(w, find(w, "renewal").id, d, "later").tasks.find((t) => t.kind === "renewal" && t.status === "returned")?.note, "later");
});

test("month end charges fees, pays owners and closes", () => {
  let w = checked(run());
  for (const t of w.tasks.filter((x) => x.kind === "receipt")) w = approve(w, t.id, { ...d, tenancyId: t.tenancyId ?? "t2" });
  w = { ...w, invoices: [] };
  w = prepareMonthEnd(runOvernight(w, today, now), today, now);
  for (const kind of ["fee", "disbursement"] as const) for (const t of w.tasks.filter((x) => x.kind === kind)) w = approve(w, t.id, d);
  assert.deepEqual(monthEndChecklist(w).filter((c) => !c.ok), []);
  assert.equal(reconcile(w).difference, 0);
});

test("triage spots urgent requests", () => {
  assert.deepEqual(triage("No hot water since last night"), { urgent: true, trade: "Plumbing" });
  assert.equal(triage("Lawn needs mowing").urgent, false);
});

test("CSV: parsing, safe export and strict imports", () => {
  assert.deepEqual(parseCsv('date,description,amount\r\n2026-12-02,"A, ""B""",10\r\n'), [{ date: "2026-12-02", description: 'A, "B"', amount: "10" }]);
  assert.equal(toCsv([["=1+1", -5]]), "'=1+1,-5");
  assert.equal(parseDate("31/2/2026"), null);
  assert.equal(parseDate("3/12/2026"), "2026-12-03");
  const rows = parseCsv("date,description,amount\n2026-12-02,SAME,10\n2026-12-02,SAME,10\nbad,X,1");
  const first = importRows(fresh(), "bank", rows);
  assert.deepEqual([first.added, first.errors.length], [2, 1]);
  assert.equal(importRows(first.workspace, "bank", rows).added, 0);
});

test("a fee cannot take more than is held for the property", () => {
  let w = run();
  w = approve(w, find(w, "receipt", "b1").id, d);
  w = prepareMonthEnd(w, today, now);
  const fee = w.tasks.find((t) => t.kind === "fee" && t.tenancyId === "t1")!;
  const drained = { ...w, ledger: [...w.ledger, { id: "ex", date: today, tenancyId: "t1", type: "bill" as const, amount: held(w, "t1"), memo: "x" }] };
  assert.equal(approve(drained, fee.id, d), drained);
});

test("a work order needs a trade whose licence and insurance are current", () => {
  const w = run();
  const task = find(w, "workorder", "q1");
  const body = task.body!.replace("[your decision]", "$300");
  assert.equal(approve(w, task.id, { ...d, body }), w, "no trade chosen");
  assert.equal(approve(w, task.id, { ...d, body, tradeId: "s3" }), w, "insurance expired");
  const ok = approve(w, task.id, { ...d, body, tradeId: "s1" });
  assert.equal(ok.requests.find((r) => r.id === "q1")?.tradeId, "s1");
  assert.match(ok.tasks.find((t) => t.id === task.id)!.body!, /Assigned to: Quickflow/);
});

test("complaints are drafted, acknowledged and closed by a named person", () => {
  const w = run();
  const acked = approve(w, find(w, "complaint").id, d);
  assert.equal(acked.complaints[0].acknowledged, today);
  assert.equal(resolveComplaint(w, "c1", "Called them", "Stranger", today, now), w);
  assert.equal(resolveComplaint(w, "c1", "  ", d.who, today, now), w);
  const done = resolveComplaint(w, "c1", "Called them", d.who, today, now);
  assert.equal(done.complaints[0].resolved, today);
  assert.equal(done.tasks.some((t) => t.kind === "complaint" && t.status === "waiting"), false);
});

test("a reconciliation is signed only when statement, cash book and ledgers agree", () => {
  const w = fresh();
  const p = trustPosition(w);
  assert.equal(p.cashbook, p.ledgers);
  assert.equal(signReconciliation(w, p.cashbook + 1, d.who, today, now), w);
  assert.equal(signReconciliation(w, p.cashbook, "Stranger", today, now), w);
  assert.equal(signReconciliation(w, p.cashbook, d.who, today, now).recons.length, 1);
  const broken = { ...w, ledger: [] };
  assert.equal(signReconciliation(broken, p.cashbook, d.who, today, now), broken);
});

test("doubtful items reach the agency only after review, and keep the correction", () => {
  const w = run();
  const task = find(w, "receipt", "b4");
  assert.equal(needsReview(task), true);
  assert.equal(forAgency(w.tasks).includes(task), false);
  assert.equal(approve(w, task.id, { ...d, tenancyId: "t2" }), w, "not before review");
  const n = release(w, task.id, { now, seconds: 120, tenancyId: "t1" });
  const after = runOvernight(n, today, now).tasks.find((t) => t.id === task.id)!;
  assert.equal(after.tenancyId, "t1");
  assert.deepEqual([after.reviewed?.changed, after.status], [true, "waiting"]);
  assert.equal(reviewStats(n, today.slice(0, 7)).minutes, 2);
  assert.equal(find(w, "workorder").reviewed, undefined);
  assert.equal(needsReview(find(w, "workorder")), false, "urgent work is not held back");
});

test("the run happens by itself and settles", () => {
  const first = autoRun(fresh(), today, now);
  assert.ok(first.tasks.length > 0);
  assert.equal(autoRun(first, today, now), first);
  const more = { ...first, requests: [...first.requests, { id: "qz", date: today, tenancyId: "t1", text: "Broken lock" }] };
  assert.equal(autoRun(more, today, now).tasks.length, first.tasks.length + 1);
});
