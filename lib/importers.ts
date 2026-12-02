import type { Workspace } from "./types";
import { parseAmount, parseDate } from "./csv.ts";

export type ImportKind = "tenancies" | "bank" | "invoices";
export const TEMPLATES: Record<ImportKind, string[][]> = {
  tenancies: [["code", "address", "owner", "tenant", "weekly rent", "paid to", "lease end"], ["ABC1", "1 Sample Street", "A. Owner", "Jo Tenant", "550", "2026-12-07", "2027-06-30"]],
  bank: [["date", "description", "amount"], ["2026-12-02", "ABC1 RENT", "1100.00"]],
  invoices: [["date", "supplier", "description", "amount", "code"], ["2026-12-01", "Sample Plumbing", "Fix tap", "220.00", "ABC1"]],
};

/** All-or-nothing per row: a row with a bad value is reported and skipped, never half imported. */
export function importRows(w: Workspace, kind: ImportKind, rows: Record<string, string>[]) {
  const errors: string[] = [];
  let seq = w.seq, added = 0, skipped = 0;
  const next = { ...w, tenancies: [...w.tenancies], bank: [...w.bank], invoices: [...w.invoices] };
  rows.forEach((r, i) => {
    const line = i + 2;
    const fail = (why: string) => errors.push(`Line ${line}: ${why}`);
    if (kind === "tenancies") {
      const rent = parseAmount(r.weeklyrent ?? ""), paidTo = parseDate(r.paidto ?? ""), leaseEnd = parseDate(r.leaseend ?? "");
      if (!r.code || !r.address || !r.tenant) return fail("code, address and tenant are required");
      if (rent === null || rent <= 0) return fail("weekly rent must be a positive number");
      if (!paidTo || !leaseEnd) return fail("dates must be YYYY-MM-DD or D/M/YYYY");
      if (next.tenancies.some((t) => t.code.toLowerCase() === r.code.toLowerCase())) { skipped++; return; }
      next.tenancies.push({ id: `t${seq++}`, code: r.code, address: r.address, owner: r.owner ?? "", tenant: r.tenant, rent, paidTo, leaseEnd, credit: 0, aliases: [] });
    } else {
      const date = parseDate(r.date ?? ""), amount = parseAmount(r.amount ?? "");
      if (!date) return fail("date must be YYYY-MM-DD or D/M/YYYY");
      if (amount === null || amount === 0) return fail("amount must be a number");
      if (!r.description) return fail("description is required");
      if (kind === "bank") {
        if (amount < 0) return fail("money out is recorded when you approve a payment; import deposits only");
        // Re-importing the same statement must not double the balance.
        const same = (x: { date: string; description: string; amount: number }) => x.date === date && x.description === r.description && x.amount === amount;
        if (w.bank.filter(same).length >= rows.slice(0, i + 1).filter((o) => parseDate(o.date ?? "") === date && o.description === r.description && parseAmount(o.amount ?? "") === amount).length) { skipped++; return; }
        next.bank.push({ id: `b${seq++}`, date, description: r.description, amount });
      } else {
        if (!r.supplier) return fail("supplier is required");
        if (amount < 0) return fail("invoice amount must be positive");
        if (next.invoices.some((x) => x.date === date && x.supplier === r.supplier && x.amount === amount && x.description === r.description)) { skipped++; return; }
        const t = r.code ? next.tenancies.find((x) => x.code.toLowerCase() === r.code.toLowerCase()) : undefined;
        if (r.code && !t) return fail(`no property has the code ${r.code}`);
        next.invoices.push({ id: `i${seq++}`, date, supplier: r.supplier, description: r.description, amount, tenancyId: t?.id });
      }
    }
    added++;
  });
  return { workspace: { ...next, seq }, added, skipped, errors };
}
