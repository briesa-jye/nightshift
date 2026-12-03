import type { Workspace } from "./types";

/** Bring a workspace saved by an earlier build up to date: drop AML files and add the newer registers. */
export function upgrade(w: Workspace): Workspace {
  const { aml, ...rest } = w as Workspace & { aml?: unknown };
  if (aml === undefined && rest.recons) return w;
  return {
    ...rest,
    agency: { ...rest.agency, ackDays: rest.agency.ackDays ?? 2, resolveDays: rest.agency.resolveDays ?? 14 },
    trades: rest.trades ?? [], complaints: rest.complaints ?? [], safety: rest.safety ?? [], recons: rest.recons ?? [],
    tasks: rest.tasks.filter((t) => (t.kind as string) !== "aml"),
  };
}
