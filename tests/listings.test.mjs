import { test } from "node:test";
import assert from "node:assert/strict";
import { indiaDate, nearby, roles } from "../app/data.js";
import {
  activeListings,
  listingSkills,
  watchIndiaDate,
  allCategories,
  categoryHint,
  searchListings,
  filters,
  sortListings,
  sections,
  lastDay,
  deadlineLabel,
  monthlyRate,
  reviewLabel,
  requestFeeds,
  feedStatus,
} from "../app/listings.js";
test("all catalogue deadlines expire at IST midnight, even with a stale copy from a board", () => {
  const dated = roles.filter(lastDay);
  assert.ok(dated.length);
  for (const role of dated) {
    const midnight = Date.parse(role.until + "T00:00:00+05:30");
    const before = indiaDate(new Date(midnight - 1));
    const after = indiaDate(new Date(midnight));
    assert.equal(before, lastDay(role));
    const duplicate = { url: role.url, live: true };
    const visible = (date) =>
      activeListings(roles, [duplicate], date, {}).filter(
        (r) => r.url === role.url,
      );
    assert.deepEqual(visible(before), [role]);
    assert.deepEqual(visible(after), []);
  }
});
test("undated government portals stay available, as do active employer posts after an editorial cutoff", () => {
  const paytm = roles.find((r) => r.id === "paytm");
  const employerPost = { url: paytm.url, live: true };
  const active = activeListings(roles, [employerPost], paytm.until, {});
  assert.ok(active.includes(employerPost));
  assert.ok(!active.includes(paytm));
  for (const role of roles.filter((r) => r.type === "Government" && !r.until)) {
    assert.ok(active.includes(role));
  }
});
test("open, resumed and restored tabs switch dates at the IST boundary", (t) => {
  const role = roles.find((r) => r.id === "vort");
  const midnight = Date.parse(role.until + "T00:00:00+05:30");
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: midnight - 1 });
  const page = new EventTarget();
  page.document = new EventTarget();
  const dates = [];
  const stop = watchIndiaDate((day) => dates.push(day), page);
  t.mock.timers.tick(1);
  assert.deepEqual(dates, [lastDay(role), role.until]);
  stop();
  for (const [target, event] of [
    [page, "pageshow"],
    [page.document, "visibilitychange"],
  ]) {
    t.mock.timers.setTime(midnight - 1);
    const seen = [];
    const unsubscribe = watchIndiaDate((day) => seen.push(day), page);
    // Advance wall time without running the midnight callback.
    t.mock.timers.setTime(midnight);
    target.dispatchEvent(new Event(event));
    assert.deepEqual(seen, [lastDay(role), role.until]);
    unsubscribe();
    target.dispatchEvent(new Event(event));
    t.mock.timers.tick(86400000);
    assert.equal(seen.length, 2);
  }
  assert.equal(dates.length, 2);
});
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
  assert.equal(monthlyRate(r("lim")), 2000);
  assert.ok(r("lim").high > r("enc").pay);
  assert.deepEqual(
    sections(a, "Monthly pay").map((g) => g.label),
    [
      "Monthly pay",
      "Hourly pay",
      "Project budgets",
      "Pay varies or isn’t listed",
    ],
  );
  const sorted = sortListings(roles, "Monthly pay");
  const monthly = sorted.filter((x) => monthlyRate(x) > 0);
  assert.deepEqual(sorted.slice(0, monthly.length), monthly);
  assert.ok(monthly.every((x, i) => !i || x.pay <= monthly[i - 1].pay));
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
    "Last fetched 23 Dec 2026",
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
    /refresh openings from Paytm/,
  );
});

test("a new Pune software search leaves Government and finds Software & AI Intern", () => {
  const pune = roles.filter((r) => nearby(r, "Pune"));
  const government = { ...filters, kind: "Government" };
  const limited = searchListings(pune, "Pune", government, "software");
  assert.equal(limited.matches.length, 0);
  assert.equal(categoryHint({ matches: [], allCount: 0 }), "");
  assert.equal(
    categoryHint({ matches: [], allCount: 1 }),
    "Show 1 match in all categories",
  );
  assert.equal(
    categoryHint({ matches: [], allCount: 2 }),
    "Show 2 matches in all categories",
  );
  const expanded = searchListings(
    pune,
    "Pune",
    allCategories(government),
    "software",
  );
  assert.ok(expanded.matches.some((r) => r.title === "Software & AI Intern"));
  assert.equal(limited.allCount, expanded.matches.length);
  assert.equal(categoryHint(expanded), "");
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
test("cards and details show the inclusive day, including on deadline day", () => {
  const role = roles.find((r) => r.id === "vort");
  assert.equal(
    deadlineLabel(role, lastDay(role)),
    "Apply by 7 Jan 2027, 11:59 pm IST",
  );
  assert.equal(deadlineLabel(role, role.until), "Closed · 7 Jan 2027");
  for (const r of roles.filter((r) => !lastDay(r))) {
    assert.equal(deadlineLabel(r, indiaDate()), "");
  }
});
test("skills are unique, alphabetical and each opens matching work", () => {
  const candidates = roles.filter((r) => nearby(r, "Pune"));
  const skills = listingSkills(candidates);
  assert.ok(skills.length);
  assert.deepEqual(
    skills,
    [...new Set(skills)].sort((a, b) => a.localeCompare(b, "en-IN")),
  );
  assert.deepEqual(
    listingSkills(roles.filter((r) => r.type === "Government")),
    [],
  );
  for (const skill of skills) {
    const { matches } = searchListings(candidates, "Pune", filters, skill);
    assert.ok(
      matches.some((r) => r.skills.includes(skill)),
      skill,
    );
  }
});
