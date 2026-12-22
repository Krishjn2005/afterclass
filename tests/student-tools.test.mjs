import test from "node:test";
import assert from "node:assert/strict";
import { roles } from "../app/data.js";
import {
  parsePost,
  defaultHours,
  scheduleNote,
  timeAdvice,
  jobFromPost,
  cleanLink,
  pathFor,
  buildMessage,
  clockIST,
  dayAfter,
  nextReminder,
  calendarEvent,
  earnings,
} from "../app/student-tools.js";
test("reads a campus post without storing its text, contact, or private link", () => {
  const raw =
    "Frontend Intern at Campus Club\nHybrid in Pune. 12–15 hours per week. ₹8,000–10,000/month. React, TypeScript and CSS.\nCall 9934567890. https://example.test/invite?key=secret";
  const f = parsePost(raw);
  assert.equal(f.title, "Frontend Intern");
  assert.equal(f.company, "Campus Club");
  assert.equal(f.city, "Pune · Hybrid");
  assert.equal(f.hours, 12);
  assert.equal(f.upper, 15);
  assert.equal(f.pay, 8000);
  assert.equal(f.high, 10000);
  assert.equal(f.period, "week");
  assert.equal(f.type, "Internship");
  const saved = jobFromPost(f, "test");
  assert.equal(saved.path, "web");
  assert.doesNotMatch(JSON.stringify(saved), /invite|secret|9934567890|Call /);
  assert.match(timeAdvice(saved, { hours: "Under 10" }), /Over your limit/);
  assert.match(timeAdvice(saved, { hours: "10–20" }), /Within/);
  assert.match(
    timeAdvice({ ...saved, upper: 24 }, { hours: "10–20" }),
    /upper end/,
  );
});
test("does not infer weekly hours, wages, or skills without evidence", () => {
  const daily = parsePost(
    "Tutor\nRemote, 2 hrs/day.\nhttps://example.org/python",
  );
  assert.equal(daily.period, "day");
  assert.match(timeAdvice(daily, { hours: "Under 10" }), /how many days/);
  assert.equal(daily.pay, "");
  assert.deepEqual(daily.skills, ["Tutoring"]);
  assert.equal(pathFor(["Unknown skill"]), "");
  assert.equal(parsePost("₹400 registration fee").pay, "");
  assert.equal(parsePost("No registration fee").fees, false);
  assert.equal(
    parsePost("Security deposit of Rs. 500 and send OTP").fees,
    true,
  );
  assert.equal(parsePost("Share UPI PIN").codes, true);
});
test("recognizes Indian pay ranges, freelance gigs and non-tech work", () => {
  const f = parsePost(
    "Freelance Video Editor\n₹2-5k per project, Reels, DaVinci Resolve",
  );
  assert.equal(f.type, "Freelance");
  assert.equal(f.pay, 2000);
  assert.equal(f.high, 5000);
  assert.equal(f.unit, "project");
  assert.equal(pathFor(f.skills), "video");
  const g = parsePost(
    "Part time Maths tutor in Pune\nINR 500/hour, Mathematics, 2 h/day",
  );
  assert.equal(g.type, "Part-time");
  assert.equal(g.unit, "hour");
  assert.equal(g.pay, 500);
  assert.equal(pathFor(g.skills), "teach");
  assert.deepEqual(parsePost("Next.js MongoDB C++").skills, [
    "Next.js",
    "MongoDB",
    "C++",
  ]);
});
test("original links require HTTPS and cannot contain credentials", () => {
  assert.equal(
    cleanLink("https://example.org/jobs/123"),
    "https://example.org/jobs/123",
  );
  for (const url of [
    "",
    "http://a.test",
    "https://user:p@example.org",
    "javascript:alert(1)",
    "https://localhost",
    "https://a.test/a b",
  ])
    assert.equal(cleanLink(url), "");
});
test("draft uses selected skills, proof, availability, and no invented qualifications", () => {
  const msg = buildMessage(
    roles[0],
    { name: "Asha", hours: "10–20", skills: ["React", "Git"] },
    "Apply",
    ["React"],
    "I made a campus website.",
    "https://example.org",
  );
  assert.match(msg, /Asha/);
  assert.match(msg, /Auto Wisdom/);
  assert.match(msg, /React/);
  assert.match(msg, /campus website/);
  assert.match(msg, /10–20/);
  assert.doesNotMatch(msg, /Git|TypeScript/);
  assert.match(
    buildMessage(roles[0], null, "Ask about hours", [], "", ""),
    /during exams/,
  );
  assert.match(buildMessage(roles[1], null, "Apply", [], "", ""), /revisions/);
});
test("effective hourly rate accounts for fees, travel and revisions", () => {
  assert.deepEqual(earnings({ pay: 1000, unit: "project" }, 3, 1, 10, 100), {
    hourly: 200,
    total: 800,
  });
  assert.equal(earnings({ pay: 300, unit: "hour" }, 5, 1, 0, 0).hourly, 250);
  assert.equal(earnings({ pay: 5200, unit: "month" }, 10, 2, 0, 0).hourly, 100);
});
test("planned dates use Indian time and deadlines only for real close dates", () => {
  const now = new Date("2026-12-30T19:01:00Z");
  assert.equal(clockIST(now), "2026-12-31T00:31");
  assert.equal(dayAfter("2026-12-31", 1), "2027-01-01");
  assert.equal(
    nextReminder({ via: "Unstop", until: "2027-01-01" }, "Saved", now).at,
    "2026-12-31T18:00",
  );
  assert.equal(
    nextReminder({ via: "Wellfound", until: "2027-01-01" }, "Saved", now).at,
    "2027-01-01T18:00",
  );
  assert.equal(nextReminder({}, "Applied", now).at, "2027-01-03T18:00");
});
test("calendar events preserve Indian time and safely encode long names", () => {
  const event = calendarEvent(
    {
      id: "a",
      title: "React, CSS; " + "शिक्षण".repeat(10),
      company: "Company\nLOCATION:bad",
      url: "https://example.com/?a=1&b=2",
    },
    { kind: "Apply", at: "2027-01-01T00:01" },
  );
  assert.match(event.ics, /DTSTART:20261231T183100Z\r\nDTEND:20261231T184600Z/);
  assert.match(event.ics, /BEGIN:VALARM/);
  assert.doesNotMatch(event.ics, /\nLOCATION:/);
  assert.ok(
    event.ics.split("\r\n").every((line) => Buffer.byteLength(line) <= 75),
  );
  const url = new URL(event.google);
  assert.equal(
    url.searchParams.get("dates"),
    "20261231T183100Z/20261231T184600Z",
  );
  assert.match(url.searchParams.get("details"), /a=1&b=2/);
});

test("compares confirmed hours and handles projects without inventing a weekly schedule", () => {
  const f = parsePost(
    "Freelance video editing at Example Studio\nPay: ₹1,500/project. About 6 hours total.",
  );
  assert.equal(f.period, "project");
  assert.equal(defaultHours(f), 6);
  assert.match(timeAdvice(f, { hours: "Under 10" }), /revisions/);
  assert.match(
    scheduleNote(roles[0], { hours: "Under 10" }),
    /Over your limit/,
  );
  assert.equal(scheduleNote(roles[4], { hours: "Under 10" }), "");
  assert.match(
    buildMessage(roles[1], null, "Ask about hours", [], "", ""),
    /first draft/,
  );
});
