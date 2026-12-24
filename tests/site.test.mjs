import test from "node:test";
import assert from "node:assert/strict";
import {
  roles,
  paths,
  indiaDate,
  current,
  score,
  nearby,
  local,
  net,
  links,
} from "../app/data.js";
import { GET } from "../app/api/openings/route.js";
test("Every role has unique id, source, instructions and study plan", () => {
  assert.equal(new Set(roles.map((r) => r.id)).size, roles.length);
  for (const r of roles) {
    assert.equal(new URL(r.url).protocol, "https:");
    assert.equal(r.needs.length, 3);
    assert.equal(paths[r.path].tasks.length, 3);
  }
  for (const p of Object.values(paths)) {
    assert.match(p.video, /^[\w-]{11}$/);
    assert.equal(new URL(p.url).protocol, "https:");
  }
});
test("A listing is removed at midnight in India", () => {
  const role = roles.find((r) => r.id === "zen");
  assert.ok(current(role, indiaDate(new Date("2026-12-31T18:29:59Z"))));
  assert.ok(!current(role, indiaDate(new Date("2026-12-31T18:30:00Z"))));
});
test("Local and remote results use different locations", () => {
  assert.ok(local(roles[2], "Pune"));
  assert.ok(nearby(roles[0], "Pune"));
  assert.ok(!nearby(roles[2], "Mumbai"));
  assert.ok(!local(roles[0], "Pune"));
});
test("Skills, city and interests affect rank", () => {
  const p = {
    fields: ["Teaching"],
    types: ["Part-time"],
    skills: ["Mathematics"],
    city: "Pune",
  };
  assert.ok(score(roles[3], p) > score(roles[1], p));
});
test("Budget units and fees", () => {
  assert.equal(net(roles[0], 10, 0, 500), 4500);
  assert.equal(net(roles[1], 10, 10, 30), 510);
  assert.equal(net(roles[3], 5, 0, 0), 6500);
});
test("External search parameters stay encoded", () => {
  let url = new URL(links("C++ & Node", "Pune", "Internship")[0][1]);
  assert.equal(url.searchParams.get("location"), "Pune");
  assert.ok(url.searchParams.get("keywords").includes("C++ & Node"));
});
test("Employer feed ignores failures and off-board destinations", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (!url.includes("/postings/paytm?")) throw Error("offline");
    const posting = {
      id: 1,
      text: "Design Intern",
      categories: { location: "Pune" },
      hostedUrl: "https://jobs.lever.co/paytm/1",
    };
    return Response.json([
      posting,
      { ...posting, hostedUrl: "https://example.com/" },
    ]);
  });
  const r = await (await GET()).json();
  assert.equal(r.boards, 1);
  assert.equal(r.jobs.length, 1);
  assert.equal(r.jobs[0].path, "design");
});
