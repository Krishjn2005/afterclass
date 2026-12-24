"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Compass,
  BookOpen,
  TrendingUp,
  Landmark,
  Bookmark,
  Search,
  MapPin,
  ChevronDown,
  Clock3,
  BriefcaseBusiness,
  Laptop,
  SlidersHorizontal,
  X,
  Video,
  Code2,
  ChartNoAxesCombined,
  CalendarDays,
  Check,
  GraduationCap,
  LayoutGrid,
  UserRound,
  PencilLine,
  PenTool,
  Play,
  Shapes,
  AudioLines,
  Fingerprint,
  FolderOpen,
  ShieldAlert,
  Calculator,
  CalendarPlus,
  Bell,
  MessageSquareText,
  ArrowRight,
} from "lucide-react";
import {
  roles,
  types,
  fields,
  paths,
  groups,
  cities,
  boardTerms,
  links,
  checked,
  nearby,
  indiaDate,
} from "./data";
import { passkey } from "./account";
import {
  activeListings,
  listingSkills,
  canList,
  nextChecks,
  watchIndiaDate,
  feedStatus,
  requestFeeds,
  reviewLabel,
  sourceLabel,
  lastDay,
  deadlineLabel,
  filters,
  allCategories,
  categoryHint,
  searchListings,
  sortListings,
  sections,
} from "./listings";
import { mergeFeeds, timeoutFor } from "./feed-groups";
import { Checker } from "./checker";
import { reportLink } from "./reports";
import EmployerForm from "./employer-form";
import GoogleButton from "./google-button";
import {
  PostCheck,
  MessageDraft,
  Caution,
  ReminderForm,
  Earnings,
} from "./student-actions";
import { clockIST, readable, scheduleNote, cleanLink } from "./student-tools";
const calculatorTitle = "What will you really earn per hour?";
const checkTitle = "Check a job post for red flags";
const nav = [
  ["Find work", Compass],
  ["Skill radar", TrendingUp],
  ["Learn", BookOpen],
  ["Govt schemes", Landmark],
  ["Saved", Bookmark],
];
const kinds = [
  ["All", LayoutGrid],
  ["Internships", BriefcaseBusiness],
  ["Freelance", Laptop],
  ["Part-time", Clock3],
  ["Government", Landmark],
];
const icons = [
  Code2,
  PenTool,
  ChartNoAxesCombined,
  AudioLines,
  PencilLine,
  Video,
  GraduationCap,
  BriefcaseBusiness,
  Shapes,
];
const empty = { saved: [], stages: {}, steps: [], reminders: {} },
  guest = "afterclass-guest-v1",
  profile = {
    city: "Pune",
    name: "",
    types: [],
    fields: [],
    skills: [],
    year: "Select year",
    hours: "Flexible",
  };
const toggle = (list, v) =>
  list.includes(v) ? list.filter((a) => a !== v) : [...list, v];
