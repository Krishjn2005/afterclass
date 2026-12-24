import { sameOrigin, payload, throttle } from "../../server-guard.js";
// One fixed-format entry per click in Vercel Runtime Logs. No profile or listing identifiers.
export async function POST(req) {
  if (process.env.ANALYTICS_ENABLED !== "true")
    return new Response(null, { status: 404 });
  if (!sameOrigin(req, "click")) return new Response(null, { status: 403 });
  if (!throttle(req, "click", 40)) return new Response(null, { status: 429 });
  try {
    const { kind } = await payload(req, 64);
    if (["catalogue", "scheme", "feed", "submission"].includes(kind)) {
      console.info(JSON.stringify({ event: "view_on", kind }));
      return new Response(null, { status: 204 });
    }
  } catch {}
  return new Response(null, { status: 400 });
}
