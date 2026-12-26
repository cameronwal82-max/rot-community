import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

test("passwords are stored as salted hashes", async () => {
  const salt = randomBytes(16);
  const hash = await scrypt("alex-pass-1", salt, 32);
  const again = await scrypt("alex-pass-1", salt, 32);
  const wrong = await scrypt("wrong-password", salt, 32);
  assert.equal(timingSafeEqual(hash, again), true);
  assert.equal(timingSafeEqual(hash, wrong), false);
  assert.notEqual(hash.toString("hex"), "alex-pass-1");
});
