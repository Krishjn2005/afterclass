import { createHash } from "node:crypto";
import { put, get, list } from "@vercel/blob";
import { paths, indiaDate } from "./data.js";
import { cleanLink } from "./student-tools.js";
import { assess } from "./risk.js";
import { parseUrl, domainAge } from "./check-link.js";

function bad() {
  throw Error("Invalid role");
}
export function pendingEntry(input) {
  function field(name, max, min = 1) {
    const value = input?.[name];
    if (
      typeof value !== "string" ||
      value.trim().length < min ||
      value.length > max
    )
      bad();
    return value.trim();
  }
  if (input.trap || input.consent !== "yes") bad();
  const title = field("title", 100),
    company = field("company", 90),
    city = field("city", 60),
    type = field("type", 20),
    path = field("path", 30),
    body = field("body", 3000, 60),
    deadlineDay = field("deadline", 10),
    unit = field("unit", 10);
  if (
    !Object.hasOwn(paths, path) ||
    !["Internship", "Freelance", "Part-time"].includes(type) ||
    !["month", "hour", "project"].includes(unit)
  )
    bad();
  if (
    !/^\d{4}-\d\d-\d\d$/.test(deadlineDay) ||
    !Number.isFinite(Date.parse(deadlineDay)) ||
    new Date(deadlineDay).toISOString().slice(0, 10) !== deadlineDay ||
    deadlineDay < indiaDate()
  )
    bad();
  const url = cleanLink(field("url", 800));
  const checked = parseUrl(url);
  if (!url || checked.hash) bad();
  const pay = field("pay", 9, 0);
  if (pay && !/^[1-9]\d{0,8}$/.test(pay)) bad();
  const skills = [
    ...new Set(
      field("skills", 200)
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  if (!skills.length || skills.length > 10 || skills.some((s) => s.length > 36))
    bad();
  const key = createHash("sha256").update(url).digest("hex");
  const role = {
    id: "submitted-" + key,
    submitted: true,
    title,
    company,
    city,
    type,
    path,
    field: paths[path].field,
    body,
    deadlineDay,
    url,
    skills,
    pay: Number(pay),
    unit: pay ? unit : "Not stated",
    via: "Employer submission",
    duration: "See listing",
    needs: [],
  };
  return {
    key,
    role,
    status: "pending",
    submittedAt: new Date().toISOString(),
  };
}

const prefix = () =>
  "afterclass-submissions/v1/" +
  (process.env.VERCEL_ENV === "production" ? "production" : "preview") +
  "/";
const file = (group, id) => prefix() + group + "/" + id + ".json";
const settings = {
  access: "private",
  addRandomSuffix: false,
  allowOverwrite: false,
  contentType: "application/json",
};
const read = async (path) => {
  const blob = await get(path, { access: "private", useCache: false });
  if (!blob) return null;
  return new Response(blob.stream).json();
};
async function entries(group) {
  const rows = [];
  let cursor;
  do {
    const batch = await list({
      prefix: prefix() + group + "/",
      cursor,
      limit: 20,
    });
    rows.push(...(await Promise.all(batch.blobs.map((b) => read(b.pathname)))));
    cursor = batch.hasMore ? batch.cursor : undefined;
  } while (cursor);
  return rows.filter(Boolean);
}
export async function enqueue(entry) {
  const { role } = entry;
  const timeout = AbortSignal.timeout(2000);
  const recent = await Promise.race([
    domainAge(new URL(role.url).hostname, timeout).catch(() => null),
    new Promise((resolve) =>
      timeout.addEventListener("abort", () => resolve(null), { once: true }),
    ),
  ]);
  const risk = assess(
    [
      role.title,
      role.company,
      role.city,
      ...role.skills,
      role.body,
      role.url,
      role.pay ? "₹" + role.pay + "/" + role.unit : "",
    ].join(" "),
    { recent },
  );
  // Duplicate submissions cannot overwrite pending, rejected or approved records.
  await put(
    file("pending", entry.key),
    JSON.stringify({ ...entry, risk }),
    settings,
  );
}
export async function pending() {
  const [queue, decisions] = await Promise.all([
    entries("pending"),
    entries("decisions"),
  ]);
  const done = new Set(decisions.map((r) => r.key));
  return queue.filter((e) => e.status === "pending" && !done.has(e.key));
}
export function decision(entry, action) {
  if (!["approve", "reject"].includes(action) || entry?.status !== "pending")
    bad();
  if (action === "reject") return { key: entry.key, status: "rejected" };
  if (entry.role.deadlineDay < indiaDate()) bad();
  return {
    key: entry.key,
    status: "approved",
    role: { ...entry.role, postedAt: new Date().toISOString() },
  };
}
export async function moderate(key, action) {
  if (typeof key !== "string" || !/^[0-9a-f]{64}$/.test(key)) bad();
  const entry = await read(file("pending", key));
  if (!entry || entry.key !== key) bad();
  const result = decision(entry, action);
  await put(file("decisions", key), JSON.stringify(result), settings);
}
export function publishedRoles(rows) {
  const today = indiaDate();
  return rows
    .filter((d) => d.status === "approved" && d.role?.deadlineDay >= today)
    .map((d) => d.role);
}
export async function published() {
  return publishedRoles(await entries("decisions"));
}
