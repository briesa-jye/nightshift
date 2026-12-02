export type Plan = "close" | "office";

export type Agency = {
  name: string; state: string; plan: Plan; feePct: number; openingBalance: number;
  approvers: string[]; signoff: string; reminder: string; followup: string;
};
export type Tenancy = {
  id: string; code: string; address: string; owner: string; tenant: string; rent: number;
  paidTo: string; credit: number; leaseEnd: string; aliases: string[];
};
export type BankLine = { id: string; date: string; description: string; amount: number; receiptedTo?: string };
export type Invoice = { id: string; date: string; supplier: string; description: string; amount: number; tenancyId?: string; category?: string; paid?: string };
export type Request = { id: string; date: string; tenancyId: string; text: string; closed?: boolean };
export type Inspection = { id: string; date: string; tenancyId: string; notes: string };
export type Question = { id: string; date: string; tenancyId: string; from: string; text: string };
export type AmlChecks = { identity: boolean; address: boolean; ownership: boolean; screening: boolean; funds: boolean };
export type AmlFile = { id: string; client: string; role: "Seller" | "Buyer"; opened: string; checks: AmlChecks; risk?: "Low" | "Medium" | "High" };
export type Entry = { id: string; date: string; tenancyId: string; type: "rent" | "bill" | "fee" | "disbursement"; amount: number; memo: string };

export type Kind = "receipt" | "arrears" | "notice" | "invoice" | "payment" | "workorder" | "renewal" | "inspection" | "reply" | "fee" | "disbursement" | "aml";
export type Task = {
  id: string; key: string; kind: Kind; title: string; detail: string; body?: string;
  amount?: number; tenancyId?: string; refId: string; check: boolean; reason: string;
  created: string; status: "waiting" | "approved" | "returned";
  by?: string; at?: string; note?: string; seconds?: number;
};
export type SupplierRule = { supplier: string; category: string };
export type Audit = { id: string; at: string; who: string; action: string; detail: string };
export type Run = { id: string; at: string; date: string; created: number; cleared: number };

export type Workspace = {
  v: 1; seq: number; agency: Agency; tenancies: Tenancy[]; bank: BankLine[]; invoices: Invoice[];
  requests: Request[]; inspections: Inspection[]; questions: Question[]; aml: AmlFile[];
  ledger: Entry[]; tasks: Task[]; supplierRules: SupplierRule[]; audit: Audit[]; runs: Run[];
};
