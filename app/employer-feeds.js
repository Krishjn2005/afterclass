import { groupFor, timeoutFor } from "./feed-groups.js";
import { cities, indiaDate, paths } from "./data.js";

// Only public boards selected by Afterclass. Never accept a feed URL from a request.
export const boards = [
  ["Paytm", "lever", "paytm", "commitment=Intern"],
  ["Enterpret", "greenhouse", "enterpret", "enterpret.com"],
  ["Razorpay", "greenhouse", "razorpaysoftwareprivatelimited", "razorpay.com"],
  ["Paytm Payments Services", "lever", "paytmpayments", "commitment=Intern"],
  ["Fam", "lever", "fampay"],
  ["Drivetrain", "lever", "drivetrain"],
  ["Mactores", "lever", "mactores"],
  ["Instawork", "greenhouse", "instawork"],
  ["Rubrik", "greenhouse", "rubrik", "rubrik.com"],
  ["CloudSEK", "greenhouse", "cloudsek"],
  ["Karya", "greenhouse", "karya"],
  ["Scopely", "greenhouse", "scopely"],
  [
    "Tower Research Capital",
    "greenhouse",
    "towerresearchcapital",
    "tower-research.com",
  ],
  ["SPAN", "ashby", "span"],
  ["CynLr", "ashby", "cynlr"],
  ["Sarvam", "ashby", "sarvam"],
];

function api([, provider, board, query]) {
  switch (provider) {
    case "greenhouse":
      return "https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs";
    case "ashby":
      return "https://api.ashbyhq.com/posting-api/job-board/" + board;
    case "lever":
      return (
        "https://api.lever.co/v0/postings/" +
        board +
        "?mode=json" +
        (query ? "&" + query : "")
      );
  }
}

function destination([, provider, board, domain], item) {
  const raw = item.hostedUrl || item.absolute_url || item.jobUrl;
  if (!raw || typeof raw !== "string" || !URL.canParse(raw)) return;
  const { protocol, hostname, username, password, port, pathname } = new URL(
    raw,
  );
  if (protocol !== "https:" || username || password || port) return;
  if (
    provider === "greenhouse" &&
    domain &&
    (hostname === domain || hostname.endsWith("." + domain))
  )
    return raw;
  const hosts = {
    lever: ["jobs.lever.co"],
    ashby: ["jobs.ashbyhq.com"],
    greenhouse: ["boards.greenhouse.io", "job-boards.greenhouse.io"],
  };
  if (
    hosts[provider].includes(hostname) &&
    pathname.toLowerCase().startsWith("/" + board.toLowerCase() + "/")
  )
    return raw;
}
const towns = [
  ...cities.filter((c) => !["Remote", "All India"].includes(c)),
  "Chandigarh",
  "Coimbatore",
  "Vadodara",
  "Surat",
  "Thane",
  "Jaipur",
  "Lucknow",
  "Patna",
  "Bhubaneswar",
  "Mysuru",
  "Navi Mumbai",
];
const indianCity = new RegExp(
  "\\b(" +
    [...new Set(towns)].sort((a, b) => b.length - a.length).join("|") +
    ")\\b",
  "gi",
);
function place(loc, remote) {
  const normalized = loc
    .replace(/\bBangalore\b/gi, "Bengaluru")
    .replace(/\bGurgaon\b/gi, "Gurugram");
  const matches = normalized.match(indianCity) || [];
  if (!matches.length && !/\bIndia\b/i.test(loc)) return;
  if (/\b(?:except|excluding|outside|not (?:available )?in) India\b/i.test(loc))
    return;
  if (
    remote ||
    (/\bremote\b/i.test(loc) && !/\b(non[ -]remote|not remote)\b/i.test(loc))
  )
    return "Remote";
  const names = matches.map((match) =>
    towns.find((c) => c.toLowerCase() === match.toLowerCase()),
  );
  return [...new Set(names)].join(", ") || loc.split(",")[0].trim() || "India";
}
export function category(text) {
  if (
    /\b(?:senior|manager|lead|principal|director|head of|vice president)\b/i.test(
      text,
    )
  )
    return;
  if (/\b(?:freshers?|new grad(?:uate)?s?)\b/i.test(text)) return "Fresher";
  if (/\b(?:apprentice[s]?|apprenticeship)\b/i.test(text)) return "Apprentice";
  if (/\btrainees?\b/i.test(text)) return "Trainee";
  if (/\b(?:internships?|interns?)\b/i.test(text)) return "Internship";
}
function track(title) {
  if (/design|ui\/ux|art\b/i.test(title)) return "design";
  if (/video|reels/i.test(title)) return "video";
  if (/content|writ|translat|transcri|linguis|text validation/i.test(title))
    return "writing";
  if (/marketing|growth|seo|social media/i.test(title)) return "marketing";
  if (/machine learning|data|analytics|ai trainer/i.test(title)) return "data";
  if (/front.end|frontend|web dev/i.test(title)) return "web";
  if (/software|developer|backend|engineering|devops|sde/i.test(title))
    return "backend";
  return "business";
}

