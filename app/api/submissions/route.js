import { submissionsEnabled } from "../../admin-auth.js";
import { pendingEntry, enqueue, published } from "../../submissions.js";
import { sameOrigin, payload, throttle } from "../../server-guard.js";
const send = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  if (!submissionsEnabled()) return send({ jobs: [] });
  try {
    return send({ jobs: await published() });
  } catch {
    return send({}, 503);
  }
}
export async function POST(req) {
  if (!submissionsEnabled()) return send({}, 404);
  if (!sameOrigin(req, "submit")) return send({}, 403);
  if (!throttle(req, "submit", 3, 3600000)) return send({}, 429);
  let entry;
  try {
    entry = pendingEntry(await payload(req, 16000));
  } catch {
    return send({}, 400);
  }
  try {
    await enqueue(entry);
    return send({ status: "pending" }, 201);
  } catch {
    return send({}, 503);
  }
}
