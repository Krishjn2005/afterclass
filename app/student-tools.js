import { cities, paths, indiaDate, net } from "./data.js";

const vocabulary = {
  web: "React|Next.js|JavaScript|TypeScript|CSS|HTML|Tailwind|Vue|Angular",
  backend: "APIs|Node.js|Express|MongoDB|Git|Java|C#|Docker|AWS|Django|Testing",
  dsa: "DSA|C++",
  system: "System design|Redis",
  python: "Python|Machine learning|Debugging",
  data: "SQL|Data analysis|Spreadsheets|Power BI|Tableau|Pandas|Charts|Excel",
  video:
    "Video editing|Reels|Premiere Pro|DaVinci Resolve|CapCut|After Effects",
  design: "Figma|UI/UX|Typography|Canva|Photoshop|Illustrator|Graphic design",
  marketing: "Social media|Marketing|Instagram|Analytics|Google Ads",
  writing: "Writing|SEO|Copywriting|Proofreading|Content writing",
  teach: "Teaching|Tutoring|Mathematics|CBSE|Physics|English",
  business: "Sales|Research|Customer support|Communication|Operations",
  cad: "CAD|AutoCAD|SolidWorks|FreeCAD|Engineering",
};
const aliases = {
  React: "react(?:\\.?js)?",
  "Next.js": "next\\.?js",
  "Node.js": "node\\.?js",
  JavaScript: "javascript|js",
  APIs: "(?:rest(?:ful)?\\s*)?apis?",
  Git: "git(?:hub)?",
  "C++": "c\\+\\+",
  "UI/UX": "ui\\s*\\/\\s*ux|ux\\s*\\/\\s*ui|ux design|ui design",
  Mathematics: "maths?|mathematics",
  "Video editing": "video edit(?:or|ing)",
  "Data analysis": "data analy(?:st|sis|tics)",
  DSA: "dsa|data structures(?: and algorithms)?",
  Tutoring: "tutor(?:ing)?",
  "Social media": "social[- ]media",
};
const dictionary = Object.entries(vocabulary).flatMap(([path, words]) =>
  words.split("|").map((skill) => ({
    skill,
    path,
    regex: new RegExp(
      "(?:^|[^a-z0-9.])(?:" + (aliases[skill] || skill) + ")(?![a-z0-9])",
      "i",
    ),
  })),
);
export function pathFor(skills) {
  const count = new Map();
  for (const word of skills) {
    const path = dictionary.find((entry) => entry.skill === word)?.path;
    if (path) count.set(path, (count.get(path) || 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

export function cleanLink(input) {
  const raw = input.trim();
  if (
    !raw ||
    !/^https:\/\//i.test(raw) ||
    /[\s\\]/.test(raw) ||
    raw.length > 1200
  )
    return "";
  try {
    const url = new URL(raw);
    if (
      url.username ||
      url.password ||
      !url.hostname.includes(".") ||
      !/[a-z]$/i.test(url.hostname)
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}
const rupees = (val) =>
  Math.round(
    parseFloat(val.replace(/[,\s]/g, "")) * (/k$/i.test(val) ? 1000 : 1),
  );
const rate =
  /(?:₹|INR\b|Rs\.?)\s*(\d[\d,]*(?:\.\d+)?\s*k?)(?:\s*(?:[–—-]|to)\s*(?:₹|INR|Rs\.?)?\s*(\d[\d,]*(?:\.\d+)?\s*k?))?\s*(?:\/\s*|per\s+|a\s+)?(month(?:ly)?|mo|pm|hour(?:ly)?|hr|project|gig)\b/i;
const time =
  /\b(\d{1,3})(?:\s*(?:to|[–—-])\s*(\d{1,3}))?\s*(?:hours?|hrs?|h)\s*(?:\/\s*|per\s+|a\s+)?(week(?:ly)?|wk|day|daily|project|gig|total)\b/i;

export function parsePost(input) {
  const text = input.trim().slice(0, 12000);
  const prose = text.replace(/https?:\/\/\S+/gi, " ");
  const skills = dictionary
    .filter((entry) => entry.regex.test(prose))
    .map((entry) => entry.skill)
    .slice(0, 16);
  const mode = /\b(?:hybrid)\b/i.test(prose)
    ? "Hybrid"
    : /\b(?:on[ -]?site|in[ -]?office|work from office|no remote)\b/i.test(
          prose,
        )
      ? "On-site"
      : /\b(?:remote|work from home|wfh)\b/i.test(prose)
        ? "Remote"
        : "";
  const city =
    cities
      .slice(0, -2)
      .find((c) => new RegExp("\\b" + c + "\\b", "i").test(prose)) ||
    (/\bbangalore\b/i.test(prose) ? "Bengaluru" : "");
  const payInfo = prose.match(rate);
  const unit = payInfo
    ? /^m|^pm/i.test(payInfo[3])
      ? "month"
      : /^h/i.test(payInfo[3])
        ? "hour"
        : "project"
    : "month";
  const pay = payInfo
    ? rupees(
        payInfo[1] +
          (payInfo[2] &&
          /k$/i.test(payInfo[2]) &&
          !/k$/i.test(payInfo[1]) &&
          Number(payInfo[1]) < 1000
            ? "k"
            : ""),
      )
    : "";
  const high = payInfo?.[2] ? rupees(payInfo[2]) : "";
  const t = prose.match(time);
  const period = !t
    ? unit === "project"
      ? "project"
      : "week"
    : /^w/i.test(t[3])
      ? "week"
      : /^d/i.test(t[3])
        ? "day"
        : "project";
  const type = /\b(freelanc\w*|fixed[ -]price|contractor)\b/i.test(prose)
    ? "Freelance"
    : /\bpart[ -]?time\b/i.test(prose)
      ? "Part-time"
      : /\bintern(ship)?\b/i.test(prose)
        ? "Internship"
        : "Other";
  const lines = prose
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const first = lines[0] || "";
  const namedCompany = lines
    .find((l) => /^(?:company|organisation|organization|employer)\s*:/i.test(l))
    ?.split(":")
    .slice(1)
    .join(":")
    .trim();
  const header = (
    lines.find((l) => /^(?:role|title|position|job title)\s*:/i.test(l)) ||
    first
  )
    .replace(/^(?:role|title|position|job title)\s*:\s*/i, "")
    .split(/\s+at\s+|\s+[|–—]\s+|\s+@\s+/i);
  const fees =
    /\b(?:registration fee|application fee|training fee|security deposit|pay to apply|upfront (?:payment|fee)|refundable deposit|joining fee|interview fee)s?\b/i.test(
      prose.replace(
        /\b(?:no|zero|without)\s+(?:any\s+)?(?:registration fee|application fee|training fee|security deposit|upfront fee|joining fee|interview fee)s?\b/gi,
        "",
      ),
    );
  const codes = /\b(?:otp|one[ -]time password|upi pin|banking pin)\b/i.test(
    prose,
  );
  const title =
    header[0].length <= 85 && !/^[^:]+:\s|@|₹|\d{6}/.test(header[0])
      ? header[0]
      : "";
  const employer = namedCompany || header[1] || "";
  return {
    title,
    company:
      employer.length <= 70 &&
      !/@|₹|\d{6}/.test(employer) &&
      employer !== mode &&
      employer !== city
        ? employer
        : "",
    type,
    skills,
    city: [city, mode].filter(Boolean).join(" · "),
    pay: pay > 0 && pay <= 10000000 ? pay : "",
    high: high > pay && high <= 10000000 ? high : "",
    unit,
    period,
    hours: t ? Number(t[1]) : "",
    upper: t?.[2] ? Number(t[2]) : "",
    fees,
    codes,
    url: "",
  };
}

export function timeAdvice(job, profile) {
  const low = Number(job.hours),
    high = Number(job.upper) || low;
  if (
    job.period === "project" ||
    (!low && (job.type === "Freelance" || job.unit === "project"))
  ) {
    return low
      ? "Check the due date and how many revisions are included. Count editing and client calls in your total time."
      : "Ask about the delivery date, number of revisions and total project hours before quoting a price.";
  }
  if (!low)
    return "Weekly hours are unclear. Ask about shifts and exam-week flexibility.";
  if (job.period === "day")
    return "Ask how many days per week you’ll work and when each shift starts.";
  const max = { "Under 10": 9, "10–20": 20, "20–30": 30 }[profile?.hours];
  if (!max)
    return "Compare these hours with your timetable, including travel and exam weeks.";
  if (low > max)
    return (
      "Over your limit. This starts at " +
      low +
      " hrs/week. Your profile says " +
      profile.hours.toLowerCase() +
      " hrs/week."
    );
  if (high > max)
    return (
      "The upper end exceeds your availability. Ask if you can cap work at " +
      max +
      " hrs/week."
    );
  return "Within the hours you selected. Confirm the shift timings before committing.";
}
export const hoursText = (job) =>
  job.hours
    ? job.hours +
      (Number(job.upper) > Number(job.hours) ? "–" + job.upper : "") +
      " hrs/" +
      job.period
    : "Hours unclear";
export function jobFromPost(form, id) {
  const path = pathFor(form.skills);
  const pay = Number(form.pay) || 0;
  const hours = Number(form.hours) || 0;
  const item = {
    id,
    custom: true,
    title: form.title.trim(),
    company: form.company.trim() || "Company unspecified",
    city: form.city.trim() || "Location unclear",
    type: form.type,
    via: "Your post",
    skills: form.skills,
    url: cleanLink(form.url),
    pay,
    high: pay && Number(form.high) > pay ? Number(form.high) : null,
    unit: pay ? form.unit : "Check pay",
    path,
    field: paths[path]?.field || "",
    hours,
    upper: hours && Number(form.upper) > hours ? Number(form.upper) : null,
    period: form.period,
    fees: form.fees,
    codes: form.codes,
  };
  return {
    ...item,
    duration: hoursText(item),
    body: "Saved from your post. These details come from your review.",
    needs: [
      !pay
        ? "Ask for a written rate and payment schedule."
        : "Confirm take-home pay and when you’ll be paid.",
      form.type === "Freelance"
        ? "Agree on the deliverables and revision limit before starting."
        : "Confirm working days and time off during exams.",
      "Check who posted the role and where to submit your application.",
    ],
  };
}

export function scheduleNote(r, profile) {
  if (r.custom) return timeAdvice(r, profile);
  if (!profile || profile.hours === "Flexible") return "";
  if (r.id === "auto")
    return timeAdvice({ hours: 20, upper: 30, period: "week" }, profile);
  if (r.id === "enc")
    return "This is full-time in Kharadi. Confirm that classes and the commute fit before applying.";
  if (r.id === "vision")
    return "Classes start from 4 pm. Include travel to Baner when checking your timetable.";
  if (r.id === "lim")
    return "This role asks for 3–4 hours a day. Confirm how many days you’ll work each week.";
  return "";
}

export const defaultHours = (r) =>
  r.hours && r.period === (r.unit === "project" ? "project" : "week")
    ? Number(r.hours)
    : r.id === "auto"
      ? 20
      : 5;
export function earnings(r, h, extra, fees, cost) {
  const total = net(r, h, fees, cost);
  const occupied = (h + extra) * (r.unit === "project" ? 1 : 52 / 12);
  return { total, hourly: h > 0 && occupied ? total / occupied : null };
}
export function buildMessage(role, profile, kind, skills, proof, portfolio) {
  const name = profile?.name?.trim();
  const intro = name && name !== "Student" ? "Hi, I’m " + name + "." : "Hello!";
  const roleName =
    role.title +
    (role.company &&
    ![
      "Freelancer.in",
      "Client on Freelancer.in",
      "Company unspecified",
    ].includes(role.company)
      ? " at " + role.company
      : "");
  const gig = role.type === "Freelance";
  const goal =
    kind === "Follow up"
      ? "I’m following up on my application for " + roleName + "."
      : kind === "Ask about hours"
        ? "I’m interested in " +
          roleName +
          " and want to see how it fits with my classes."
        : role.type === "Freelance"
          ? "I’m interested in your listing for " + role.title + "."
          : role.type === "Government"
            ? "I’m interested in " + role.title + "."
            : "I’d like to apply for the " +
              role.title +
              " role" +
              roleName.slice(role.title.length) +
              ".";
  const finish =
    kind === "Follow up"
      ? "Is there an update on the next steps? I’m happy to share any other details you need."
      : kind === "Ask about hours"
        ? gig
          ? "When is the first draft due, how many revisions do you expect and when would you need the final files?"
          : "Could you share the usual working hours, which days are fixed and whether there’s flexibility during exams?"
        : role.type === "Freelance"
          ? "Could we confirm the scope, delivery date and number of revisions before I quote a price?"
          : role.type === "Government"
            ? "Could you confirm the current eligibility requirements and application dates?"
            : portfolio.trim()
              ? "Could you let me know the next step in the application process?"
              : "Could you let me know the next step and whether you’d like a work sample?";
  const experience =
    kind !== "Follow up" && role.type !== "Government" && skills.length
      ? "I work with " +
        new Intl.ListFormat("en", { type: "conjunction" }).format(skills) +
        "."
      : "";
  const availability =
    profile?.hours &&
    profile.hours !== "Flexible" &&
    kind !== "Follow up" &&
    role.type !== "Government"
      ? "My availability is " + profile.hours.toLowerCase() + " hours per week."
      : "";
  return [
    [intro, goal].join(" "),
    [experience, proof.trim(), availability].filter(Boolean).join(" "),
    portfolio.trim() ? "Work sample: " + portfolio.trim() : "",
    finish,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function clockIST(now = new Date()) {
  return new Date(now.getTime() + 19800000).toISOString().slice(0, 16);
}
export const dayAfter = (day, delta) =>
  new Date(Date.parse(day + "T00:00:00Z") + delta * 86400000)
    .toISOString()
    .slice(0, 10);
export function nextReminder(role, stage, now = new Date()) {
  const today = indiaDate(now);
  let day = dayAfter(today, stage === "Applied" ? 3 : 1);
  const kind =
    stage === "Applied"
      ? "Follow up"
      : stage === "Interview"
        ? "Prepare for interview"
        : stage === "Offer"
          ? "Review offer"
          : "Apply";
  if (
    kind === "Apply" &&
    role.via === "Unstop" &&
    role.until > today &&
    day >= role.until
  )
    day = dayAfter(role.until, -1);
  let at = day + "T18:00";
  if (at <= clockIST(now)) at = clockIST(new Date(now.getTime() + 30 * 60000));
  return { kind, at };
}
export const reminderDate = (at) => new Date(at + ":00+05:30");
export const readable = (at) =>
  reminderDate(at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
const stamp = (d) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
function escapeICal(value) {
  return value
    .replaceAll("\\", "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[,;]/g, (c) => "\\" + c);
}
function fold(line) {
  const enc = new TextEncoder();
  let result = "",
    size = 0;
  for (const char of line) {
    const len = enc.encode(char).length;
    if (size + len > 75) {
      result += "\r\n ";
      size = 1;
    }
    size += len;
    result += char;
  }
  return result;
}
export function calendarEvent(role, reminder, now = new Date()) {
  const start = reminderDate(reminder.at);
  const begin = stamp(start),
    end = stamp(new Date(start.getTime() + 15 * 60000));
  const label = reminder.kind + " · " + role.title;
  const details = [role.company, cleanLink(role.url || "")]
    .filter(Boolean)
    .join("\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: label,
    dates: begin + "/" + end,
    details,
    stz: "Asia/Kolkata",
    etz: "Asia/Kolkata",
  });
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Afterclass//Student reminders//EN",
    "BEGIN:VEVENT",
    "UID:" + escapeICal(role.id + "-" + begin + "@afterclass"),
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + begin,
    "DTEND:" + end,
    "SUMMARY:" + escapeICal(label),
    "DESCRIPTION:" + escapeICal(details),
    "BEGIN:VALARM",
    "TRIGGER:PT0S",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escapeICal(label),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return {
    ics,
    google:
      "https://calendar.google.com/calendar/r/eventedit?" + params.toString(),
  };
}
