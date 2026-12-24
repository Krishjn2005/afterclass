// Run only against a local production build. Browser API requests use fixtures, no account writes.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import assert from "node:assert/strict";
import { boards, toListing } from "../app/employer-feeds.js";
import { groupFor } from "../app/feed-groups.js";
import { roles } from "../app/data.js";
const port = 31876,
  origin = "http://127.0.0.1:" + port;
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NODE_ENV: "production",
  NEXT_TELEMETRY_DISABLED: "1",
  ADMIN_EMAIL: "owner@example.test",
  GOOGLE_CLIENT_ID: "test-only",
  REPORT_EMAIL: "support@example.test",
  SESSION_SECRET: randomBytes(48).toString("hex"),
  BLOB_READ_WRITE_TOKEN: "test-only",
};
const software = roles.find((r) => r.id === "enc");
const server = () =>
  spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { env, stdio: ["ignore", "pipe", "inherit"] },
  );
let browser, child;
const jobs = { general: [], lever: [] };
if (process.env.BOARD_FIXTURES) {
  for (const b of boards) {
    const body = JSON.parse(
      readFileSync(process.env.BOARD_FIXTURES + "/" + b[2] + ".json", "utf8"),
    );
    jobs[groupFor(b)].push(
      ...(body.jobs || body)
        .map((r) => toListing(b, r, new Date().toISOString()))
        .filter(Boolean),
    );
  }
}
try {
  child = server();
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Server timeout")), 20000);
    child.stdout.on("data", (buf) => {
      if (buf.toString().includes("Ready")) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.on("exit", () => {
      clearTimeout(timer);
      reject(Error("Test server stopped"));
    });
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  for (const width of [390, 320, 430, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 641 : 860 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5500);
    const errors = [],
      issues = [];
    page.on("pageerror", (err) => {
      console.error(err.message.slice(0, 140));
      errors.push(err.message);
    });
    await page.route("**/*", (route) => {
      const {
        pathname,
        origin: host,
        searchParams,
      } = new URL(route.request().url());
      if (host !== origin) return route.abort();
      if (pathname === "/api/student")
        return route.fulfill({ json: { passkey: true } });
      if (pathname === "/api/projects") return route.fulfill({ json: {} });
      if (pathname === "/api/openings")
        return route.fulfill({
          json: {
            boards: boards.filter(
              (b) => groupFor(b) === searchParams.get("group"),
            ).length,
            jobs: jobs[searchParams.get("group")],
            sources: [],
            nextRefreshAt: Date.now() + 21600000,
          },
        });
      if (pathname === "/api/submissions")
        return route.fulfill({ json: { jobs: [] } });
      return route.continue();
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const close = () => click("Close");
    let total = 0;
    async function check(label) {
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll(
          "html,body,main,nav,dialog[open],dialog[open] .inside,article,.sub,.home-tools,.sheet-hero,.box,.actions,.hero",
        )) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
            bad.push([
              el.className || el.nodeName,
              el.clientWidth,
              el.scrollWidth,
            ]);
        }
        return bad.slice(0, 4);
      });
      if (overflow.length) {
        issues.push([label, overflow]);
        console.log("Overflow", width, label, JSON.stringify(overflow));
      }
      if (process.env.SHOTS && [390, 320, 1440].includes(width))
        await page.screenshot({
          path: process.env.SHOTS + "/" + width + "-" + label + ".png",
        });
      total++;
    }
    // Keep the catalogue regression reproducible after the editorial cutoff.
    await page.clock.setFixedTime(
      new Date(software.reviewedOn + " 12:00:00 GMT+0530"),
    );
    await page.goto(origin, { waitUntil: "networkidle" });
    await check("home");
    assert.ok(
      await page
        .locator(".city span")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Show All India in full",
    );
    await click("Check a job post for red flags");
    const input = page.locator("#raw-post");
    await input.fill(
      "Earn ₹3,000 a day liking videos. No interview. Pay ₹499 to register. WhatsApp only.",
    );
    await click("Check this post");
    await page.getByText("High risk", { exact: true }).waitFor();
    await check("checker");
    if (width === 390) {
      await click("Clear");
      const sample = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 700;
        c.height = 160;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = "black";
        ctx.font = "44px Arial";
        ctx.fillText("No interview. WhatsApp only.", 28, 92);
        return c.toDataURL().split(",")[1];
      });
      await page.locator('input[type="file"]').setInputFiles({
        name: "post.png",
        mimeType: "image/png",
        buffer: Buffer.from(sample, "base64"),
      });
      await page.waitForFunction(
        () =>
          document
            .querySelector("#raw-post")
            .value.toLowerCase()
            .includes("interview"),
        null,
        { timeout: 28000 },
      );
      console.log("Local screenshot OCR passed");
    }
    await close();
    await click("What will you really earn per hour?");
    await page.getByLabel("Offered pay", { exact: false }).fill("1000");
    await page.getByLabel("Pay period").selectOption("project");
    await page.getByLabel("Work hrs", { exact: false }).fill("3");
    await page.getByLabel("Extra hrs", { exact: false }).fill("2");
    await page.getByText("₹200 per hour").waitFor();
    await check("calculator");
    await close();
    await click("Government");
    await page.getByLabel("Search opportunities").fill("software");
    await click("Search");
    await button(software.title).waitFor();
    await click("Government");
    await page
      .getByRole("button", { name: /Show \d+ match(es)? in all categories/ })
      .click();
    await click(software.title);
    await check("details");
    assert.equal(
      await page.getByRole("link", { name: "Report listing" }).count(),
      1,
    );
    for (const name of [
      "Draft a message",
      "Set reminder",
      "Calculate take-home",
    ]) {
      await click(name);
      await check(name.split(" ")[0]);
      await close();
      await click(software.title);
    }
    await close();
    await click("Clear all");
    for (const order of ["Closing soon", "Monthly pay", "Newest first"]) {
      await page.getByLabel("Sort results").selectOption(order);
      await check(order.split(" ")[0]);
    }
    if (jobs.general.length || jobs.lever.length) {
      await page.locator(".opener").first().click();
      await check("feed");
      await close();
    }
    for (const name of [
      "How listings work",
      "Filters",
      "Sign in",
      "Job boards",
      "Privacy & safety",
      "Post a role",
    ]) {
      await click(name);
      await check(name.split(" ")[0]);
      if (name === "Sign in") {
        await click("Set up a guest profile");
        await check("profile");
      }
      await close();
    }
    await page.locator("button.city").click();
    await check("location");
    await close();
    for (const [name, slug] of [
      ["Skill radar", "skills"],
      ["Learn", "learn"],
      ["Govt schemes", "govt"],
      ["Saved", "saved"],
      ["Find work", "search"],
    ]) {
      await page
        .locator("nav")
        .getByRole("button", { name, exact: true })
        .click();
      await check(slug);
      if (
        slug === "skills" &&
        (await page.locator(".skill-tags button").count())
      ) {
        await page.locator(".skill-tags button").first().click();
        await page.locator(".opener").first().waitFor();
      }
      if (slug === "learn") {
        await page.locator("button.course").first().click();
        await check("lesson");
        await close();
      }
    }
    await page.goto(origin + "/admin");
    await page.getByText("Owner sign-in required").waitFor();
    await check("admin");
    // Reproduce long review links using an existing public URL. No private queue access.
    await page.locator("main").evaluate(
      (main, url) => {
        const box = document.createElement("section");
        box.className = "box moderation";
        const link = document.createElement("a");
        link.className = "text";
        link.textContent = url;
        box.append(link);
        main.replaceChildren(box);
      },
      roles.reduce(
        (longest, r) => (r.url.length > longest.length ? r.url : longest),
        "",
      ),
    );
    await check("review-link");
    assert.equal(
      (await page.goto(origin + "/phone-test-missing")).status(),
      404,
    );
    await check("missing");
    console.log(
      width,
      total,
      "views",
      issues.length,
      "overflows",
      errors.length,
      "page errors",
    );
    if (issues.length || errors.length) process.exitCode = 1;
    await page.close();
  }
} finally {
  await browser?.close();
  if (child?.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
}
