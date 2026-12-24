import assert from "node:assert/strict";
import { test } from "node:test";
import { boards, category, load, toListing } from "../app/employer-feeds.js";
import { makeCache, interval } from "../app/feed-cache.js";
import {
  reviewLabel,
  feedStatus,
  sortListings,
  sections,
  sourceLabel,
} from "../app/listings.js";
import { roles } from "../app/data.js";

const paytm = roles.find((r) => r.id === "paytm");
test("fresh boards share a refresh, keep original times on outages, drop missing jobs on recovery", async () => {
  let now = Date.now(),
    attempts = 0;
  const first = new Date(now).toISOString();
  const row = { ...paytm, live: true, fetchedAt: first };
  const get = makeCache(
    boards.slice(0, 1),
    async () => {
      attempts++;
      if (attempts === 2) throw Error("offline");
      return {
        jobs: attempts === 1 ? [row, row] : [],
        fetchedAt: new Date(now).toISOString(),
      };
    },
    () => now,
    () => false,
  );
  const [a, b] = await Promise.all([get(), get()]);
  assert.deepEqual(a, b);
  assert.equal(a.jobs.length, 1);
  assert.equal(feedStatus(a), "");
  now += interval - 1;
  await get();
  assert.equal(attempts, 1);
  now++;
  const fallback = await get();
  assert.equal(fallback.jobs[0].fetchedAt, first);
  assert.match(reviewLabel(fallback.jobs[0]), /Last fetched .*IST/);
  assert.match(feedStatus(fallback), /Paytm/);
  now += interval;
  assert.deepEqual((await get()).jobs, []);
});
test("stalled responses have independent time limits", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (url) =>
    url.includes("lever.co")
      ? { ok: true, json: () => new Promise(() => {}) }
      : Response.json({ jobs: [] }),
  );
  const get = makeCache(boards.slice(0, 3), load, Date.now, () => false);
  const work = get();
  await new Promise(setImmediate);
  t.mock.timers.tick(4500);
  const result = await work;
  assert.equal(result.boards, 2);
  assert.deepEqual(
    result.sources.filter((s) => !s.ok).map((s) => s.name),
    ["Paytm"],
  );
});
test("only eligible entry-level and India listings pass, with no guessed dates", () => {
  for (const x of ["Intern", "Trainee", "Apprentice", "Fresher"])
    assert.ok(category(x));
  for (const x of ["Internal", "Freelancer", "Director", "Full time"])
    assert.equal(category(x), undefined);
  const stamp = new Date().toISOString();
  const entry = {
    text: paytm.title,
    hostedUrl: paytm.url,
    id: paytm.id,
    categories: { location: paytm.city },
  };
  const row = toListing(boards[0], entry, stamp);
  assert.ok(row);
  assert.equal(row.unit, "Not stated");
  assert.equal(sourceLabel(row), "");
  assert.equal(
    toListing(boards[0], { ...entry, closed: true }, stamp),
    undefined,
  );
  assert.equal(
    toListing(
      boards[0],
      { ...entry, categories: { location: "Remote" } },
      stamp,
    ),
    undefined,
  );
  const later = { ...row, postedAt: stamp },
    earlier = {
      ...row,
      createdAt: new Date(Date.now() - interval).toISOString(),
    };
  const result = sortListings([row, earlier, later], "Newest first");
  assert.deepEqual(result, [later, earlier, row]);
  assert.deepEqual(sections(result, "Newest first")[1].items, [row]);
});
