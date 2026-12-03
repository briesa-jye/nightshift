// Keeps a locally cached document in step with a remote copy. No network or storage of its own, so it can be tested.
export type Row<T> = { data: T; version: number };
export type Remote<T> = {
  load: () => Promise<Row<T> | null>;
  /** Save if the remote is still at `version` (null: no row yet). Returns the new version, or null if someone else got there first. */
  save: (data: T, version: number | null) => Promise<number | null>;
};
export type Cache<T> = {
  read: () => { data: T | null; version: number | null; dirty: boolean };
  write: (data: T | null, version: number | null, dirty: boolean) => void;
};
export type Status = "saved" | "saving" | "offline" | "replaced";

export function createSync<T>(remote: Remote<T>, cache: Cache<T>, report: (s: Status) => void) {
  let chain: Promise<unknown> = Promise.resolve();
  let edits = 0;
  const queue = (job: () => Promise<void>) => (chain = chain.then(job).catch(() => report("offline")));

  /** The remote copy wins: another device saved first. */
  const takeRemote = async () => {
    const row = await remote.load();
    cache.write(row?.data ?? null, row?.version ?? null, false);
    report("replaced");
  };

  const push = async () => {
    const { data, version, dirty } = cache.read();
    if (!dirty || data === null) return;
    report("saving");
    const at = edits;
    const next = await remote.save(data, version);
    if (next === null) return takeRemote();
    // Something may have changed while we were saving: keep it dirty so the next push sends it.
    const now = cache.read();
    cache.write(now.data, next, edits !== at);
    if (edits === at) report("saved");
  };

  return {
    /** A change was made locally. */
    changed(data: T) {
      edits++;
      cache.write(data, cache.read().version, true);
      return queue(push);
    },
    /** On opening: send anything unsaved if the remote has not moved on, otherwise take the remote copy. */
    async start() {
      const local = cache.read();
      const row = await remote.load();
      if (local.dirty && local.data !== null && (row?.version ?? null) === local.version) return queue(push);
      cache.write(row?.data ?? null, row?.version ?? null, false);
      report(local.dirty ? "replaced" : "saved");
    },
    retry: () => queue(push),
  };
}