const money = (v) => "₹" + Math.round(v).toLocaleString("en-IN");
const stageNames = ["Saved", "Applied", "Interview", "Offer", "Closed"];
function Link({ url, children, cls, onClick }) {
  return /^https:\/\//.test(url) ? (
    <a
      href={url}
      onClick={onClick}
      className={cls}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children}
    </a>
  ) : null;
}
function Boards({ items }) {
  return (
    <div className="choices">
      {items.map(([name, url]) => (
        <Link key={name} url={url}>
          {name}
        </Link>
      ))}
    </div>
  );
}
function Select({ value, items, change, label }) {
  return (
    <span className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {items.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </span>
  );
}
function Options({ items, list, change }) {
  return (
    <div className="choices">
      {items.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={list.includes(s)}
          onClick={() => change(toggle(list, s))}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
function Mark({ r }) {
  const idx = fields.indexOf(r.field),
    Icon = r.type === "Government" ? Landmark : icons[idx] || Laptop;
  return (
    <span className={"mark field" + idx + " " + r.id} aria-hidden>
      {r.id === "auto" ? (
        <svg width="36" viewBox="0 0 40 40" fill="currentColor">
          <path d="M5 30 17 9q3-5 6 0l12 21h-7l-8-14-8 14Z M17 30l4-7 4 7Z" />
        </svg>
      ) : r.id === "enc" ? (
        <svg width="36" viewBox="0 0 40 40" fill="currentColor">
          <path d="M7 8h27l-6 6H7zm0 9h22l-6 6H7zm0 9h27l-6 6H7z" />
        </svg>
      ) : r.id === "reels" ? (
        <svg
          width="30"
          viewBox="0 0 36 36"
          stroke="currentColor"
          strokeWidth="2.6"
          fill="none"
        >
          <rect x="3" y="3" rx="8" width="30" height="30" />
          <path d="M4 13h28M10 3l6 10M21 3l6 10" />
          <path
            d="m16 19 6 4-6 4z"
            strokeLinejoin="round"
            fill="currentColor"
          />
        </svg>
      ) : (
        <Icon size={24} />
      )}
    </span>
  );
}
function Pay({ r }) {
  return (
    <span className="pay">
      {r.pay ? (
        <>
          <b>
            {money(r.pay)}
            {r.high ? "–" + r.high.toLocaleString("en-IN") : ""}
          </b>{" "}
          / {r.unit}
        </>
      ) : (
        <b>{r.unit}</b>
      )}
    </span>
  );
}
function Dialog({ name, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const box = ref.current;
    box.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      box.close();
    };
  }, []);
  return (
    <dialog
      aria-label={name}
      className={name === "Welcome to Afterclass" ? "welcome" : undefined}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="top">
          <strong>{name}</strong>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        <div className="inside">{children}</div>
      </div>
    </dialog>
  );
}
function useFeed(group) {
  const [feed, load] = useState({ jobs: [], boards: null });
  useEffect(() => {
    const controller = new AbortController();
    let id,
      refreshing = false,
      nextAt = 0;
    async function refresh() {
      if (refreshing || Date.now() < nextAt || controller.signal.aborted)
        return;
      refreshing = true;
      const next = await requestFeeds(
        controller.signal,
        timeoutFor(group) + 3500,
        group,
      );
      refreshing = false;
      if (controller.signal.aborted) return;
      load((previous) =>
        next.boards === 0 && !next.jobs.length && !next.sources?.length
          ? { ...next, jobs: previous.jobs }
          : next,
      );
      const delay = Number.isFinite(next.nextRefreshAt)
        ? Math.min(21600000, Math.max(60000, next.nextRefreshAt - Date.now()))
        : 600000;
      nextAt = Date.now() + delay;
      clearTimeout(id);
      id = setTimeout(refresh, delay);
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
      clearTimeout(id);
    };
  }, [group]);
  return feed;
}

export default function Portal({
  initial,
  initialChecks = {},
  acceptRoles = false,
  reportAddress = "",
  analytics = false,
}) {
  const [checks, setChecks] = useState(initialChecks);

  const report = reportLink(reportAddress);
  const [approved, setApproved] = useState([]);
  useEffect(() => {
    if (!acceptRoles) return;
    const controller = new AbortController();
    async function reload() {
      try {
        const res = await fetch("/api/submissions", {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(5500),
          ]),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.jobs)) setApproved(data.jobs);
        }
      } catch {}
    }
    reload();
    window.addEventListener("focus", reload);
    return () => {
      controller.abort();
      window.removeEventListener("focus", reload);
    };
  }, [acceptRoles]);
  const [compact, setCompact] = useState(false);
  const [page, setPage] = useState(0),
    [modal, open] = useState(""),
    [city, setCity] = useState("All India"),
    [date, setDate] = useState(initial),
    [role, pick] = useState(roles[0]),
    [path, choose] = useState(paths.web);
  const [account, auth] = useState({}),
    [data, update] = useState(empty),
    [draft, edit] = useState(profile),
    [ready, init] = useState(false),
    [error, fail] = useState(""),
    [status, note] = useState(""),
    [notice, tell] = useState("");
  const [f, filter] = useState(filters),
    [d, set] = useState(filters),
    [term, type] = useState(""),
    [q, query] = useState(""),
    [order, sort] = useState("Newest first"),
    [limit, show] = useState(6),
    [stage, select] = useState("All"),
    [courses, find] = useState(""),
    [custom, enter] = useState("");
  const general = useFeed("general"),
    lever = useFeed("lever");
  const feeds = useMemo(() => mergeFeeds(general, lever), [general, lever]),
    [now, setNow] = useState(initial + "T00:00");
  const queue = useRef(Promise.resolve()),
    timer = useRef(),
    results = useRef();
  const available = (r) => canList(r, date, checks);
  const name = data.profile?.name || account.name;
  function toast(t) {
    tell(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 2900);
  }
  useEffect(() => watchIndiaDate(setDate), []);
  useEffect(() => {
    const changed = (event) => {
      if (event.key === "afterclass-auth-change" || event.persisted)
        location.reload();
    };
    window.addEventListener("storage", changed);
    window.addEventListener("pageshow", changed);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("pageshow", changed);
    };
  }, []);
  useEffect(() => {
    const projects = roles.filter(
      (r) => r.projectId && (!r.until || date < r.until),
    );
    if (!projects.length) return;
    const unknown = Object.fromEntries(projects.map((r) => [r.id, "unknown"]));
    const interval = 15 * 60 * 1000;
    let last = Date.now();
    const abort = new AbortController();
    async function refreshProjects() {
      last = Date.now();
      let states = unknown;
      try {
        const response = await fetch("/api/projects", {
          cache: "no-store",
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(6000)]),
        });
        if (response.ok) states = { ...unknown, ...(await response.json()) };
      } catch {
        /* Do not claim an unconfirmed project is open. */
      }
      if (!abort.signal.aborted) setChecks((prev) => nextChecks(prev, states));
    }
    const checkOnReturn = () => {
      setDate(indiaDate());
      if (Date.now() - last >= interval) refreshProjects();
    };
    const poll = setInterval(refreshProjects, interval);
    window.addEventListener("focus", checkOnReturn);
    return () => {
      clearInterval(poll);
      abort.abort();
      window.removeEventListener("focus", checkOnReturn);
    };
  }, [date]);
  useEffect(() => {
    let alive = true;
    async function start() {
      let a = {},
        s = empty;
      try {
        const res = await fetch("/api/student", { cache: "no-store" });
        if (!res.ok) throw Error();
        a = await res.json();
      } catch {
        fail("Account sync is unavailable. You can still explore as a guest.");
      }
      if (!alive) return;
      if (a.name) s = a.state || empty;
      else
        try {
          s = JSON.parse(localStorage.getItem(guest)) || empty;
        } catch {}
      auth(a);
      update(s);
      if (s.profile) setCity(s.profile.city);
      if (a.name && !s.profile) {
        edit({ ...profile, name: a.name === "Student" ? "" : a.name });
        try {
          if (sessionStorage.getItem("afterclass-setup")) {
            open("Your profile");
            sessionStorage.removeItem("afterclass-setup");
          }
        } catch {}
      }
      init(true);
    }
    start();
    const tick = () => {
      setNow(clockIST());
      setDate(indiaDate());
    };
    tick();
    const clock = setInterval(tick, 30000);
    window.addEventListener("focus", tick);
    const media = matchMedia("(max-width: 960px)");
    const mobilePrompt = () => setCompact(media.matches);
    mobilePrompt();
    media.addEventListener("change", mobilePrompt);
    return () => {
      alive = false;
      clearInterval(clock);
      window.removeEventListener("focus", tick);
      media.removeEventListener("change", mobilePrompt);
    };
  }, []);
  function save(s, erase = false) {
    if (!ready) return;
    update(s);
    if (account.name)
      queue.current = queue.current
        .then(async () => {
          const r = await fetch("/api/student", {
            method: "PUT",
            headers: {
              "X-Afterclass": "student",
              "X-Afterclass-Sync": account.syncKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(erase ? null : s),
          });
          if (r.status === 409 || r.status === 401) {
            location.reload();
            return;
          }
          if (!r.ok) throw Error();
          fail("");
        })
        .catch(() =>
          fail(
            "Changes could not sync. Check your connection or sign in again.",
          ),
        );
    else
      try {
        if (erase) localStorage.removeItem(guest);
        else localStorage.setItem(guest, JSON.stringify(s));
      } catch {
        fail("Storage unavailable. Changes only last for this visit.");
      }
  }
  function prefs() {
    edit(
      data.profile || {
        ...profile,
        city,
        name: account.name === "Student" ? "" : account.name || "",
      },
    );
    open("Your profile");
  }
  async function sign(action) {
    note("Follow the instructions on your device.");
    try {
      await queue.current;
      await passkey(action);
    } catch (e) {
      note(
        e.name === "NotAllowedError"
          ? "Passkey cancelled or unavailable. You can also continue as a guest."
          : e.message,
      );
    }
  }
  function reset() {
    show(6);
    filter(filters);
    type("");
    query("");
    sort("Newest first");
    select("All");
    find("");
  }
  function go(i) {
    reset();
    open("");
    setPage(i);
    window.scrollTo(0, 0);
  }
  function search(v, clear = false) {
    if (clear) reset();
    else filter(allCategories);
    open("");
    type(v);
    query(v.trim());
    setPage(0);
    show(6);
    setTimeout(
      () => results.current?.scrollIntoView({ behavior: "smooth" }),
      50,
    );
  }
  function learn(p) {
    choose(p);
    open("Learning path");
  }
  function cityDialog() {
    enter("");
    open("Choose a location");
  }
  function move(c) {
    c =
      cities.find((x) => x.toLowerCase() === c.trim().toLowerCase()) ||
      c.trim();
    setCity(c);
    filter({ ...f, area: "All locations", source: "All sources" });
    show(6);
    open("");
    if (data.profile) save({ ...data, profile: { ...data.profile, city: c } });
  }
  function showJob(r) {
    pick(r);
    open("Opportunity details");
  }
  const saved = (r) => data.saved.some((x) => x.id === r.id);
  const reminders = data.reminders || {};
  const due = Object.values(reminders).filter(
    (reminder) => reminder.at <= now,
  ).length;
  function bookmark(r, confirmed = false) {
    const on = saved(r),
      stages = { ...data.stages },
      next = { ...reminders };
    if (on && !confirmed && (r.custom || next[r.id])) {
      pick(r);
      open("Remove from saved?");
      return;
    }
    if (on) {
      delete stages[r.id];
      delete next[r.id];
    }
    save({
      ...data,
      stages,
      reminders: next,
      saved: on ? data.saved.filter((x) => x.id !== r.id) : [r, ...data.saved],
    });
    toast(on ? "Removed from saved" : "Saved to your shortlist");
  }
  function keepListing(r) {
    const rest = data.saved.filter((s) => s.id !== r.id);
    save({ ...data, saved: [r, ...rest] });
    if (page === 4) select("All");
    showJob(r);
  }
  function setReminder(value) {
    const next = { ...reminders };
    if (value) next[role.id] = value;
    else delete next[role.id];
    save({
      ...data,
      reminders: next,
      saved: saved(role) ? data.saved : [role, ...data.saved],
    });
  }
  function backToJob() {
    open("Opportunity details");
  }
  const checkButton = (
    <button className="check-post" onClick={() => open(checkTitle)}>
      <ShieldAlert size={18} />
      <span>{checkTitle}</span>
      <ArrowRight size={16} />
    </button>
  );
  const feedWarning = feedStatus(feeds);
  const visible = activeListings(roles, feeds.jobs, date, checks);
  const urls = new Set(visible.map((r) => r.url));
  const active = [
    ...visible,
    ...approved.filter((r) => !urls.has(r.url) && available(r)),
  ];
  const candidates = active.filter((r) => nearby(r, city));

  const { matches: scoped, allCount } = searchListings(candidates, city, f, q);
  const matches = sortListings(scoped, order, data.profile);
  const canExpand = page === 0 && categoryHint({ matches, allCount });
  const list =
    page === 4
      ? data.saved
          .map((r) =>
            r.custom || r.live
              ? r
              : roles.find((item) => item.id === r.id) || r,
          )
          .filter(
            (r) => stage === "All" || (data.stages[r.id] || "Saved") === stage,
          )
          .sort((a, b) =>
            (reminders[a.id]?.at || "9999").localeCompare(
              reminders[b.id]?.at || "9999",
            ),
          )
      : page === 3
        ? active.filter((r) => r.type === "Government")
        : matches;
  const grouped = page === 0 && order !== "Recommended";
  const groupsToShow = sections(
    list.slice(0, page || grouped ? undefined : limit),
    grouped ? order : "",
  );
  const count = Object.keys(f).filter(
    (k) => k !== "kind" && f[k] !== filters[k],
  ).length;
  const boardCity = f.area === "Remote only" ? "Remote" : city;
  const boardLinks = links(q, boardCity, f.kind, f.field);
  const boardFocus = boardTerms(q, f.kind, f.field);
  const learned = (p) =>
    p.tasks.filter((t, i) => data.steps.includes(p.id + i)).length;
  const skills = page === 1 ? listingSkills(candidates) : [];
  function steps(p) {
    return (
      <div className="steps">
        {p.tasks.map((task, i) => (
          <label key={task}>
            <input
              type="checkbox"
              checked={data.steps.includes(p.id + i)}
              onChange={() =>
                save({ ...data, steps: toggle(data.steps, p.id + i) })
              }
            />
            <span>{task}</span>
          </label>
        ))}
        <Link url={"https://www.youtube.com/watch?v=" + p.video} cls="lesson">
          <Play size={18} fill="#e5263c" color="#e5263c" />
          {p.lesson}
        </Link>
        <Link url={p.url} cls="lesson">
          <BookOpen size={19} />
          {p.site}
        </Link>
      </div>
    );
  }
  function head(r, detail = false) {
    const deadline = deadlineLabel(r, date);

    return (
      <>
        <div className="jobhead">
          <Mark r={r} />
          <div>
            <h3>
              {detail ? (
                r.title
              ) : (
                <button className="opener" onClick={() => showJob(r)}>
                  {r.title}
                </button>
              )}
            </h3>
            <span>{r.company}</span>
          </div>
          <button
            disabled={!ready}
            className="save icon"
            onClick={() => bookmark(r)}
            aria-label={(saved(r) ? "Unsave " : "Save ") + r.title}
            aria-pressed={saved(r)}
          >
            <Bookmark size={21} fill={saved(r) ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="meta">
          <MapPin />
          {r.city}
          <i />
          <Clock3 />
          {r.duration}
        </div>
        <div className="tags">
          <span className={"k" + types.indexOf(r.type)}>{r.type}</span>
          {(detail ? r.skills : r.skills.slice(0, 2)).map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="listing-source">
          <span>
            {r.custom
              ? cleanLink(r.url || "")
                ? new URL(r.url).hostname
                : "Personal post"
              : r.via}
          </span>
          {sourceLabel(r) && <span>{sourceLabel(r)}</span>}
          <span>{reviewLabel(r)}</span>
        </div>
        {r.projectId && (
          <span className="project-state">
            {available(r)
              ? checks[r.id] === "open"
                ? "Open for bids at last check"
                : "Status unavailable · check source"
              : "No longer listed"}
          </span>
        )}
        {deadline && (
          <span className="last-day">
            <CalendarDays size={14} />
            {deadline}
          </span>
        )}
      </>
    );
  }
  const courseList = Object.values(paths).filter((p) =>
    [p.title, p.field, p.topics]
      .join(" ")
      .toLowerCase()
      .includes(courses.toLowerCase()),
  );
  const rolePath = paths[role.path];
  const schedule = scheduleNote(role, data.profile);
  const courseMatches = q
    ? Object.values(paths)
        .filter((p) =>
          [p.title, p.topics, p.field, p.id, p.lesson]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
        .slice(0, 3)
    : [];
  const matchSkills = role.skills.filter((s) =>
    data.profile?.skills.includes(s),
  );
  const profileGaps = role.skills.filter(
    (s) => !data.profile?.skills.includes(s),
  );
  const ageHint =
    role.id === "pm" &&
    data.profile &&
    !["Final year", "Graduate", "Other", "Select year"].includes(
      data.profile.year,
    );
  const quickFinders =
    f.kind === "Freelance"
      ? [paths.web, paths.design, paths.video, paths.writing]
      : f.kind === "Part-time"
        ? [paths.teach, paths.marketing, paths.business, paths.writing]
        : [paths.web, paths.data, paths.design, paths.business];

  return (
    <>
      <header>
        <div className="wrap head">
          <button className="brand" onClick={() => go(0)}>
            <img width="36" height="36" src="/favicon.svg" alt="" />
            Afterclass
          </button>
          <nav>
            {nav.map(([t, I], i) => (
              <button
                key={t}
                onClick={() => go(i)}
                aria-current={page === i ? "page" : undefined}
              >
                <I size={i === 0 ? 19 : 17} />
                {t}
                {i === 4 && data.saved.length > 0 && (
                  <small
                    className={due ? "due-count" : ""}
                    title={due ? due + " reminders due" : "Saved roles"}
                  >
                    {data.saved.length}
                  </small>
                )}
              </button>
            ))}
          </nav>
          <button
            className={name ? "account" : "primary signin"}
            onClick={() => {
              note("");
              name ? prefs() : open("Welcome to Afterclass");
            }}
          >
            {name ? (
              <>
                <b>{name[0].toUpperCase()}</b>
                <span>{name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </>
            ) : (
              <>
                <UserRound size={18} />
                Sign in
              </>
            )}
          </button>
        </div>
      </header>
      <main className="wrap">
        {error && <p className="warning">{error}</p>}
        {page === 0 ? (
          <>
            <section className="hero">
              <div className="art">
                <img width="950" height="633" src="/afterclass.webp" alt="" />
              </div>
              <div className="copy">
                <h1>
                  Earn while you{" "}
                  <em>
                    learn.
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 180 14"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M2 11Q84 -5 177 7Q180 8 178 10Q94 4 3 14Q0 13 2 11Z"
                        fill="currentColor"
                      />
                    </svg>
                  </em>
                </h1>
                <p>
                  Find internships, freelance gigs and part-time jobs that fit
                  college life.
                </p>
                <form
                  className="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    search(term);
                  }}
                >
                  <label>
                    <Search size={21} />
                    <input
                      type="search"
                      aria-label="Search opportunities"
                      placeholder={
                        compact
                          ? "Role or skill"
                          : "Search roles, skills or companies"
                      }
                      value={term}
                      onChange={(e) => type(e.target.value)}
                    />
                  </label>
                  <button className="city" type="button" onClick={cityDialog}>
                    <MapPin size={19} />
                    <span>{city}</span>
                    <ChevronDown size={16} />
                  </button>
                  <button className="primary">Search</button>
                </form>
              </div>
            </section>
            <div className="mobile-check home-tools">
              {checkButton}
              <button
                className="text calc-link"
                onClick={() => open(calculatorTitle)}
              >
                <Calculator size={18} />
                {calculatorTitle}
              </button>
            </div>
            <div className="filterbar">
              <div className="pills">
                {kinds.map(([title, I], i) => {
                  const k = types[i - 1] || "All";
                  return (
                    <button
                      key={title}
                      aria-pressed={f.kind === k}
                      onClick={() => {
                        filter({ ...f, kind: k });
                        show(6);
                      }}
                    >
                      <I size={18} />
                      {title}
                    </button>
                  );
                })}
              </div>
              <div className="filter-actions">
                <button
                  aria-label="Filters"
                  className="secondary filters"
                  onClick={() => {
                    set(f);
                    open("Filters");
                  }}
                >
                  <SlidersHorizontal size={17} />
                  <span>Filters</span>
                  {count || ""}
                </button>
              </div>
            </div>
          </>
        ) : (
          <section className={page === 4 ? "sub" : "sub compact"}>
            <div>
              {page === 4 && <strong>{nav[page][0]}</strong>}
              <h1>
                {
                  [
                    "",
                    "Find work by skill.",
                    "Build a skill, step by step.",
                    "Explore government schemes.",
                    "Your shortlist.",
                  ][page]
                }
              </h1>
              <p>
                {
                  [
                    "",
                    "Choose a skill from curated roles near you and remote opportunities.",
                    "Learn for free and create work you can show.",
                    "Check benefits, eligibility and application windows on official portals.",
                    due
                      ? due +
                        (due === 1
                          ? " reminder is due."
                          : " reminders are due.") +
                        " Open a reminder to update it."
                      : "Save roles, plan applications and follow up on time.",
                  ][page]
                }
              </p>
            </div>
            {page === 2 ? (
              <input
                placeholder="Search topics"
                type="search"
                aria-label="Search topics"
                value={courses}
                onChange={(e) => find(e.target.value)}
              />
            ) : page === 1 ? (
              <button className="secondary" onClick={cityDialog}>
                <MapPin size={17} />
                {city}
              </button>
            ) : page === 4 ? (
              <div className="saved-actions">
                {checkButton}
                <button className="text" onClick={prefs}>
                  Edit profile
                </button>
              </div>
            ) : null}
          </section>
        )}
        {page === 4 && (
          <div className="pills stages">
            {["All", ...stageNames].map((s) => (
              <button
                key={s}
                aria-pressed={stage === s}
                onClick={() => select(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {[0, 3, 4].includes(page) && (
          <section className="results" ref={results}>
            <div className="row">
              <h2>
                {page === 4
                  ? list.length + " saved"
                  : page === 3
                    ? "Schemes & portals"
                    : q
                      ? "Results for “" + q + "”"
                      : count || f.kind !== "All"
                        ? "Matching opportunities"
                        : data.profile && order === "Recommended"
                          ? "Picked for you"
                          : "Explore opportunities"}
              </h2>
              {!page && (
                <div className="sort">
                  <span>Sort by</span>
                  <Select
                    label="Sort results"
                    value={order}
                    items={[
                      "Newest first",
                      "Recommended",
                      "Monthly pay",
                      "Closing soon",
                    ]}
                    change={sort}
                  />
                </div>
              )}
            </div>
            {!page && !!(count || q || f.kind !== "All") && (
              <div className="row small">
                {matches.length} {matches.length === 1 ? "match" : "matches"} ·{" "}
                {city}
                <button className="text" onClick={reset}>
                  Clear all
                </button>
              </div>
            )}
            {page === 0 && courseMatches.length > 0 && (
              <div className="courseMatches">
                <strong>Related learning</strong>
                {courseMatches.map((p) => (
                  <button key={p.id} onClick={() => learn(p)}>
                    <BookOpen size={17} />
                    {p.title}
                  </button>
                ))}
              </div>
            )}

            {page === 0 && (
              <div className="source-line">
                {feedWarning && <span role="status">{feedWarning}</span>}
                <button className="text" onClick={() => open("Sources")}>
                  How listings work
                </button>
              </div>
            )}
            {page === 0 && order === "Monthly pay" && list.length > 0 && (
              <p className="sort-note">
                Monthly amounts are ranked by starting pay. Hourly rates,
                project budgets and roles without a stated rate appear
                separately below.
              </p>
            )}
            {groupsToShow.map((group) => (
              <div className="listing-group" key={group.label}>
                {group.label && (
                  <h3 className="group-title">
                    {group.label} <span>{group.items.length}</span>
                  </h3>
                )}
                <div className="grid">
                  {group.items.map((r) => (
                    <article key={r.id}>
                      {head(r)}
                      {page === 4 && reminders[r.id] && (
                        <button
                          className={
                            "reminder-tag" +
                            (reminders[r.id].at <= now ? " due" : "")
                          }
                          onClick={() => {
                            pick(r);
                            open("Reminder");
                          }}
                        >
                          <Bell size={15} />
                          {reminders[r.id].at <= now ? "Due · " : ""}
                          {reminders[r.id].kind} ·{" "}
                          {readable(reminders[r.id].at)} IST
                        </button>
                      )}
                      <div className="bottom">
                        {available(r) ? (
                          <Pay r={r} />
                        ) : (
                          <b>
                            {lastDay(r)
                              ? "Applications closed"
                              : r.projectId
                                ? "Bidding unavailable"
                                : "Review date passed"}
                          </b>
                        )}
                        <strong>
                          {page === 4
                            ? data.stages[r.id] || "Saved"
                            : "View details"}
                        </strong>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
            {!list.length && (
              <div className="box center">
                <FolderOpen />
                <h3>
                  {page
                    ? "Nothing saved here yet"
                    : canExpand
                      ? "No " + f.kind + " matches"
                      : "No matching listings here"}
                </h3>
                {canExpand ? (
                  <button
                    className="primary"
                    style={{
                      whiteSpace: "normal",
                      maxWidth: "100%",
                      textAlign: "center",
                    }}
                    onClick={() => search(q)}
                  >
                    {canExpand}
                  </button>
                ) : (
                  <>
                    <p>
                      {page
                        ? "Bookmark a role or update its status to see it here."
                        : "Try broader filters or continue on the job boards below."}
                    </p>
                    <button
                      className="primary"
                      onClick={() => (page ? go(0) : reset())}
                    >
                      {page ? "Explore opportunities" : "Reset filters"}
                    </button>
                  </>
                )}
              </div>
            )}
            {!page && !grouped && list.length > limit && (
              <button
                className="more secondary"
                onClick={() => show(limit + 6)}
              >
                Show more opportunities
                <ChevronDown size={17} />
              </button>
            )}
            {!page && (
              <>
                <section className="box">
                  <h2>Search beyond Afterclass</h2>
                  {!list.length && !q && (
                    <div className="finder">
                      {quickFinders.map((p) => (
                        <details key={p.id}>
                          <summary>{p.title}</summary>
                          <p>{p.tasks[2]}</p>
                          <button className="text" onClick={() => learn(p)}>
                            Learn the skills
                          </button>
                          <Boards
                            items={links(p.q, city, f.kind).slice(0, 4)}
                          />
                        </details>
                      ))}
                    </div>
                  )}
                  <p>
                    {boardFocus.skill
                      ? "Search for “" +
                        boardFocus.skill +
                        "” on other platforms."
                      : "Explore " +
                        boardFocus.jobs +
                        " roles, video editing projects and web development gigs."}{" "}
                    Some boards ask you to sign in or reselect filters. Fiverr
                    shows services you could offer.
                  </p>
                  <Boards items={boardLinks} />
                </section>
              </>
            )}
            {page === 3 && (
              <div className="box">
                <h3>Before applying</h3>
                <p>
                  Afterclass is independent of the government. A programme
                  listed here may be between intakes. Confirm current terms,
                  location and dates in the official notice.
                </p>
              </div>
            )}
          </section>
        )}
        {page === 2 && (
          <>
            <div className="row">
              <h2>{courseList.length} learning paths</h2>
              <span>{data.steps.length} steps completed</span>
            </div>
            <div className="grid">
              {courseList.map((p) => (
                <button className="course" key={p.id} onClick={() => learn(p)}>
                  <Mark r={p} />
                  <h3>{p.title}</h3>
                  <p>{p.topics}</p>
                  <span className="track">
                    <b style={{ width: (learned(p) * 100) / 3 + "%" }} />
                  </span>
                  <span>{learned(p)} of 3 completed</span>
                </button>
              ))}
            </div>
            {!courseList.length && (
              <button className="more secondary" onClick={() => find("")}>
                Show all paths
              </button>
            )}
          </>
        )}
        {page === 1 && (
          <>
            <section className="box">
              <h2>Skills in current listings</h2>
              {skills.length ? (
                <div className="choices skill-tags">
                  {skills.map((skill) => (
                    <button key={skill} onClick={() => search(skill, true)}>
                      {skill}
                    </button>
                  ))}
                </div>
              ) : (
                <p>No current sample for this location.</p>
              )}
            </section>
            <h2>Top freelance skills by category</h2>
            <p className="intro">
              Upwork’s 2026 report ranks skills by freelancer earnings from US
              demand in 2025. Each ranking applies within its own category.{" "}
              <Link
                cls="text"
                url="https://www.upwork.com/research/in-demand-skills-2026"
              >
                Read the report
              </Link>
            </p>
            <div className="ranks">
              {groups.map(([name, ...items]) => (
                <section key={name}>
                  <h3>{name}</h3>
                  {items.map(([label, id], i) => (
                    <button onClick={() => learn(paths[id])} key={label}>
                      <b>{i + 1}</b>
                      {label}
                      <BookOpen size={17} />
                    </button>
                  ))}
                </section>
              ))}
            </div>
          </>
        )}
      </main>
      <footer className="wrap">
        <span>Afterclass · Made for students in India</span>
        {acceptRoles && (
          <button onClick={() => open("Post a role")}>Post a role</button>
        )}
        {report && (
          <a className="text" href={report}>
            Report a problem
          </a>
        )}
        {["Job boards", "Sources", "Privacy & safety"].map((t) => (
          <button key={t} onClick={() => open(t)}>
            {t}
          </button>
        ))}
      </footer>
      {notice && !modal && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && (
        <Dialog name={modal} key={modal} close={() => open("")}>
          {modal === "Post a role" && acceptRoles && <EmployerForm />}
          {modal === "Opportunity details" && (
            <>
              {head(role, true)}
              <div className="tint">
                <Pay r={role} />
                {!!role.pay && (
                  <button
                    className="text"
                    onClick={() => open("Estimate take-home pay")}
                  >
                    Calculate take-home
                  </button>
                )}
              </div>
              {!available(role) && (
                <p className="warning">
                  {lastDay(role)
                    ? "The application deadline has passed."
                    : "This listing is no longer active on Afterclass. Check availability on the original site."}
                </p>
              )}
              <div className="student-actions">
                <button onClick={() => open("Draft a message")}>
                  <MessageSquareText size={19} />
                  Draft a message
                </button>
                <button onClick={() => open("Reminder")}>
                  <CalendarPlus size={19} />
                  {reminders[role.id] ? "View reminder" : "Set reminder"}
                </button>
              </div>
              {reminders[role.id] && (
                <button
                  className="reminder-tag"
                  onClick={() => open("Reminder")}
                >
                  <Bell size={15} />
                  {reminders[role.id].kind} · {readable(reminders[role.id].at)}{" "}
                  IST
                </button>
              )}
              <Caution job={role} />
              {role.custom && (
                <div className="tool-line">
                  <span className="small">Your saved post</span>
                  <button
                    className="text"
                    onClick={() => open("Edit saved post")}
                  >
                    Edit details
                  </button>
                </div>
              )}
              {schedule && (
                <p className="small schedule-note">
                  <Clock3 size={16} />
                  {schedule}
                </p>
              )}
              {!role.custom && <p>{role.body}</p>}
              {role.needs.length > 0 && (
                <>
                  <h3>
                    {role.type === "Government"
                      ? "Eligibility & next steps"
                      : role.live || role.custom
                        ? "What to check"
                        : "What you’ll need"}
                  </h3>
                  <ul>
                    {role.needs.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </>
              )}
              {role.id === "pm" && (
                <Boards
                  items={[
                    [
                      "Eligibility update",
                      "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254498",
                    ],
                    [
                      "Pilot benefits",
                      "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2350654",
                    ],
                  ]}
                />
              )}
              {role.id === "meity" && (
                <Link
                  cls="text"
                  url="https://intern.meity.gov.in/know_your_eligibility"
                >
                  Eligibility by subject
                </Link>
              )}
              {ageHint && (
                <p className="warning">
                  You selected {data.profile.year.toLowerCase()}. The student
                  route is for final-year students. Check the current rules
                  before applying.
                </p>
              )}
              {data.profile &&
                role.type !== "Government" &&
                !!role.skills.length && (
                  <div className="skillfit">
                    <h3>Your skills</h3>
                    {!!matchSkills.length && (
                      <p>Already on your profile · {matchSkills.join(" · ")}</p>
                    )}
                    {!!profileGaps.length && (
                      <p>Skills to review · {profileGaps.join(" · ")}</p>
                    )}
                    <button className="text" onClick={prefs}>
                      Edit my skills
                    </button>
                  </div>
                )}
              {rolePath && (
                <>
                  <h3>Build the skills</h3>
                  <p>{rolePath.title}</p>
                  {steps(rolePath)}
                </>
              )}
              {role.field === "Technology" && (
                <div className="choices">
                  <button onClick={() => learn(paths.dsa)}>DSA practice</button>
                  <button onClick={() => learn(paths.system)}>
                    System design
                  </button>
                </div>
              )}
              {role.type !== "Government" && (
                <>
                  <h3>Find similar work</h3>
                  <Boards
                    items={links(
                      rolePath?.q || role.title,
                      city,
                      role.type,
                    ).slice(0, 4)}
                  />
                </>
              )}
              {saved(role) && (
                <div className="tint">
                  Track application
                  <Select
                    label="Application status"
                    items={stageNames}
                    value={data.stages[role.id] || "Saved"}
                    change={(s) =>
                      save({
                        ...data,
                        stages: { ...data.stages, [role.id]: s },
                      })
                    }
                  />
                </div>
              )}
              <p className="small">
                {role.custom
                  ? cleanLink(role.url)
                    ? "Your link · " + new URL(role.url).hostname + ". "
                    : "No listing link saved. "
                  : (role.submitted
                      ? "Submitted role"
                      : role.live
                        ? "Employer feed"
                        : "Curated listing") +
                    (available(role) ? " · Apply on " : " · Source: ") +
                    role.via +
                    ". "}{" "}
                Confirm pay and dates before sharing documents.{" "}
                {report && (
                  <a className="text" href={reportLink(reportAddress, role)}>
                    Report listing
                  </a>
                )}
              </p>
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => bookmark(role)}
                  disabled={!ready}
                >
                  {saved(role) ? <Check size={17} /> : <Bookmark size={17} />}
                  {saved(role) ? "Saved" : "Save"}
                </button>
                {role.custom && !cleanLink(role.url) ? (
                  <button
                    className="primary"
                    onClick={() => open("Edit saved post")}
                  >
                    Add source link
                  </button>
                ) : (
                  <Link
                    cls="primary"
                    url={role.url}
                    onClick={
                      !analytics || role.custom
                        ? undefined
                        : () => {
                            fetch("/api/view-on", {
                              method: "POST",
                              headers: {
                                "X-Afterclass": "click",
                                "Content-Type": "application/json",
                              },
                              credentials: "omit",
                              referrerPolicy: "origin",
                              keepalive: true,
                              body: JSON.stringify({
                                kind: role.submitted
                                  ? "submission"
                                  : role.live
                                    ? "feed"
                                    : role.type === "Government"
                                      ? "scheme"
                                      : "catalogue",
                              }),
                            }).catch(() => {});
                          }
                    }
                  >
                    {role.custom
                      ? "Open listing"
                      : role.type === "Government"
                        ? "Visit official portal"
                        : "View on " + role.via}
                  </Link>
                )}
              </div>
            </>
          )}
          {modal === "Remove from saved?" && (
            <>
              <h2>{role.title}</h2>
              <p>
                This removes the saved role, application stage and any
                Afterclass reminder. Events already exported to a calendar stay
                there.
              </p>
              <div className="actions">
                <button className="secondary" onClick={backToJob}>
                  Keep
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    bookmark(role, true);
                    open("");
                  }}
                >
                  Remove
                </button>
              </div>
            </>
          )}
          {modal === checkTitle && <Checker />}
          {modal === "Edit saved post" && (
            <PostCheck
              profile={data.profile}
              ready={ready}
              initial={modal === "Edit saved post" ? role : null}
              submit={keepListing}
              back={backToJob}
            />
          )}
          {modal === "Draft a message" && (
            <MessageDraft
              profile={data.profile}
              role={role}
              stage={data.stages[role.id]}
              back={backToJob}
            />
          )}
          {modal === "Reminder" && (
            <ReminderForm
              role={role}
              stage={data.stages[role.id]}
              value={reminders[role.id]}
              error={error}
              ready={ready}
              saved={saved(role)}
              save={setReminder}
              back={backToJob}
            />
          )}
          {modal === calculatorTitle && <Earnings profile={data.profile} />}
          {modal === "Estimate take-home pay" && (
            <Earnings profile={data.profile} role={role} back={backToJob} />
          )}
          {modal === "Filters" && (
            <>
              {[
                [
                  "area",
                  "Work location",
                  [
                    "All locations",
                    "Remote only",
                    ...(["All India", "Remote"].includes(city)
                      ? []
                      : ["In my city"]),
                  ],
                ],
                ["field", "Field", ["All fields", ...fields]],
                [
                  "source",
                  "Listing source",
                  ["All sources", ...new Set(candidates.map((r) => r.via))],
                ],
              ].map(([key, label, items]) => (
                <label key={key}>
                  {label}
                  <Select
                    label={label}
                    value={d[key]}
                    items={items}
                    change={(v) => set({ ...d, [key]: v })}
                  />
                </label>
              ))}
              <label>
                Minimum monthly pay (₹)
                <input
                  type="number"
                  min={0}
                  value={d.min || ""}
                  onChange={(e) =>
                    set({ ...d, min: Math.max(0, +e.target.value) })
                  }
                  placeholder="Any amount"
                />
              </label>
              <p className="small">
                A minimum excludes hourly and fixed-price projects.
              </p>
              <label className="check">
                <input
                  type="checkbox"
                  checked={d.paid}
                  onChange={() => set({ ...d, paid: !d.paid })}
                />
                Only roles with a stated amount
              </label>
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => set({ ...filters, kind: f.kind })}
                >
                  Reset
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    filter(d);
                    show(6);
                    open("");
                  }}
                >
                  Apply filters
                </button>
              </div>
            </>
          )}
          {modal === "Choose a location" && (
            <>
              <p>
                Include your city and remote work. Select “In my city” under
                Filters for local roles only.
              </p>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (custom.trim()) move(custom.trim());
                }}
              >
                <input
                  required
                  placeholder="Enter a city"
                  maxLength={40}
                  value={custom}
                  onChange={(e) => enter(e.target.value)}
                />
                <button className="primary">Use city</button>
              </form>
              <div className="choices">
                {cities.map((c) => (
                  <button
                    key={c}
                    aria-pressed={c === city}
                    onClick={() => move(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </>
          )}
          {modal === "Learning path" && (
            <>
              <h2>{path.title}</h2>
              <p>{path.topics}</p>
              <span className="track">
                <b style={{ width: (learned(path) * 100) / 3 + "%" }} />
              </span>
              <p>{learned(path)} of 3 steps completed</p>
              {steps(path)}
              <h3>Put it to work</h3>
              <Boards items={links(path.q, city, "All").slice(0, 4)} />
              <button
                className="primary full"
                onClick={() => search(path.q, true)}
              >
                Find related roles
              </button>
            </>
          )}
          {modal === "Welcome to Afterclass" && (
            <div className="login">
              <img src="/favicon.svg" width="40" height="40" alt="" />
              <h2>Welcome to Afterclass</h2>
              <p>
                Save jobs, track applications and get picks that fit your
                interests and schedule.
              </p>
              {!ready && <p role="status">Checking sign-in options…</p>}
              {account.googleClientId && (
                <GoogleButton clientId={account.googleClientId} />
              )}
              {account.signIn && (
                <a
                  className="primary full"
                  href={account.signIn}
                  onClick={() =>
                    sessionStorage.setItem("afterclass-setup", "yes")
                  }
                  target="_top"
                >
                  Sign in with ChatGPT
                </a>
              )}
              {account.passkey && (
                <>
                  <button
                    className="secondary full"
                    onClick={() => sign("login")}
                  >
                    <Fingerprint size={19} />
                    Continue with a passkey
                  </button>
                  <details>
                    <summary>Create a passkey account</summary>
                    <p className="small">
                      This creates a separate profile. Save your passkey in a
                      synced password manager to sign in again. There’s no email
                      recovery.
                    </p>
                    <button
                      className="primary full"
                      onClick={() => sign("register")}
                    >
                      Create passkey
                    </button>
                  </details>
                </>
              )}
              {status && (
                <p className="small" role="status">
                  {status}
                </p>
              )}
              {error && (
                <p className="small" role="alert">
                  {error}
                </p>
              )}
              <div className="divider">or</div>
              <button className="text" onClick={prefs}>
                Set up a guest profile
              </button>
              <p className="small">Guest activity stays in this browser.</p>
            </div>
          )}
          {modal === "Your profile" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const p = {
                  ...draft,
                  name: draft.name.trim() || "Student",
                  city:
                    cities.find(
                      (x) =>
                        x.toLowerCase() === draft.city.trim().toLowerCase(),
                    ) ||
                    draft.city.trim() ||
                    "Pune",
                };
                save({ ...data, profile: p });
                setCity(p.city);
                go(0);
                toast("Recommendations updated");
              }}
            >
              <p>
                {account.name
                  ? `Signed in${account.provider ? " with " + (account.provider === "Passkey" ? "a passkey" : account.provider) : ""} · Preferences sync to this account.`
                  : "Guest profile · Saved in this browser."}{" "}
                Change your answers anytime.
              </p>
              <div className="pair">
                <label>
                  First name
                  <input
                    maxLength={36}
                    placeholder="Your name"
                    value={draft.name}
                    onChange={(e) => edit({ ...draft, name: e.target.value })}
                  />
                </label>
                <label>
                  City
                  <input
                    list="cities"
                    maxLength={40}
                    value={draft.city}
                    onChange={(e) => edit({ ...draft, city: e.target.value })}
                  />
                  <datalist id="cities">
                    {cities.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </datalist>
                </label>
                <label>
                  Study stage
                  <Select
                    label="Study stage"
                    items={[
                      "Select year",
                      "First year",
                      "Second year",
                      "Third year",
                      "Final year",
                      "Graduate",
                      "Other",
                    ]}
                    value={draft.year}
                    change={(year) => edit({ ...draft, year })}
                  />
                </label>
                <label>
                  Hours per week
                  <Select
                    label="Weekly hours"
                    items={["Flexible", "Under 10", "10–20", "20–30", "30+"]}
                    value={draft.hours}
                    change={(hours) => edit({ ...draft, hours })}
                  />
                </label>
              </div>
              <h3>What interests you?</h3>
              <Options
                items={fields}
                list={draft.fields}
                change={(fields) => edit({ ...draft, fields })}
              />
              <h3>How would you like to earn?</h3>
              <Options
                items={types}
                list={draft.types}
                change={(types) => edit({ ...draft, types })}
              />
              <h3>Skills you already have</h3>
              <Options
                items={[
                  ...new Set([
                    ...draft.skills,
                    ...data.saved
                      .filter((r) => r.custom)
                      .flatMap((r) => r.skills),
                    ...roles
                      .filter(
                        (r) =>
                          !draft.fields.length ||
                          draft.fields.includes(r.field),
                      )
                      .flatMap((r) => r.skills)
                      .slice(0, 13),
                    "JavaScript",
                    "SQL",
                    "Excel",
                    "Communication",
                  ]),
                ]}
                list={draft.skills}
                change={(skills) => edit({ ...draft, skills })}
              />
              <p className="small">
                These preferences help rank roles. Confirm eligibility and hours
                on each listing.
              </p>
              <div className="row">
                {account.signOut === "local" ? (
                  <button
                    type="button"
                    className="text"
                    onClick={() => sign("logout")}
                  >
                    Sign out
                  </button>
                ) : account.signOut ? (
                  <a className="text" href={account.signOut} target="_top">
                    Sign out
                  </a>
                ) : (
                  <button
                    className="text"
                    type="button"
                    onClick={() => open("Welcome to Afterclass")}
                  >
                    Sign in
                  </button>
                )}
                <button
                  className="text"
                  type="button"
                  onClick={() => open("Clear my data")}
                >
                  Clear my data
                </button>
              </div>
              <div className="actions">
                <button className="primary" disabled={!ready}>
                  Save preferences
                </button>
              </div>
            </form>
          )}
          {modal === "Clear my data" && (
            <>
              <p>
                Clear your preferences, saved jobs, reminders, progress and
                application stages? You cannot undo this. Your login stays
                active.
              </p>
              <div className="actions">
                <button className="secondary" onClick={() => open("")}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    save(empty, true);
                    setCity("Pune");
                    go(0);
                  }}
                >
                  Clear data
                </button>
              </div>
            </>
          )}
          {modal === "Job boards" && (
            <>
              <p>
                {boardFocus.skill
                  ? "Explore “" + boardFocus.skill + "”"
                  : "Explore " +
                    boardFocus.jobs +
                    " roles and freelance projects"}
                {boardCity === "Remote"
                  ? " with remote options"
                  : " in " + boardCity}
                . Some boards ask you to reselect filters or sign in.
              </p>
              <Boards items={boardLinks} />
            </>
          )}
          {modal === "Sources" && (
            <>
              <h2>Check before you apply</h2>
              <p>
                <strong>Reviewed</strong> is the review date recorded in our
                hand-picked catalogue. The main selection is dated {checked}.
                This date is not a verification of the employer or a safety
                guarantee. Check the original listing before you apply.
              </p>
              <p>
                “Apply by” shows a known application deadline in India. Internal
                review dates only determine when older posts leave the
                catalogue. Employers can close applications early.
              </p>
              <p>
                We check curated Freelancer.in projects on page load and every
                15 minutes while this page is open. If a check fails, only
                projects reviewed today can stay visible, with a notice to check
                the source.
              </p>
              <p>
                Public employer boards refresh on demand every six hours. If a
                board is unavailable, its last successful results may remain
                visible. “Last fetched” shows that retrieval time in India.
                “Posted” and “Created” use the dates supplied by the employer’s
                system. Listings without either date appear last under Newest
                first. Skills on feed cards are suggestions based on the title.
              </p>
              <p>
                LinkedIn, Internshala and other job boards open their own
                searches. Afterclass is independent of these platforms and the
                government. Confirm pay with the employer. You update
                application status yourself.
              </p>
              <button className="secondary" onClick={() => open("Job boards")}>
                Browse job boards
              </button>
            </>
          )}
          {modal === "Privacy & safety" && (
            <>
              <h2>Keep your search safe</h2>
              <p>
                Guest profiles stay in this browser. Signed-in profiles, saved
                jobs, reviewed posts, reminders, application stages and learning
                progress sync to private storage. Clear them from your profile.
              </p>
              {(account.googleClientId || account.provider === "Google") && (
                <p>
                  Google sign-in uses your account ID to find your profile and
                  your first name to get you started. Passkey accounts are
                  separate.
                </p>
              )}
              <p>
                Employer submissions go to private storage for review. Only
                approved roles appear publicly. Pasted descriptions, screenshots
                and message drafts stay in your browser. A standalone link is
                sent to our server for a one-time check. Opening Google Calendar
                sends the event details to Google. External sites may receive
                your city and search terms when you open their links. Afterclass
                does not send your profile to employers or apply for you.
              </p>
              {analytics && (
                <p>
                  We count page visits and clicks through to listings. These
                  counts exclude your profile and the job link.
                </p>
              )}
              <p>
                Never pay to interview or send one-time codes, banking PINs or
                identity documents through unverified chats. Check the official
                domain.
              </p>
              <Link cls="text" url="https://www.ncs.gov.in/">
                National Career Service
              </Link>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
