import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, localLogin } from "../lib/password.ts";

const env = { email: "me@example.test", password: "pw" };

test("local login needs both values to be set and to match", () => {
  assert.equal(localLogin(env, " ME@example.test ", "pw")?.name, "me");
  assert.equal(localLogin(env, "me@example.test", "nope"), null);
  assert.equal(localLogin(env, "other@example.test", "pw"), null);
  assert.equal(localLogin({}, "", ""), null);
});

test("password hashes depend on the salt", async () => {
  assert.equal(await hashPassword("pw", "a"), await hashPassword("pw", "a"));
  assert.notEqual(await hashPassword("pw", "a"), await hashPassword("pw", "b"));
});
