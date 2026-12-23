"use client";
import { useState, useRef } from "react";
import {
  Clock3,
  Wallet,
  Check,
  ArrowLeft,
  ArrowRight,
  X,
  CalendarPlus,
  CalendarDays,
  Copy,
  Download,
  ShieldAlert,
  PencilLine,
  Bell,
  Undo2,
  Plus,
} from "lucide-react";
import {
  parsePost,
  cleanLink,
  jobFromPost,
  hoursText,
  timeAdvice,
  buildMessage,
  clockIST,
  nextReminder,
  readable,
  calendarEvent,
  dayAfter,
  earnings,
  defaultHours,
} from "./student-tools";
import { types, indiaDate } from "./data";

const example =
  "Frontend Intern at Example Studio\nRemote, Pune · 12–15 hours per week\nStipend: ₹8,000–10,000/month\nBuild pages using React, TypeScript and CSS. Submit a portfolio link. Registration fee: ₹500.";
const cash = (n) =>
  (n < 0 ? "−" : "") + "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");
function Back({ go, text = "Back to role" }) {
  return (
    <button type="button" className="text tool-back" onClick={go}>
      <ArrowLeft size={16} />
      {text}
    </button>
  );
}
function RoleLabel({ role }) {
  return (
    <div className="role-label">
      <h2>{role.title}</h2>
      <span className="small">{role.company}</span>
    </div>
  );
}
export function Caution({ job }) {
  if (!(job.fees || job.codes)) return null;
  return (
    <div className="post-alert">
      <ShieldAlert size={20} />
      <div>
        <strong>Pause before applying</strong>
        {job.fees && (
          <p>
            This post mentions fees or a deposit. Check the wording and verify
            the employer independently. Don’t pay to apply.
          </p>
        )}
        {job.codes && (
          <p>
            The post mentions an OTP or PIN. Never share one with a recruiter.
          </p>
        )}
      </div>
    </div>
  );
}

