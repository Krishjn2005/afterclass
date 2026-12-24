import { test } from "node:test";
import assert from "node:assert/strict";
import { roles } from "../app/data.js";
import { reportLink } from "../app/reports.js";
test("email links stay off without an address, include public context and omit private posts", () => {
  const email = "support@example.test";
  const listing = roles.find((r) => r.id === "enc");
  assert.equal(reportLink(), "");
  assert.equal(reportLink(email + "?bcc=other@example.test"), "");
  const url = new URL(reportLink(email, listing));
  assert.equal(url.pathname, email);
  assert.ok(url.searchParams.get("body").includes(listing.title));
  assert.equal(url.searchParams.size, 2);
  assert.equal(
    new URL(reportLink(email, { ...listing, custom: true })).searchParams.get(
      "body",
    ),
    new URL(reportLink(email)).searchParams.get("body"),
  );
});
