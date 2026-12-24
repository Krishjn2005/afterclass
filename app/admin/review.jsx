"use client";
import { useState } from "react";
import { deadlineLabel } from "../listings";
import { indiaDate } from "../data";
export default function Review({ entries }) {
  const [rows, update] = useState(entries),
    [busy, set] = useState(false),
    [error, warn] = useState("");
  async function decide(key, action) {
    set(true);
    warn("");
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Afterclass": "review",
        },
        body: JSON.stringify({ key, action }),
      });
      if (!res.ok) throw Error();
      update((old) => old.filter((x) => x.key !== key));
    } catch {
      warn("Couldn’t record this decision. Refresh and check your sign-in.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      {!rows.length && <p>No roles awaiting approval.</p>}
      {rows.map(({ role: r, key, risk }) => (
        <section className="box moderation" key={key}>
          <h2>{r.title}</h2>
          <p>
            {r.company} · {r.city} · {r.type} ·{" "}
            {r.pay ? "₹" + r.pay + " / " + r.unit : r.unit}
          </p>
          <p>{r.body}</p>
          <p>
            {r.skills.join(", ")} · {deadlineLabel(r, indiaDate())}
          </p>
          <a
            className="text"
            href={r.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            {r.url}
          </a>
          <p>
            <strong>{risk.level}</strong>
          </p>
          {risk.reasons.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <div className="choices">
            <button disabled={busy} onClick={() => decide(key, "reject")}>
              Reject
            </button>
            <button
              disabled={busy || r.deadlineDay < indiaDate()}
              onClick={() => decide(key, "approve")}
            >
              Approve and publish
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