export function PostCheck({ profile, initial, submit, ready, back }) {
  const [text, setText] = useState("");
  const [form, update] = useState(() =>
    initial
      ? {
          ...initial,
          pay: initial.pay || "",
          unit: initial.pay ? initial.unit : "month",
          high: initial.high || "",
          hours: initial.hours || "",
          upper: initial.upper || "",
          company:
            initial.company === "Company unspecified" ? "" : initial.company,
          city: initial.city === "Location unclear" ? "" : initial.city,
        }
      : null,
  );
  const [problem, warn] = useState("");
  const [skill, setSkill] = useState("");
  const start = useRef(null);
  function top() {
    requestAnimationFrame(() => {
      const dialog = start.current?.closest("dialog");
      if (dialog) dialog.scrollTop = 0;
      start.current?.focus({ preventScroll: true });
    });
  }
  function patch(changes) {
    warn("");
    update({ ...form, ...changes });
  }
  function field(key) {
    return {
      value: form[key],
      onChange: (e) => patch({ [key]: e.target.value }),
    };
  }
  function addSkill() {
    const word = skill.trim();
    if (
      word &&
      !form.skills.some((s) => s.toLowerCase() === word.toLowerCase()) &&
      form.skills.length < 16
    )
      patch({ skills: [...form.skills, word] });
    setSkill("");
  }
  if (!form)
    return (
      <form
        className="post-check"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            text
              .trim()
              .replace(/https?:\/\/\S+/gi, "")
              .trim().length < 12
          ) {
            warn("Paste the job description here. A link alone won’t work.");
            return;
          }
          warn("");
          update(parsePost(text));
          top();
        }}
      >
        <div className="sheet-hero">
          <ShieldAlert size={24} />
          <h2 ref={start} tabIndex={-1}>
            Any red flags?
          </h2>
          <p>
            Paste a job description to flag fees, deposits or requests for an
            OTP or PIN. You’ll also see pay, hours and skills. This keyword
            check can miss scams and can’t verify an employer.
          </p>
        </div>
        <div className="tool-line">
          <label htmlFor="raw-post">Job description</label>
          {!text && (
            <button
              type="button"
              className="text"
              onClick={() => {
                warn("");
                setText(example);
              }}
            >
              Try a fee example
            </button>
          )}
          {!!text && (
            <button
              type="button"
              className="text"
              onClick={() => {
                warn("");
                setText("");
              }}
            >
              Clear
            </button>
          )}
        </div>
        <textarea
          id="raw-post"
          rows={7}
          maxLength={12000}
          placeholder="Paste the text of the job post here…"
          value={text}
          onChange={(e) => {
            warn("");
            setText(e.target.value);
          }}
          required
          autoComplete="off"
        />
        <p className="small">
          Checked in this browser. Only the details you review and save go to
          your shortlist.
        </p>
        {problem && (
          <p className="warning" role="alert">
            {problem}
          </p>
        )}
        <button className="primary full">
          Check this post <ArrowRight size={17} />
        </button>
      </form>
    );
  const matched = form.skills.filter((s) =>
    profile?.skills?.some((x) => x.toLowerCase() === s.toLowerCase()),
  );
  const feeText = form.pay
    ? cash(+form.pay) +
      (form.high ? "–" + Number(form.high).toLocaleString("en-IN") : "") +
      " / " +
      form.unit
    : "Pay unclear";
  return (
    <form
      className="post-check"
      onSubmit={(e) => {
        e.preventDefault();
        const invalid = !form.title.trim()
          ? "Add a role title first."
          : form.url.trim() && !cleanLink(form.url)
            ? "Add a complete HTTPS link without login details, or leave it blank."
            : form.high && (!+form.pay || +form.high < +form.pay)
              ? "Enter a starting pay no higher than the maximum."
              : form.upper && (!+form.hours || +form.upper < +form.hours)
                ? "Check the hours range."
                : skill.trim()
                  ? "Add or clear the skill you typed."
                  : "";
        if (invalid) {
          warn(invalid);
          return;
        }
        submit(jobFromPost(form, initial?.id || "my-" + crypto.randomUUID()));
      }}
    >
      <Back
        go={() => {
          if (initial) back();
          else {
            update(null);
            warn("");
            setSkill("");
            top();
          }
        }}
        text={initial ? "Back to role" : "Edit pasted text"}
      />
      <h2 ref={start} tabIndex={-1}>
        {initial ? "Update your listing" : "Review the details"}
      </h2>
      <p className="small">
        {form.fees || form.codes
          ? "Check the warning against the original post. Afterclass can’t verify this employer."
          : "No warning triggered for fees, deposits, OTPs or PINs. This doesn’t guarantee the offer is safe. Verify the employer independently."}
      </p>
      <Caution job={form} />
      <div className="post-summary">
        <div>
          <span>
            <Wallet size={17} />
            {feeText}
          </span>
          <span>
            <Clock3 size={17} />
            {hoursText(form)}
          </span>
        </div>
        <p>{timeAdvice(form, profile)}</p>
        {!!profile?.skills?.length && !!form.skills.length && (
          <p>
            {matched.length} of {form.skills.length} skills on your profile
            {matched.length ? " · " + matched.join(", ") : ""}
          </p>
        )}
      </div>
      <label>
        Role title
        <input
          {...field("title")}
          maxLength={90}
          required
          placeholder="e.g. Content writer"
        />
      </label>
      <div className="pair">
        <label>
          Company
          <input {...field("company")} maxLength={75} placeholder="If known" />
        </label>
        <label>
          Work type
          <select {...field("type")}>
            {[...types, "Other"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Location or work mode
        <input
          {...field("city")}
          maxLength={60}
          placeholder="e.g. Baner, Pune or remote"
        />
      </label>
      <fieldset>
        <legend>Pay in rupees</legend>
        <div className="triple">
          <input
            type="number"
            {...field("pay")}
            min="1"
            max="10000000"
            placeholder="Amount"
            aria-label="Pay amount"
          />
          <input
            type="number"
            {...field("high")}
            min="1"
            max="10000000"
            placeholder="Max"
            aria-label="Maximum pay if range"
          />
          <select aria-label="Pay period" {...field("unit")}>
            <option value="month">/ month</option>
            <option value="hour">/ hour</option>
            <option value="project">/ project</option>
          </select>
        </div>
      </fieldset>
      <fieldset>
        <legend>Hours</legend>
        <div className="triple">
          <input
            type="number"
            {...field("hours")}
            min="0.5"
            step="0.5"
            max={
              form.period === "day"
                ? 24
                : form.period === "project"
                  ? 9999
                  : 168
            }
            placeholder="Hours"
            aria-label="Hours required"
          />
          <input
            type="number"
            {...field("upper")}
            min="0.5"
            step="0.5"
            max={
              form.period === "day"
                ? 24
                : form.period === "project"
                  ? 9999
                  : 168
            }
            placeholder="Max"
            aria-label="Maximum hours if range"
          />
          <select aria-label="Work period" {...field("period")}>
            <option value="week">/ week</option>
            <option value="day">/ day</option>
            <option value="project">/ project</option>
          </select>
        </div>
      </fieldset>
      <p className="small">
        Use Max only for a range. Leave unknown amounts blank.
      </p>
      <fieldset>
        <legend>Skills mentioned</legend>
        <div className="choices labeled">
          {form.skills.map((s) => (
            <button
              type="button"
              key={s}
              aria-label={"Remove " + s}
              onClick={() =>
                patch({ skills: form.skills.filter((x) => x !== s) })
              }
            >
              {s}
              <X size={14} />
            </button>
          ))}
        </div>
        {form.skills.length < 16 && (
          <div className="add-skill">
            <input
              aria-label="New skill"
              value={skill}
              maxLength={32}
              placeholder="Add another skill"
              onChange={(e) => {
                setSkill(e.target.value);
                warn("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSkill();
                }
              }}
            />
            <button type="button" className="secondary" onClick={addSkill}>
              <Plus size={16} />
              Add
            </button>
          </div>
        )}
      </fieldset>
      <label>
        Original link (optional)
        <input
          type="url"
          {...field("url")}
          maxLength={1200}
          placeholder="https://…"
        />
      </label>
      <p className="small">
        Use a public job link. Leave private invites and personal details out.
      </p>
      {problem && (
        <p className="warning" role="alert">
          {problem}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={!ready}>
          <Check size={17} />
          {initial ? "Save changes" : "Save to shortlist"}
        </button>
      </div>
    </form>
  );
}

export function MessageDraft({ role, profile, stage, back }) {
  const [kind, select] = useState(stage === "Applied" ? "Follow up" : "Apply");
  const [skills, tick] = useState(() =>
    role.skills.filter((s) => profile?.skills?.includes(s)).slice(0, 4),
  );
  const [proof, write] = useState(""),
    [portfolio, link] = useState("");
  const [edited, edit] = useState(null),
    [copied, confirm] = useState("");
  const preview = useRef(null);
  const auto = buildMessage(role, profile, kind, skills, proof, portfolio);
  const message = edited ?? auto;
  const options =
    role.type === "Government"
      ? ["Apply", "Follow up"]
      : ["Apply", "Ask about hours", "Follow up"];
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      confirm("Copied to clipboard.");
    } catch {
      preview.current.focus();
      preview.current.select();
      confirm("Text selected. Use Copy on your device.");
    }
  }
  return (
    <div className="composer">
      <Back go={back} />
      <RoleLabel role={role} />
      <fieldset disabled={edited !== null} onChange={() => confirm("")}>
        <legend>What do you want to say?</legend>
        <div className="choices">
          {options.map((k) => (
            <button
              key={k}
              aria-pressed={k === kind}
              onClick={() => {
                select(k);
                confirm("");
              }}
            >
              {k === "Apply" && role.type === "Freelance"
                ? "Pitch"
                : k === "Apply" && role.type === "Government"
                  ? "Ask about eligibility"
                  : k === "Ask about hours" && role.type === "Freelance"
                    ? "Ask about delivery"
                    : k}
            </button>
          ))}
        </div>
        {!!role.skills.length &&
          kind !== "Follow up" &&
          role.type !== "Government" && (
            <>
              <p className="small">Choose only skills you can show.</p>
              <div className="choices">
                {role.skills.map((s) => (
                  <button
                    key={s}
                    aria-pressed={skills.includes(s)}
                    onClick={() => {
                      confirm("");
                      tick(
                        skills.includes(s)
                          ? skills.filter((x) => x !== s)
                          : [...skills, s],
                      );
                    }}
                  >
                    {skills.includes(s) && <Check size={14} />}
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
        <label>
          One real example of your work
          <textarea
            rows="2"
            maxLength={400}
            value={proof}
            onChange={(e) => write(e.target.value)}
            placeholder={
              {
                web: "I built a booking page for our college fest.",
                video: "I edited a 30-second teaser for our campus film club.",
                design: "I designed the posters for our annual festival.",
                teach: "I tutored two students in fractions and algebra.",
                writing: "I wrote a feature for the campus magazine.",
                marketing: "I managed our club’s Instagram during fest week.",
                data: "I analysed attendance for our last three events.",
              }[role.path] || "What did you build, organise or improve?"
            }
          />
        </label>
        <label>
          Portfolio or project link
          <input
            placeholder="https://…"
            maxLength={500}
            value={portfolio}
            onChange={(e) => link(e.target.value)}
          />
        </label>
      </fieldset>
      <div className="tool-line">
        <label htmlFor="message">Your message</label>
        {edited !== null ? (
          <button
            className="text"
            onClick={() => {
              edit(null);
              confirm("");
            }}
          >
            <Undo2 size={14} />
            Reset edits
          </button>
        ) : (
          <span className="small">Editable</span>
        )}
      </div>
      <textarea
        id="message"
        rows="8"
        ref={preview}
        value={message}
        onChange={(e) => {
          edit(e.target.value);
          confirm("");
        }}
      />
      <p className="small">
        Review before sending. This draft stays in the dialog and is never sent
        automatically.
      </p>
      <div className="actions">
        <span className="small" role="status">
          {copied}
        </span>
        <button disabled={!message.trim()} className="primary" onClick={copy}>
          <Copy size={17} />
          Copy message
        </button>
      </div>
    </div>
  );
}

export function ReminderForm({
  role,
  stage,
  value,
  save,
  back,
  error,
  saved,
  ready,
}) {
  const [form, set] = useState(() => value || nextReminder(role, stage));
  const [editing, edit] = useState(!value);
  const [problem, warn] = useState("");
  const today = indiaDate();
  const late =
    role.via === "Unstop" &&
    role.until &&
    form.kind === "Apply" &&
    form.at.slice(0, 10) >= role.until;
  const expired = value && value.at <= clockIST();
  const event = value && calendarEvent(role, value);
  function download() {
    const url = URL.createObjectURL(
      new Blob([event.ics], { type: "text/calendar;charset=utf-8" }),
    );
    const el = document.createElement("a");
    el.href = url;
    el.download = "afterclass-reminder.ics";
    document.body.appendChild(el);
    el.click();
    el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  const patch = (changes) => {
    warn("");
    set({ ...form, ...changes });
  };
  return (
    <>
      <Back go={back} />
      <RoleLabel role={role} />
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      {!editing && value ? (
        <>
          <div className="sheet-hero due-hero">
            <Bell size={23} />
            <h2>
              {value.kind} · {readable(value.at)} IST
            </h2>
            <p role="status">
              {expired
                ? "This reminder is due. Mark it done or choose a new time."
                : "On your shortlist. For a notification, add it to your calendar and check the alert settings."}
            </p>
          </div>
          {!expired && (
            <>
              <a
                className="primary full"
                href={event.google}
                target="_blank"
                rel="noopener noreferrer"
              >
                <CalendarPlus size={18} />
                Add to Google Calendar
              </a>
              <button className="secondary full" onClick={download}>
                <Download size={17} />
                Download calendar file (.ics)
              </button>
              <p className="small">
                Calendar exports include the job title, company and listing
                link. Future changes here won’t update an exported event.
              </p>
            </>
          )}
          <div className="tool-line">
            <button className="text" onClick={() => edit(true)}>
              <PencilLine size={15} />
              Change reminder
            </button>
            <button
              className="text"
              onClick={() => {
                save(null);
                back();
              }}
            >
              {expired ? "Mark done" : "Remove reminder"}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (form.at <= clockIST()) {
              warn("Choose a time in the future.");
              return;
            }
            if (late) {
              warn("Choose a time before applications close.");
              return;
            }
            save(form);
            edit(false);
          }}
        >
          <label>
            Remind me to
            <select
              value={form.kind}
              onChange={(e) => patch({ kind: e.target.value })}
            >
              {[
                "Apply",
                "Follow up",
                "Prepare for interview",
                "Review offer",
                "Check eligibility",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <div className="choices">
            {[
              ["Today", 0],
              ["Tomorrow", 1],
              ["In 3 days", 3],
              ["Next week", 7],
            ].map(([label, days]) => (
              <button
                type="button"
                key={label}
                aria-pressed={form.at.slice(0, 10) === dayAfter(today, days)}
                onClick={() =>
                  patch({
                    at:
                      dayAfter(today, days) +
                      "T" +
                      (form.at.slice(11) || "18:00"),
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
          <label>
            Date and time (IST)
            <input
              type="datetime-local"
              value={form.at}
              required
              min={today + "T00:00"}
              max="2099-12-31T23:59"
              onChange={(e) => patch({ at: e.target.value })}
            />
          </label>
          {late && (
            <p className="warning">
              Applications close before this date. Choose{" "}
              {dayAfter(role.until, -1)} or earlier.
            </p>
          )}
          <p className="small">
            {saved
              ? "Your reminder will appear in Saved."
              : "This also adds the role to Saved."}{" "}
            Export it to your calendar for a phone alert.
          </p>
          {problem && !late && (
            <p className="warning" role="alert">
              {problem}
            </p>
          )}
          <div className="actions">
            <button className="primary" disabled={!ready || !!late}>
              <CalendarDays size={18} />
              Save reminder
            </button>
          </div>
        </form>
      )}
    </>
  );
}

export function Earnings({ role, profile, back }) {
  const project = role.unit === "project";
  const [hours, h] = useState(String(defaultHours(role))),
    [extra, add] = useState(""),
    [fees, fee] = useState(""),
    [cost, travel] = useState("");
  const period = project ? "project" : "week";
  const calc = earnings(role, +hours, +extra, +fees, +cost);
  const invalid =
    !Number.isFinite(calc.total) ||
    !Number.isFinite(calc.hourly) ||
    +hours <= 0 ||
    +extra < 0 ||
    +fees < 0 ||
    +fees > 100 ||
    +cost < 0 ||
    (!project && +hours + +extra > 168);
  const cap = { "Under 10": 9, "10–20": 20, "20–30": 30 }[profile?.hours];
  return (
    <div className="worth">
      <Back go={back} />
      <RoleLabel role={role} />
      <p>
        Starting with {cash(role.pay)} per {role.unit}. Adjust the example to
        match your actual schedule.
      </p>
      <div className="pair">
        <label>
          Work hrs / {period}
          <input
            type="number"
            min="0"
            step="0.5"
            value={hours}
            onChange={(e) => h(e.target.value)}
          />
        </label>
        <label>
          Extra hrs / {period}
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="0"
            value={extra}
            onChange={(e) => add(e.target.value)}
          />
        </label>
      </div>
      <p className="small">
        Include unpaid travel, preparation and revisions in extra hours.
      </p>
      <div className="pair">
        <label>
          Platform fee (%)
          <input
            type="number"
            min="0"
            max="100"
            placeholder="0"
            value={fees}
            onChange={(e) => fee(e.target.value)}
          />
        </label>
        <label>
          Costs / {project ? "project" : "month"} (₹)
          <input
            type="number"
            min="0"
            placeholder="0"
            value={cost}
            onChange={(e) => travel(e.target.value)}
          />
        </label>
      </div>
      {invalid ? (
        <p className="warning">
          Use positive work hours, non-negative expenses and a fee between 0%
          and 100%. Check the total hours.
        </p>
      ) : (
        <div className="post-summary value" aria-live="polite">
          <h2>{cash(calc.hourly)} per hour</h2>
          <p>
            {cash(calc.total)} per {project ? "project" : "month"} after costs ·{" "}
            {Math.round((+hours + +extra) * 100) / 100} hours per {period}{" "}
            including unpaid time.
          </p>
          {!project && cap && +hours + +extra > cap && (
            <p>
              <strong>Over your time budget.</strong> You selected{" "}
              {profile.hours.toLowerCase()} hours per week.
            </p>
          )}
        </div>
      )}
      <p className="small">
        Estimated before tax. Monthly estimates use 52 weeks ÷ 12 months. A
        fixed stipend or project fee stays the same when hours change.
      </p>
    </div>
  );
}
