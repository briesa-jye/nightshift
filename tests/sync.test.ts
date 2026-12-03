import { test } from "node:test";
import assert from "node:assert/strict";
import { createSync, type Cache, type Remote, type Row, type Status } from "../lib/sync.ts";

function setup(row: Row<string> | null = null) {
  const server = { row, down: false };
  const local = { data: null as string | null, version: null as number | null, dirty: false };
  const seen: Status[] = [];
  const remote: Remote<string> = {
    async load() { if (server.down) throw new Error("down"); return server.row; },
    async save(data, version) {
      if (server.down) throw new Error("down");
      if ((server.row?.version ?? null) !== version) return null;
      server.row = { data, version: (version ?? 0) + 1 };
      return server.row.version;
    },
  };
  const cache: Cache<string> = { read: () => ({ ...local }), write: (data, version, dirty) => Object.assign(local, { data, version, dirty }) };
  return { server, local, seen, sync: createSync(remote, cache, (s) => seen.push(s)) };
}

test("changes are saved in order and end clean", async () => {
  const t = setup();
  await t.sync.start();
  t.sync.changed("one");
  await t.sync.changed("two");
  assert.deepEqual([t.server.row?.data, t.local.data, t.local.dirty], ["two", "two", false]);
  assert.equal(t.local.version, t.server.row?.version);
});

test("an unsaved change survives being offline and is sent later", async () => {
  const t = setup({ data: "old", version: 3 });
  await t.sync.start();
  t.server.down = true;
  await t.sync.changed("new");
  assert.deepEqual([t.local.dirty, t.seen.at(-1)], [true, "offline"]);
  t.server.down = false;
  await t.sync.retry();
  assert.deepEqual(t.server.row, { data: "new", version: 4 });
});

test("a newer copy from another device is not overwritten", async () => {
  const t = setup({ data: "old", version: 1 });
  await t.sync.start();
  t.server.row = { data: "theirs", version: 2 };
  await t.sync.changed("mine");
  assert.deepEqual([t.server.row.data, t.local.data, t.seen.at(-1)], ["theirs", "theirs", "replaced"]);
});
