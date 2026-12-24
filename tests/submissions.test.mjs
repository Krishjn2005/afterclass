import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { randomBytes } from "node:crypto";
import { decision, publishedRoles, pendingEntry } from "../app/submissions.js";
import { ownerClaim, isOwner, submissionsEnabled } from "../app/admin-auth.js";
import { indiaDate, roles } from "../app/data.js";
test("only a current owner session can review and configuration fails closed", async () => {
  delete process.env.ADMIN_EMAIL;
  assert.equal(submissionsEnabled(), false);
  const owner = "test-owner@gmail.com",
    subject = "google-test";
  Object.assign(process.env, {
    ADMIN_EMAIL: owner,
    GOOGLE_CLIENT_ID: "local",
    SESSION_SECRET: randomBytes(48).toString("hex"),
    BLOB_READ_WRITE_TOKEN: "local",
  });
  const args = { email_verified: true, email: owner };
  assert.deepEqual(ownerClaim({ ...args, email_verified: false }, subject), {});
  assert.deepEqual(
    ownerClaim({ ...args, email: "another@example.com" }, subject),
    {},
  );
  const origin = "https://afterclass.test";
  const jwt = await new SignJWT({
    ...ownerClaim(args, subject),
    sub: subject,
    provider: "Google",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("__Host-aclogin")
    .setAudience(origin)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(process.env.SESSION_SECRET));
  assert.equal(await isOwner(jwt, origin), true);
  assert.equal(await isOwner(jwt, "https://another.test"), false);
  process.env.ADMIN_EMAIL = "other@gmail.com";
  assert.equal(await isOwner(jwt, origin), false);
});
test("spam and invalid entries fail, submissions cannot set their own approval state", () => {
  const r = roles.find((r) => r.id === "paytm");
  const data = {
    ...r,
    body: [r.body, ...r.needs].join(" "),
    consent: "yes",
    skills: r.skills.join(", "),
    pay: "",
    unit: "month",
    deadline: indiaDate(),
    status: "approved",
  };
  const entry = pendingEntry(data);
  assert.equal(entry.status, "pending");
  assert.throws(() => pendingEntry({ ...data, trap: "spam" }));
  assert.throws(() => pendingEntry({ ...data, url: "javascript:alert()" }));
  assert.throws(() => pendingEntry({ ...data, path: "unknown" }));
  assert.deepEqual(publishedRoles([entry, decision(entry, "reject")]), []);
  const approved = publishedRoles([decision(entry, "approve")]);
  assert.equal(approved.length, 1);
  assert.equal(approved[0].title, r.title);
  assert.equal(approved[0].reviewedOn, undefined);
});
