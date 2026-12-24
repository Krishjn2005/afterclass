import { createHash } from "node:crypto";
// Per-instance burst protection. Counters contain no post text or URL.
const windows = new Map();
export function throttle(
  req,
  group,
  limit,
  interval = 60000,
  now = Date.now(),
) {
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  const key = createHash("sha256")
    .update(group + "|" + ip)
    .digest("hex");
  if (windows.size > 4096)
    for (const [k, v] of windows) if (v.until <= now) windows.delete(k);
  const old = windows.get(key);
  if (!old && windows.size > 4096) return false;
  const entry =
    old && old.until > now ? old : { until: now + interval, count: 0 };
  windows.set(key, entry);
  return ++entry.count <= limit;
}
export function sameOrigin(req, scope) {
  return (
    req.headers.get("origin") === new URL(req.url).origin &&
    req.headers.get("x-afterclass") === scope &&
    req.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
export async function payload(req, max) {
  const reader = req.body?.getReader();
  if (!reader || Number(req.headers.get("content-length")) > max)
    throw Error("Invalid size");
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw Error("Invalid size");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
