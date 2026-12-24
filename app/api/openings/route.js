import { openings } from "../../feed-cache.js";
export const dynamic = "force-dynamic";
export async function GET() {
  const data = await openings();
  const ttl = Math.max(0, Math.floor((data.nextRefreshAt - Date.now()) / 1000));
  return Response.json(data, {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=" + ttl },
  });
}
