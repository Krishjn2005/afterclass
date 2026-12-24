import { parseUrl, readJob, domainAge } from "../../check-link.js";
import { assess } from "../../risk.js";
import { sameOrigin, throttle, payload } from "../../server-guard.js";
export const runtime = "nodejs";
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req) {
  if (!sameOrigin(req, "check")) return reply({}, 403);
  if (!throttle(req, "links", 8))
    return reply(
      { error: "Please wait a minute before checking another link." },
      429,
    );
  let url;
  try {
    url = parseUrl((await payload(req, 4096)).url);
  } catch {
    return reply(
      { error: "Use a public employer link or paste the job description." },
      400,
    );
  }
  const signal = AbortSignal.timeout(5500);
  const [text, recent] = await Promise.race([
    Promise.all([
      readJob(url, signal).catch(() => ""),
      domainAge(url.hostname, signal).catch(() => null),
    ]),
    new Promise((resolve) =>
      signal.addEventListener("abort", () => resolve(["", null]), {
        once: true,
      }),
    ),
  ]);
  return reply({
    ...assess(url.hostname + " " + text, { recent }),
    read: !!text,
    ageKnown: recent !== null,
  });
}
