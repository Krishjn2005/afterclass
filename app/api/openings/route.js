import { openings } from "../../feed-cache.js";
export const dynamic = "force-dynamic";
export async function GET(request) {
  const group = request?.url
    ? new URL(request.url).searchParams.get("group")
    : null;
  if (group !== null && !["lever", "general"].includes(group))
    return new Response(null, { status: 400 });
  const data = await openings(group);
  const ttl = Math.max(0, Math.floor((data.nextRefreshAt - Date.now()) / 1000));
  return Response.json(data, {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=" + ttl },
  });
}
