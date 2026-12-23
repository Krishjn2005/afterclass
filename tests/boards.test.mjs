import { test } from "node:test";
import assert from "node:assert/strict";
import { roles, links, indiaDate } from "../app/data.js";
import {
  canList,
  nextChecks,
  nextMidnightIST,
  reviewLabel,
  monthlyRate,
  sections,
  sortListings,
} from "../app/listings.js";
import { projectChecks, projectState } from "../app/projects.js";
import { buildMessage, parsePost } from "../app/student-tools.js";

const boards = (...args) =>
  Object.fromEntries(links(...args).map(([name, url]) => [name, new URL(url)]));
const role = (id) => roles.find((r) => r.id === id);
const reels = role("reels");
const active = {
  id: reels.projectId,
  status: "active",
  frontend_project_status: "open",
};

test("default links suggest actual work and retain the search location", () => {
  const b = boards("", "Pune", "All", "All");
  for (const url of Object.values(b)) assert.doesNotMatch(url.href, /student/i);
  assert.equal(b.LinkedIn.searchParams.get("keywords"), "internship");
  assert.equal(b.LinkedIn.searchParams.get("location"), "Pune");
  assert.equal(b.Indeed.searchParams.get("q"), "internship");
  assert.equal(b.Internshala.pathname, "/internships/internship-in-pune/");
  assert.equal(b.Unstop.searchParams.get("searchTerm"), "internship");
  assert.equal(b["Freelancer.in"].searchParams.get("keyword"), "video editing");
  assert.equal(b.Upwork.searchParams.get("q"), "web development");
  assert.equal(b.Fiverr.searchParams.get("query"), "web development");
});
test("selected fields, user keywords, remote and work type carry over to board searches", () => {
  const b = boards("", "Remote", "All", "Video");
  assert.equal(b.LinkedIn.searchParams.get("keywords"), "video editing remote");
  assert.equal(b.LinkedIn.searchParams.get("f_WT"), "2");
  assert.equal(b.Upwork.searchParams.get("q"), "video editing");
  assert.equal(
    b.Internshala.pathname,
    "/internships/work-from-home-video-editing-internships/",
  );
  const typed = boards(
    "  web development internship ",
    "Pune",
    "Internship",
    "Video",
  );
  assert.equal(
    typed.LinkedIn.searchParams.get("keywords"),
    "web development internship",
  );
  assert.equal(typed.LinkedIn.searchParams.get("f_JT"), "I");
  assert.equal(
    typed.Internshala.pathname,
    "/internships/web-development-internship-in-pune/",
  );
  assert.equal(
    boards("C++ & QA", "Mumbai", "Part-time").Indeed.searchParams.get("q"),
    "C++ & QA part time",
  );
});
test("the Reels client is distinct from the source and follow-ups never address the marketplace as employer", () => {
  assert.equal(reels.company, "Client on Freelancer.in");
  assert.equal(reels.via, "Freelancer.in");
  assert.equal(reviewLabel(reels), "Reviewed 23 Dec 2026");
  assert.doesNotMatch(
    buildMessage(reels, null, "Follow up", [], "", ""),
    /Freelancer\.in/,
  );
});
test("an application fee triggers a warning without becoming pay", () => {
  const form = parsePost(
    "Remote design gig. Pay a ₹500 registration fee to apply.",
  );
  assert.equal(form.fees, true);
  assert.equal(form.pay, "");
  assert.equal(parsePost("No registration fee is required.").fees, false);
});
test("even large hourly rates and project budgets do not compete with a monthly range", () => {
  const range = role("lim");
  assert.equal(monthlyRate(range), 2000);
  assert.equal(range.high, 15000);
  const order = "Monthly pay";
  const rows = [
    range,
    { id: "hour", unit: "hour", pay: 50000 },
    { id: "gig", unit: "project", pay: 90000 },
    { id: "mid", unit: "month", pay: 3500 },
  ];
  assert.deepEqual(
    sections(sortListings(rows, order), order).map((g) => [
      g.label,
      ...g.items.map((x) => x.id),
    ]),
    [
      ["Monthly pay", "mid", "lim"],
      ["Hourly pay", "hour"],
      ["Project budgets", "gig"],
    ],
  );
});
test("the Python listing disappears as soon as 31 December ends in India", () => {
  const before = new Date("2026-12-31T18:29:59Z");
  const after = new Date(before.getTime() + nextMidnightIST(before));
  assert.equal(nextMidnightIST(before), 1000);
  assert.equal(nextMidnightIST(after), 86400000);
  assert.equal(canList(role("zen"), indiaDate(before), {}), true);
  assert.equal(canList(role("zen"), indiaDate(after), {}), false);
});
test("project checks use only current catalogue IDs and return no client details", async (t) => {
  const api = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ status: "success", result: { ...active, owner_id: 1234 } }),
  );
  assert.deepEqual(await projectChecks("2026-12-23"), { reels: "open" });
  assert.equal(
    api.mock.calls[0].arguments[0],
    "https://www.freelancer.com/api/projects/0.1/projects/40877695/",
  );
  assert.deepEqual(await projectChecks("2026-12-27"), {});
  assert.equal(api.mock.callCount(), 1);
});
test("awarded, private, removed or closed projects leave Explore even on their review day", async (t) => {
  const api = t.mock.method(globalThis, "fetch");
  for (const update of [
    { frontend_project_status: "awarded" },
    { status: "closed" },
    { nonpublic: true },
    { deleted: true },
    { hireme: true },
    404,
    410,
  ]) {
    api.mock.mockImplementation(async () =>
      typeof update === "number"
        ? new Response(null, { status: update })
        : Response.json({
            status: "success",
            result: { ...active, ...update },
          }),
    );
    const states = await projectChecks("2026-12-23");
    assert.equal(states.reels, "unavailable");
    assert.equal(canList(reels, "2026-12-23", states), false);
  }
});
test("timeouts, mismatched IDs and rate limits cannot reopen a closed project", async (t) => {
  const api = t.mock.method(globalThis, "fetch");
  for (const failure of [
    () => new Response(null, { status: 429 }),
    () => Response.json({ status: "success", result: { ...active, id: 500 } }),
    () => {
      throw new Error("timeout");
    },
  ]) {
    api.mock.mockImplementation(failure);
    assert.equal(await projectState(reels.projectId), "unknown");
  }
  const failed = { reels: "unknown" };
  assert.deepEqual(nextChecks({ reels: "unavailable" }, failed), {
    reels: "unavailable",
  });
  assert.equal(canList(reels, "2026-12-23", failed), true);
  assert.equal(canList(reels, "2026-12-24", failed), false);
  assert.equal(canList(reels, "2026-12-24", { reels: "open" }), true);
  assert.equal(canList(reels, "2026-12-27", { reels: "open" }), false);
});
