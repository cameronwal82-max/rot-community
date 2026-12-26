import test from "node:test";
import assert from "node:assert/strict";

function formatMemberName(firstName, nickname) {
  const first = firstName.trim();
  const nick = nickname?.trim();
  return nick ? `${first} "${nick}"` : first;
}

test("member names show first name and optional nickname", () => {
  assert.equal(formatMemberName("Alex", "Al"), 'Alex "Al"');
  assert.equal(formatMemberName("Alex", ""), "Alex");
  assert.equal(formatMemberName("Alex"), "Alex");
});
