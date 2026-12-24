import { cookies } from "next/headers.js";
import { isOwner } from "../../admin-auth.js";
import { sameOrigin, payload } from "../../server-guard.js";
import { moderate } from "../../submissions.js";
export async function POST(req) {
  if (
    !sameOrigin(req, "review") ||
    !(await isOwner(
      (await cookies()).get("__Host-aclogin")?.value,
      new URL(req.url).origin,
    ))
  )
    return new Response(null, { status: 403 });
  try {
    const { key, action } = await payload(req, 512);
    await moderate(key, action);
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 409 });
  }
}
