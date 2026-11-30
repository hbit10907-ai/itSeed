import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdminIdentity } from "./admin-identity.ts";

test("signed-in owner can edit even when the Site user ID differs from the account ID", () => {
  assert.equal(isAdminIdentity("site-scoped-user", "Owner@Example.com", "owner@example.com"), true);
});

test("other visitors and anonymous requests cannot edit", () => {
  assert.equal(isAdminIdentity("other-user", "viewer@example.com", "owner@example.com"), false);
  assert.equal(isAdminIdentity(null, "owner@example.com", "owner@example.com"), false);
  assert.equal(isAdminIdentity("site-scoped-user", null, "owner@example.com"), false);
  assert.equal(isAdminIdentity("site-scoped-user", "owner@example.com", undefined), false);
});
