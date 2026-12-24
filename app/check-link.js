import { lookup } from "node:dns/promises";
import { request as secure } from "node:https";
import { request as plain } from "node:http";
import ipaddr from "ipaddr.js";
import { getDomain } from "tldts";
import { convert } from "html-to-text";
import { shortHost } from "./risk.js";

const direct = new Set([
  "paytm.com",
  "razorpay.com",
  "enterpret.com",
  "rubrik.com",
  "phonepe.com",
  "microsoft.com",
  "google.com",
  "amazon.jobs",
  "infosys.com",
  "wipro.com",
  "tcs.com",
  "accenture.com",
  "flipkartcareers.com",
  "drivetrain.ai",
  "instawork.com",
  "cloudsek.com",
  "karya.in",
  "scopely.com",
  "tower-research.com",
  "cynlr.com",
  "sarvam.ai",
  "span.io",
]);
const boards = [
  "linkedin.com",
  "lnkd.in",
  "internshala.com",
  "indeed.com",
  "naukri.com",
  "unstop.com",
  "freelancer.com",
  "freelancer.in",
  "wellfound.com",
  "glassdoor.com",
  "upwork.com",
];
const reject = () => {
  throw Error("Paste the job description instead.");
};
export function publicAddress(address) {
  const ip = ipaddr.process(address);
  return (
    ip.range() === "unicast" &&
    (ip.kind() === "ipv4" || ip.match(ipaddr.parse("2000::"), 3))
  );
}
export function parseUrl(value) {
  if (
    typeof value !== "string" ||
    value.length > 1600 ||
    !/^https?:\/\//i.test(value) ||
    /[\s\\]/.test(value)
  )
    reject();
  const u = new URL(value);
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.port ||
    u.hostname.endsWith(".") ||
    !getDomain(u.hostname) ||
    shortHost(u.hostname) ||
    boards.some((d) => u.hostname === d || u.hostname.endsWith("." + d))
  )
    reject();
  u.hash = "";
  return u;
}
// Reads only direct employer pages and documented single-post endpoints.
export function target(u) {
  const m = u.pathname.match(/^\/([\w-]+)\/(?:jobs\/)?([\w-]+)\/?$/);
  if (
    m &&
    ["boards.greenhouse.io", "job-boards.greenhouse.io"].includes(u.hostname) &&
    /^\d+$/.test(m[2])
  )
    return new URL(
      "https://boards-api.greenhouse.io/v1/boards/" + m[1] + "/jobs/" + m[2],
    );
  if (m && u.hostname === "jobs.lever.co")
    return new URL(
      "https://api.lever.co/v0/postings/" + m[1] + "/" + m[2] + "?mode=json",
    );
  if (!direct.has(getDomain(u.hostname))) reject();
  return u;
}
export async function readPublic(url, signal, max, resolve = lookup) {
  signal.throwIfAborted();
  const records = await resolve(url.hostname, { all: true, verbatim: false });
  if (!records.length || records.some((a) => !publicAddress(a.address)))
    reject();
  const { address, family } = records[0];
  signal.throwIfAborted();
  return new Promise((done, fail) => {
    // Pin the checked address for this connection while retaining TLS hostname checks.
    const transport = url.protocol === "https:" ? secure : plain;
    const req = transport(
      url,
      {
        agent: false,
        signal,
        family,
        autoSelectFamily: false,
        lookup: (_h, _o, cb) => cb(null, address, family),
        headers: {
          Accept:
            "text/html, text/plain, application/json, application/rdap+json",
          "Accept-Encoding": "identity",
          "User-Agent": "Afterclass link checker",
        },
      },
      (res) => {
        const type = (res.headers["content-type"] || "").split(";")[0];
        if (
          [301, 302, 303, 307, 308].includes(res.statusCode) &&
          res.headers.location
        ) {
          done({ redirect: res.headers.location });
          res.destroy();
          return;
        }
        if (
          res.statusCode !== 200 ||
          Number(res.headers["content-length"]) > max ||
          ![
            "text/html",
            "text/plain",
            "application/json",
            "application/rdap+json",
          ].includes(type) ||
          (res.headers["content-encoding"] &&
            res.headers["content-encoding"] !== "identity")
        ) {
          res.destroy();
          fail(Error("Unsupported response"));
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > max) {
            res.destroy();
            fail(Error("Size limit"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("error", fail);
        res.on("end", () =>
          done({ body: Buffer.concat(chunks).toString(), type }),
        );
      },
    );
    req.on("error", fail);
    req.end();
  });
}
export async function readJob(url, signal, read = readPublic) {
  let current = url;
  for (let i = 0; i <= 3; i++) {
    const dest = target(current);
    const { redirect, body, type } = await read(dest, signal, 512000);
    if (redirect) {
      current = parseUrl(new URL(redirect, dest).href);
      continue;
    }
    let raw = body;
    if (type === "application/json") {
      const item = JSON.parse(body);
      raw = [
        item.title || item.text,
        item.descriptionPlain || item.content,
        item.additionalPlain,
        ...(Array.isArray(item.lists) ? item.lists.map((l) => l.content) : []),
      ]
        .filter(Boolean)
        .join("\n");
    }
    const text = convert(raw, {
      wordwrap: false,
      selectors: [
        { selector: "nav", format: "skip" },
        { selector: "footer", format: "skip" },
        { selector: "form", format: "skip" },
      ],
      limits: { maxInputLength: 512000, maxDepth: 32 },
    }).trim();
    if (
      text.length < 80 ||
      text.length > 22000 ||
      /captcha|sign in to (?:view|continue)|verify (?:you are|you're) human|access denied|login required|enable javascript|just a moment/i.test(
        text,
      ) ||
      !/responsibilit|requirement|internship|qualifications|job description|experience|skills|stipend/i.test(
        text,
      )
    )
      reject();
    return text;
  }
  reject();
}
export async function domainAge(host, signal, read = readPublic) {
  const domain = getDomain(host);
  const tld = domain?.split(".").pop();
  if (!["com", "net"].includes(tld) || !/^[a-z0-9-]+\.(com|net)$/.test(domain))
    return null;
  const { body } = await read(
    new URL("https://rdap.verisign.com/" + tld + "/v1/domain/" + domain),
    signal,
    128000,
  );
  const record = JSON.parse(body);
  if (record.ldhName?.toLowerCase() !== domain) return null;
  const date = Date.parse(
    record.events?.find((e) => e.eventAction === "registration")?.eventDate,
  );
  return Number.isFinite(date) && date <= Date.now()
    ? Date.now() - date < 30 * 86400000
    : null;
}
