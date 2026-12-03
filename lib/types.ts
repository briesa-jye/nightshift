export type Plan = "close" | "office";

export type Agency = {
  name: string; state: string; plan: Plan; feePct: number; openingBalance: number;
  approvers: string[]; signoff: string; reminder: string; followup: string;
  ackDays: number; resolveDays: number;
};
export type Tenancy = {
  id: string; code: string; address: string; owner: string; tenant: string; rent: number;
  paidTo: string; credit: number; leaseEnd: string; aliases: string[];
};
export type BankLine = { id: string; date: string; description: string; amount: number; receiptedTo?: string };
export type Invoice = { id: string; date: string; supplier: string; description: string; amount: number; tenancyId?: string; category?: string; paid?: string };
export type Request = { id: string; date: string; tenancyId: string; text: string; closed?: boolean; tradeId?: string; completed?: string };
export type Inspection = { id: string; date: string; tenancyId: string; notes: string };
export type Question = { id: string; date: string; tenancyId: string; from: string; text: string };
export type Entry = { id: string; date: string; tenancyId: string; type: "rent" | "bill" | "fee" | "disbursement"; amount: number; memo: string };

export type Trade = { id: string; business: string; category: string; phone: string; email: string; licence: string; licenceExpiry: string; insuranceExpiry: string };
export type Complaint = {
  id: string; date: string; tenancyId?: string; from: string; role: "Tenant" | "Owner" | "Neighbour" | "Other"; text: string;
  acknowledged?: string; resolved?: string; resolution?: string; by?: string;
};
export type SafetyCheck = { id: string; tenancyId: string; type: string; due: string; done?: string };
/** A signed three-way reconciliation: bank statement, cash book and ledgers agreeing on one day. */
export type Recon = { id: string; date: string; balance: number; by: string; at: string };

export type Kind = "receipt" | "arrears" | "notice" | "invoice" | "payment" | "workorder" | "renewal" | "inspection" | "reply" | "fee" | "disbursement" | "complaint";
export type Task = {
  id: string; key: string; kind: Kind; title: string; detail: string; body?: string;
  amount?: number; tenancyId?: string; refId: string; check: boolean; reason: string;
  created: string; status: "waiting" | "approved" | "returned";
  by?: string; at?: string; note?: string; seconds?: number;
  /** Set when a Nightshift reviewer has checked a doubtful item and passed it to the agency. */
  reviewed?: { at: string; seconds: number; changed: boolean; note?: string };
};
export type SupplierRule = { supplier: string; category: string };
export type Audit = { id: string; at: string; who: string; action: string; detail: string };
export type Run = { id: string; at: string; date: string; created: number; cleared: number };

export type Workspace = {
  v: 1; seq: number; agency: Agency; tenancies: Tenancy[]; bank: BankLine[]; invoices: Invoice[];
  requests: Request[]; inspections: Inspection[]; questions: Question[];
  trades: Trade[]; complaints: Complaint[]; safety: SafetyCheck[]; recons: Recon[];
  ledger: Entry[]; tasks: Task[]; supplierRules: SupplierRule[]; audit: Audit[]; runs: Run[];
};
