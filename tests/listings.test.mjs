import { test } from "node:test";
import assert from "node:assert/strict";
import { nearby, roles } from "../app/data.js";
import {
  allCategories,
  searchListings,
  filters,
  sortListings,
  sections,
  lastDay,
  monthlyRate,
  reviewLabel,
  requestFeeds,
  feedStatus,
} from "../app/listings.js";
test("monthly rankings ignore the top of a range and separate rates with other units", () => {
  const r = (id) => roles.find((x) => x.id === id);
  const a = sortListings(
    [r("lim"), r("reels"), r("vision"), r("auto"), r("enc"), r("cube")],
    "Monthly pay",
  );
  assert.deepEqual(
    sections(a, "Monthly pay").map((g) => g.items.map((x) => x.id)),
    [["enc", "auto", "lim"], ["vision"], ["reels"], ["cube"]],
  );
  assert.equal(monthlyRate(r("vision")), 0);
});
test("last day means the last inclusive IST day for a known deadline, never an editorial removal", () => {
  const zen = roles.find((r) => r.id === "zen");
  assert.equal(lastDay(zen), "2026-12-31");
  assert.equal(lastDay(roles[0]), "");
  assert.equal(lastDay(roles[1]), "");
  assert.equal(sortListings([roles[0], zen], "Closing soon")[0], zen);
  assert.equal(reviewLabel(roles[0]), "Reviewed 22 Dec 2026");
  assert.equal(
    reviewLabel({ live: true, fetchedAt: "2026-12-23" }),
    "Fetched 23 Dec 2026",
  );
  assert.equal(reviewLabel({ custom: true }), "Added by you");
});
test("hung request and response with no data both fall back to curated listings", async (t) => {
  const fake = t.mock.method(globalThis, "fetch", () => new Promise(() => {}));
  assert.equal((await requestFeeds(undefined, 25)).boards, 0);
  fake.mock.mockImplementation(async () =>
    Response.json({ error: "offline" }, { status: 503 }),
  );
  assert.match(feedStatus(await requestFeeds()), /curated listings only/);
  assert.doesNotMatch(feedStatus({ boards: null }), /Checking/);
  assert.match(
    feedStatus({ boards: 2, sources: [{ name: "Paytm", ok: false }] }),
    /Paytm unavailable/,
  );
});

test("a new Pune software search leaves Government and finds Software & AI Intern", () => {
  const pune = roles.filter((r) => nearby(r, "Pune"));
  const government = { ...filters, kind: "Government" };
  const limited = searchListings(pune, "Pune", government, "software");
  assert.equal(limited.matches.length, 0);
  const expanded = searchListings(
    pune,
    "Pune",
    allCategories(government),
    "software",
  );
  assert.ok(expanded.matches.some((r) => r.title === "Software & AI Intern"));
  assert.equal(limited.allCount, expanded.matches.length);
  assert.equal(government.kind, "Government");
});

test("other categories keep the same city, field, source and pay constraints", () => {
  const current = {
    ...filters,
    kind: "Government",
    area: "In my city",
    source: "Wellfound",
    field: "Technology",
    paid: true,
    min: 1,
  };
  const { matches, allCount } = searchListings(
    roles,
    "Pune",
    current,
    "SOFTWARE",
  );
  assert.equal(matches.length, 0);
  assert.equal(allCount, 1);
  const expanded = allCategories(current);
  assert.deepEqual(expanded, { ...current, kind: "All" });
  assert.deepEqual(
    searchListings(roles, "Pune", expanded, "software").matches.map(
      (r) => r.title,
    ),
    ["Software & AI Intern"],
  );
  assert.equal(
    searchListings(
      roles,
      "Pune",
      { ...current, area: "Remote only" },
      "software",
    ).allCount,
    0,
  );
});

test("a genuine miss has no alternatives and a selected tab still narrows results", () => {
  const government = { ...filters, kind: "Government" };
  const miss = searchListings(roles, "Pune", government, "no-such-keyword");
  assert.deepEqual(miss, { matches: [], allCount: 0 });
  const tab = searchListings(roles, "Pune", government, "");
  assert.ok(
    tab.matches.length > 0 && tab.matches.every((r) => r.type === "Government"),
  );
  assert.equal(tab.allCount, roles.length);
});
