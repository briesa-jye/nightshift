import type { Workspace } from "./types";
import { addDays } from "./engine.ts";

export function emptyWorkspace(agency: string, state: string, approver: string, plan: "close" | "office"): Workspace {
  return {
    v: 1, seq: 100, tenancies: [], bank: [], invoices: [], requests: [], inspections: [], questions: [], aml: [], ledger: [], tasks: [], supplierRules: [], audit: [], runs: [],
    agency: {
      name: agency, state, plan, feePct: 8.8, openingBalance: 0, approvers: [approver],
      signoff: `Kind regards,\n${agency} property management`,
      reminder: "Hi {tenant},\n\nOur records show rent for {address} is paid to {paidTo}, with {amount} outstanding. If you have paid in the last day or two, thank you and please ignore this.\n\n{signoff}",
      followup: "Hi {tenant},\n\nRent for {address} is now {days} days behind, with {amount} outstanding. Please pay today or call us so we can talk about it.\n\n{signoff}",
    },
  };
}

/** Made-up people and addresses, dated around `today` so there is always something to do. */
export function sampleWorkspace(agency: string, state: string, approver: string, plan: "close" | "office", today: string): Workspace {
  const d = (n: number) => addDays(today, n);
  const w = emptyWorkspace(agency, state, approver, plan);
  const t = (id: string, code: string, address: string, owner: string, tenant: string, rent: number, paid: number, end: number) =>
    ({ id, code, address, owner, tenant, rent, paidTo: d(paid), credit: 0, leaseEnd: d(end), aliases: [] as string[] });
  w.agency.openingBalance = 5000;
  w.tenancies = [
    t("t1", "SAM101", "1/14 Sample Street", "R. Okafor", "Priya Nair", 620, 5, 220),
    t("t2", "SAM102", "27 Example Avenue", "L. Marsh", "Tom Becker", 540, -2, 64),
    t("t3", "SAM103", "8 Placeholder Road", "D. Silva", "Mia Chen", 700, -9, 310),
    t("t4", "SAM104", "3/90 Demo Terrace", "K. Hughes", "Jordan Pike", 480, -19, 150),
    t("t5", "SAM105", "55 Fiction Parade", "A. Rahman", "Ella Novak", 590, 2, 40),
    t("t6", "SAM106", "12 Imaginary Close", "S. Tanaka", "Sam Ortiz", 660, 6, 280),
  ];
  // Opening ledger: money already held, included in the opening bank balance.
  w.agency.openingBalance = 5000 - 1200;
  w.ledger = [{ id: "e1", date: d(-6), tenancyId: "t1", type: "rent", amount: 1240, memo: "Rent received" }];
  w.bank = [
    { id: "b0", date: d(-6), description: "SAM101 NAIR", amount: 1240, receiptedTo: "t1" },
    { id: "b1", date: d(-1), description: "SAM101 RENT", amount: 1240 },
    { id: "b2", date: d(-1), description: "E NOVAK RENT", amount: 1180 },
    { id: "b3", date: d(-1), description: "OSKO ORTIZ", amount: 650 },
    { id: "b4", date: d(-1), description: "TRANSFER FROM MUM", amount: 540 },
  ];
  w.invoices = [
    { id: "i1", date: d(-3), supplier: "Quickflow Plumbing", description: "Replace leaking kitchen tap", amount: 264, tenancyId: "t1" },
    { id: "i2", date: d(-2), supplier: "Greenway", description: "Lawn mowing and edges", amount: 99, tenancyId: "t6" },
    { id: "i3", date: d(-2), supplier: "BrightSpark", description: "Call out", amount: 187 },
  ];
  w.requests = [
    { id: "q1", date: d(-1), tenancyId: "t2", text: "No hot water since last night" },
    { id: "q2", date: d(-1), tenancyId: "t5", text: "The dishwasher is not draining properly" },
  ];
  w.inspections = [{ id: "n1", date: d(-2), tenancyId: "t3", notes: "Front yard tidy\nSmall crack in bathroom basin\nCarpet clean\nMould on laundry ceiling" }];
  w.questions = [{ id: "m1", date: d(-1), tenancyId: "t1", from: "R. Okafor", text: "Has the rent been paid and when does the lease end?" }];
  w.aml = [
    { id: "f1", client: "N. Example (sample)", role: "Seller", opened: d(-8), checks: { identity: true, address: true, ownership: true, screening: true, funds: true } },
    { id: "f2", client: "Sample Holdings Pty Ltd", role: "Buyer", opened: d(-4), checks: { identity: true, address: false, ownership: false, screening: false, funds: false } },
  ];
  return w;
}