// A listing's creation date can differ from its publication date. Neither
// is the date of a later edit, the fetch time, or a catalogue review.
export function sourceDates(item, provider, fetchedAt) {
  const value = {
    greenhouse: item.first_published,
    ashby: item.publishedAt,
    lever: item.createdAt,
  }[provider];
  if (
    provider === "lever"
      ? !Number.isSafeInteger(value) || value < 1e12
      : typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(value)
  )
    return {};
  const date = new Date(value);
  if (!Number.isFinite(+date) || +date > Date.parse(fetchedAt)) return {};
  return {
    [provider === "lever" ? "createdAt" : "postedAt"]: date.toISOString(),
  };
}

// Preserve explicit amounts and intervals. Never estimate monthly pay from other units.
export function feedPay(range) {
  if (!range || (!Number.isFinite(range.min) && !Number.isFinite(range.max)))
    return { unit: "Not stated" };
  const { min, max, interval, currency } = range;
  const unit =
    interval === "per-month-salary"
      ? "month"
      : interval === "per-hour-wage"
        ? "hour"
        : null;
  if (
    !unit ||
    currency !== "INR" ||
    !Number.isSafeInteger(min) ||
    min < 1 ||
    !Number.isSafeInteger(max) ||
    max < min
  )
    return { unit: "See source for pay" };
  return { pay: min, unit, ...(max > min ? { high: max } : {}) };
}

export function toListing(source, item, fetchedAt) {
  const [company, provider] = source;
  if (
    !item ||
    !["string", "number"].includes(typeof item.id) ||
    !item.id ||
    item.isListed === false
  )
    return;
  const title = item.title || item.text || item.name;
  if (typeof title !== "string" || !title.trim()) return;
  if (
    item.closed ||
    item.isClosed ||
    item.active === false ||
    /^(closed|archived|inactive|unpublished)$/i.test(item.status)
  )
    return;
  const jobKind = item.categories?.commitment || item.employmentType || "";
  const type = category(title + " " + jobKind);
  if (!type) return;
  if (typeof item.workplaceType !== "string" && item.workplaceType != null)
    return;
  const loc =
    typeof item.location === "string"
      ? item.location
      : item.location?.name ||
        item.location?.fullLocation ||
        item.categories?.location;
  if (!loc || typeof loc !== "string") return;
  const city = place(
    loc,
    item.workplaceType?.toLowerCase() === "remote" ||
      item.isRemote === true ||
      item.location?.remote === true,
  );
  if (!city) return;
  const url = destination(source, item);
  if (!url) return;
  const path = track(title);
  const deadline = item.application_deadline;
  const deadlineDay =
    typeof deadline === "string" && Number.isFinite(Date.parse(deadline))
      ? /^\d{4}-\d{2}-\d{2}$/.test(deadline)
        ? deadline
        : indiaDate(new Date(deadline))
      : "";
  if (deadlineDay && deadlineDay < indiaDate(new Date(fetchedAt))) return;
  return {
    id: company + "-" + item.id,
    live: true,
    fetchedAt,
    ...sourceDates(item, provider, fetchedAt),
    ...(deadlineDay ? { deadlineDay } : {}),
    company,
    title: title.trim(),
    url,
    via: company + " Careers",
    city,
    duration: "See listing",
    type,
    path,
    field: paths[path].field,
    skills: paths[path].topics.split(", ").slice(0, 2),
    ...feedPay(item.salaryRange),
    body:
      "From the employer’s board for " +
      loc +
      ". Skills are preparation suggestions inferred from the title. Open the employer listing for exact requirements.",
    needs: [
      "Check eligibility, work mode and start date.",
      "Prepare a relevant project and a one-page résumé.",
      "Confirm pay and weekly hours in writing.",
    ],
  };
}

async function readBoard(source, signal) {
  const res = await fetch(api(source), {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw Error("Board unavailable");
  const body = await res.json();
  const rows = source[1] === "lever" ? body : body?.jobs;
  if (!Array.isArray(rows)) throw Error("Invalid employer response");
  const fetchedAt = new Date().toISOString();
  const jobs = rows
    .map((item) => toListing(source, item, fetchedAt))
    .filter(Boolean);
  return { jobs, fetchedAt };
}
// Keep the time limit local to each board, including reading its response body.
export async function load(source) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      readBoard(source, controller.signal),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => {
            controller.abort();
            reject(new Error("Board timed out"));
          },
          timeoutFor(groupFor(source)),
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
