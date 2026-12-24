import { checked, current, indiaDate, local, paths, score } from "./data.js";
// The catalogue and submission schema store the lower end in pay and the optional upper end in high.
export const monthlyRate = (r) =>
  r.unit === "month" && Number.isFinite(r.pay) && r.pay > 0 ? r.pay : 0;

export const filters = {
  kind: "All",
  area: "All locations",
  field: "All fields",
  source: "All sources",
  paid: false,
  min: 0,
};

export const allCategories = (active) => ({ ...active, kind: "All" });

export function categoryHint({ matches, allCount }) {
  if (matches.length || !allCount) return "";
  return (
    "Show " +
    allCount +
    (allCount === 1 ? " match" : " matches") +
    " in all categories"
  );
}

export function searchListings(candidates, city, f, q) {
  const words = q
    .toLowerCase()
    .replace(/internships?/g, "intern")
    .replace(/\bmern\b/g, "web")
    .split(/\s+/);

  // Apply every constraint except the category before counting the alternatives.
  const allMatches = candidates.filter((r) => {
    if (
      (f.area === "Remote only" && r.city !== "Remote") ||
      (f.area === "In my city" && !local(r, city))
    )
      return false;
    if (
      (f.field !== "All fields" && f.field !== r.field) ||
      (f.source !== "All sources" && f.source !== r.via) ||
      (f.paid && !r.pay) ||
      monthlyRate(r) < f.min
    )
      return false;
    const text = [
      r.field === "Technology" ? "DSA System design engineering" : "",
      r.title,
      r.company,
      r.city,
      r.field,
      r.type,
      r.via,
      r.body,
      ...r.skills,
      ...r.needs,
      paths[r.path].topics,
      paths[r.path].title,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const matches =
    f.kind === "All"
      ? allMatches
      : allMatches.filter(
          (r) =>
            r.type === f.kind ||
            (f.kind === "Internship" &&
              (["cube", "lim"].includes(r.id) ||
                ["Trainee", "Apprentice", "Fresher"].includes(r.type))),
        );
  return { matches, allCount: allMatches.length };
}

export function listingSkills(candidates) {
  const skills = candidates
    .filter(
      (r) => !r.live && !r.custom && !r.submitted && r.type !== "Government",
    )
    .flatMap((r) => r.skills);
  return [...new Set(skills)].sort((a, b) => a.localeCompare(b, "en-IN"));
}

const payGroup = (r) =>
  monthlyRate(r)
    ? 0
    : r.unit === "hour" && r.pay > 0
      ? 1
      : r.unit === "project" && r.pay > 0
        ? 2
        : 3;
const payLabels = [
  "Monthly pay",
  "Hourly pay",
  "Project budgets",
  "Pay varies or isn’t listed",
];
// Unstop dates in the catalogue are exclusive IST dates. Other expiry dates
// manage our editorial queue. They are not application deadlines.
export const lastDay = (r) =>
  r.deadlineDay ||
  (!r.live && !r.custom && r.via === "Unstop" && r.until
    ? new Date(Date.parse(r.until + "T00:00:00Z") - 86400000)
        .toISOString()
        .slice(0, 10)
    : "");
export const shortDate = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export function deadlineLabel(r, date) {
  const day = lastDay(r);
  if (!day) return "";
  return day < date
    ? "Closed · " + shortDate(day)
    : "Apply by " + shortDate(day) + ", 11:59 pm IST";
}
const fetchTimeIST = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
export function reviewLabel(r) {
  if (r.custom) return "Added by you";
  if (r.submitted) return "Approved for publication";
  if (r.live) {
    const stamp = r.fetchedAt;
    if (!stamp || !Number.isFinite(Date.parse(stamp)))
      return "Saved feed snapshot";
    // Old saved roles only recorded a date. Don't infer a time for them.
    if (/^\d{4}-\d{2}-\d{2}$/.test(stamp))
      return "Last fetched " + shortDate(stamp);
    const time = new Date(stamp);
    return (
      "Last fetched " +
      shortDate(indiaDate(time)) +
      ", " +
      fetchTimeIST.format(time).toLowerCase() +
      " IST"
    );
  }
  return (
    "Reviewed " +
    (r.reviewedDate ? shortDate(r.reviewedDate) : r.reviewedOn || checked)
  );
}
const sourceDate = (r) => r.postedAt || r.createdAt || "";
export function sourceLabel(r) {
  const instant = Date.parse(sourceDate(r));
  if (!Number.isFinite(instant)) return "";
  return (
    (r.postedAt ? "Posted " : "Created ") +
    shortDate(indiaDate(new Date(instant)))
  );
}
export function sortListings(rows, order, profile) {
  const list = rows.slice();
  if (order === "Newest first")
    return list.sort((a, b) => sourceDate(b).localeCompare(sourceDate(a)));
  if (order === "Monthly pay")
    return list.sort(
      (a, b) => payGroup(a) - payGroup(b) || monthlyRate(b) - monthlyRate(a),
    );
  if (order === "Closing soon")
    return list.sort((a, b) =>
      (lastDay(a) || "9999").localeCompare(lastDay(b) || "9999"),
    );
  return list.sort((a, b) => score(b, profile) - score(a, profile));
}
export function sections(list, order) {
  if (order === "Newest first") {
    const dated = list.filter(sourceDate);
    const other = list.filter((r) => !sourceDate(r));
    return [
      { label: "", items: dated },
      { label: dated.length ? "Posting date not provided" : "", items: other },
    ].filter((g) => g.items.length);
  }
  if (order === "Monthly pay")
    return payLabels
      .map((label, i) => ({
        label,
        items: list.filter((r) => payGroup(r) === i),
      }))
      .filter((x) => x.items.length);
  if (order === "Closing soon")
    return [
      { label: "Known deadlines", items: list.filter(lastDay) },
      { label: "Deadline not listed", items: list.filter((r) => !lastDay(r)) },
    ].filter((x) => x.items.length);
  return [{ label: "", items: list }];
}
export const fallback = () => ({ boards: 0, jobs: [], sources: [] });
export async function requestFeeds(signal, wait = 15500, group = "") {
  let timer;
  const guard = new AbortController();
  const cancel = () => guard.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    const answer = await Promise.race([
      (async () => {
        const res = await fetch(
          group ? "/api/openings?group=" + group : "/api/openings",
          { signal: guard.signal },
        );
        if (!res.ok) throw Error("Feed unavailable");
        return res.json();
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          cancel();
          reject(Error("Timed out"));
        }, wait);
      }),
    ]);
    if (
      !Number.isInteger(answer?.boards) ||
      answer.boards < 0 ||
      !Array.isArray(answer.jobs) ||
      answer.jobs.some((row) => !row?.id || !URL.canParse(row.url))
    )
      return fallback();
    return answer;
  } catch {
    return fallback();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
export function feedStatus(feeds) {
  if (feeds.boards == null || feeds.boards === -1) return "";
  const missed = feeds.sources?.filter((s) => !s.ok).map((s) => s.name) || [];
  if (feeds.boards && !missed.length) return "";
  if (!feeds.boards && !feeds.jobs?.length)
    return "Employer openings are unavailable. Showing curated listings only.";
  const who =
    missed.length && missed.length <= 3
      ? missed.join(" and ")
      : "some employers";
  return (
    "Couldn’t refresh openings from " + who + ". Check the last fetched times."
  );
}

// An unavailable project stays out even if the next request fails. On outages
// only today's hand-reviewed projects can remain, with an explicit warning.
export function canList(r, date, checks) {
  if (!current(r, date) || (r.deadlineDay && date > r.deadlineDay))
    return false;
  if (!r.projectId) return true;
  const state = checks[r.id] ?? "unknown";
  return state === "open" || (state === "unknown" && r.reviewedDate === date);
}
// All public views use the same list. Saved applications keep their history.
export function activeListings(catalogue, jobs, date, checks) {
  const active = catalogue.filter((r) => canList(r, date, checks));
  const reserved = new Set(active.map((r) => r.url));
  // A feed copy without a deadline must not bring back a closed listing.
  // An editorial review cutoff alone does not mean the employer closed it.
  for (const r of catalogue) {
    if (lastDay(r) && !current(r, date)) reserved.add(r.url);
  }
  return [
    ...active,
    ...jobs.filter((r) => !reserved.has(r.url) && canList(r, date, checks)),
  ];
}
export function nextChecks(previous, results) {
  return Object.fromEntries(
    Object.entries(results).map(([id, status]) => [
      id,
      status === "unknown" && previous[id] === "unavailable"
        ? "unavailable"
        : status,
    ]),
  );
}
export function nextMidnightIST(now = new Date()) {
  return (
    Date.parse(indiaDate(now) + "T00:00:00+05:30") + 86400000 - now.getTime()
  );
}

export function watchIndiaDate(onDate, page = window) {
  let timer;
  function sync() {
    clearTimeout(timer);
    const now = new Date();
    onDate(indiaDate(now));
    timer = setTimeout(sync, nextMidnightIST(now));
  }
  function onVisibility() {
    if (!page.document.hidden) sync();
  }
  sync();
  // Mobile browsers can suspend timers or restore the previous day's page.
  page.addEventListener("pageshow", sync);
  page.document.addEventListener("visibilitychange", onVisibility);
  return () => {
    clearTimeout(timer);
    page.removeEventListener("pageshow", sync);
    page.document.removeEventListener("visibilitychange", onVisibility);
  };
}
