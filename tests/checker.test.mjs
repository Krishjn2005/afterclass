import { test } from "node:test";
import assert from "node:assert/strict";
import { assess } from "../app/risk.js";
import {
  publicAddress,
  parseUrl,
  readJob,
  readPublic,
  domainAge,
} from "../app/check-link.js";
import { throttle } from "../app/server-guard.js";
test("user example explains all four signals", () => {
  const r = assess(
    "Earn ₹3,000 a day liking videos. No interview. Pay ₹499 to register. WhatsApp only.",
  );
  assert.equal(r.level, "High risk");
  assert.equal(r.reasons.length, 4);
});
test("reasons distinguish pressure, sensitive requests and domains", () => {
  for (const s of [
    "share bank details",
    "send OTP",
    "Aadhaar",
    "PAN card",
    "registration fee",
  ])
    assert.equal(assess(s).level, "High risk", s);
  for (const s of [
    "act now",
    "Telegram only",
    "https://paytm-jobs.com",
    "bit.ly",
    "https://micr0soft.com",
  ])
    assert.equal(assess(s).level, "Some warning signs", s);
  assert.equal(
    assess("No application fees. Never share your OTP.").level,
    "No warning signs found",
  );
  assert.equal(assess("", { recent: true }).level, "Some warning signs");
});
test("URL guard rejects non-public addresses, mixed DNS and blocked redirects without making requests", async () => {
  for (const address of [
    "127.0.0.1",
    "10.0.0.1",
    "::1",
    "::ffff:192.168.0.1",
    "169.254.169.254",
    "fe80::1",
    "fc00::1",
  ])
    assert.equal(publicAddress(address), false);
  for (const u of [
    "file:///etc",
    "https://linkedin.com/jobs",
    "https://internshala.com",
    "http://localhost",
    "http://127.0.0.1",
    "https://a@paytm.com",
  ])
    assert.throws(() => parseUrl(u));
  const u = parseUrl("https://paytm.com/");
  const signal = new AbortController().signal;
  await assert.rejects(
    readPublic(u, signal, 100, async () => [{ address: "127.0.0.1" }]),
  );
  await assert.rejects(
    readJob(u, signal, async () => ({ redirect: "http://localhost/" })),
  );
  let calls = 0;
  await assert.rejects(
    readJob(u, signal, async () => {
      calls++;
      return { redirect: "/" };
    }),
  );
  assert.equal(calls, 4);
  assert.equal(
    await domainAge(u.hostname, signal, async () => ({
      body: JSON.stringify({
        ldhName: u.hostname,
        events: [
          { eventAction: "registration", eventDate: new Date().toISOString() },
        ],
      }),
    })),
    true,
  );
});
test("burst limits reset", () => {
  const request = new Request("https://afterclass.test");
  assert.ok(throttle(request, "test", 1, 100, 0));
  assert.ok(!throttle(request, "test", 1, 100, 1));
  assert.ok(throttle(request, "test", 1, 100, 101));
});
