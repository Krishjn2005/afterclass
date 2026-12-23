import { indiaDate, paths } from "../../data.js";
const sources = [
  [
    "Paytm",
    "https://api.lever.co/v0/postings/paytm?mode=json&commitment=Intern",
  ],
  ["Enterpret", "https://boards-api.greenhouse.io/v1/boards/enterpret/jobs"],
  [
    "Razorpay",
    "https://boards-api.greenhouse.io/v1/boards/razorpaysoftwareprivatelimited/jobs",
  ],
];
function track(title) {
  return /design|ui\/ux/i.test(title)
    ? "design"
    : /video/i.test(title)
      ? "video"
      : /content|writer/i.test(title)
        ? "writing"
        : /marketing|growth/i.test(title)
          ? "marketing"
          : /machine learning|data|analytics/i.test(title)
            ? "data"
            : /front.end|frontend|web dev/i.test(title)
              ? "web"
              : /software|developer|backend|engineering|devops|sde/i.test(title)
                ? "backend"
                : "business";
}
async function load([company, api]) {
  const res = await fetch(api, {
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw Error();
  const body = await res.json();
  if (!Array.isArray(body?.jobs ?? body))
    throw Error("Invalid employer response");
  const fetchedAt = indiaDate();
  const result = [];
  for (const item of body.jobs || body) {
    const title = item.title || item.text || "",
      via = company + " Careers",
      url = item.hostedUrl || item.absolute_url || "";
    if (
      !/\b(internship|intern|apprentice|trainee|part[ -]time)\b/i.test(
        title + " " + (item.categories?.commitment || ""),
      )
    )
      continue;
    const loc = item.location?.name || item.categories?.location || "";
    const town = loc.match(
      /Pune|Bangalore|Bengaluru|Delhi|Noida|Gurugram|Gurgaon|Mumbai|Kolkata|Chennai|Jaipur|Hyderabad|Nagpur|Indore|Ahmedabad|Kochi/i,
    )?.[0];
    if (!town && !/\bIndia\b/i.test(loc)) continue;
    if (
      !/^https:\/\/(jobs\.lever\.co|(?:job-)?boards\.greenhouse\.io|[a-z0-9.-]+\.(?:razorpay|enterpret)\.com)\//i.test(
        url,
      )
    )
      continue;
    const path = track(title);
    result.push({
      id: company + "-" + item.id,
      live: true,
      fetchedAt,
      company,
      title,
      url,
      via,
      city:
        item.workplaceType === "remote" || /remote/i.test(loc)
          ? "Remote"
          : town
              ?.replace(/Bangalore/i, "Bengaluru")
              .replace(/Gurgaon/i, "Gurugram") || "India",
      duration: "See listing",
      type: /part[ -]time/i.test(title) ? "Part-time" : "Internship",
      path,
      field: paths[path].field,
      skills: paths[path].topics.split(", ").slice(0, 2),
      unit: "Check pay",
      body:
        "From the employer’s board for " +
        loc +
        ". Skills are preparation suggestions inferred from the title. Open the employer listing for exact requirements.",
      needs: [
        "Check eligibility, work mode and start date.",
        "Prepare a relevant project and a one-page résumé.",
        "Confirm pay and weekly hours in writing.",
      ],
    });
  }
  return result.slice(0, 24);
}
export async function GET() {
  const replies = await Promise.allSettled(sources.map(load));
  const ok = replies.filter((r) => r.status === "fulfilled");
  return Response.json(
    {
      jobs: ok.flatMap((r) => r.value),
      boards: ok.length,
      sources: replies.map((r, i) => ({
        name: sources[i][0],
        ok: r.status === "fulfilled",
        count: r.value?.length || 0,
      })),
    },
    {
      headers: {
        "Cache-Control":
          ok.length === sources.length
            ? "public, s-maxage=1800, stale-while-revalidate=300"
            : "public, s-maxage=60",
      },
    },
  );
}
