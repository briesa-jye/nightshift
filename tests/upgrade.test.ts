import { test } from "node:test";
import assert from "node:assert/strict";
import { upgrade } from "../lib/upgrade.ts";
import { emptyWorkspace } from "../lib/seed.ts";

test("an older workspace loses AML and gains the new registers", () => {
  const w = emptyWorkspace("Test Agency", "WA", "Sam", "office");
  const { trades, complaints, safety, recons, ...older } = w;
  const next = upgrade({ ...older, aml: [], tasks: [{ kind: "aml" }, { kind: "reply" }] } as unknown as typeof w);
  assert.equal("aml" in next, false);
  assert.deepEqual([next.trades, next.complaints, next.safety, next.recons], [trades, complaints, safety, recons]);
  assert.deepEqual(next.tasks.map((t) => t.kind), ["reply"]);
  assert.equal(upgrade(w), w);
});
