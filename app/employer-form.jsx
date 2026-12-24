"use client";
import { useState } from "react";
import { paths, indiaDate } from "./data";
export default function EmployerForm() {
  const [state, set] = useState("");
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    set("sending");
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Afterclass": "submit",
        },
        body: JSON.stringify(data),
      });
      if (res.ok) set("pending");
      else if (res.status === 429)
        set("Submission limit reached. Try again in an hour.");
      else if (res.status === 400)
        set(
          "Check the date, skills and direct employer URL. Shortened links and third-party boards aren’t accepted.",
        );
      else throw Error();
    } catch {
      set("Couldn’t submit. Check for a duplicate link or try again later.");
    }
  }
  if (state === "pending")
    return (
      <p role="status">
        Submitted for review. Your role stays private until the owner approves
        it.
      </p>
    );
  return (
    <form className="post-check" onSubmit={submit}>
      <h2>Hire a student</h2>
      <p>
        Submit a role open to students in India. Use public information only.
      </p>
      <label>
        Role title
        <input required name="title" maxLength={100} />
      </label>
      <label>
        Company
        <input required name="company" maxLength={90} />
      </label>
      <label>
        City or Remote
        <input required name="city" maxLength={60} />
      </label>
      <label>
        Work type
        <select name="type">
          <option>Internship</option>
          <option>Freelance</option>
          <option>Part-time</option>
        </select>
      </label>
      <label>
        Learning area
        <select name="path">
          {Object.values(paths).map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Skills, separated by commas
        <input required name="skills" maxLength={200} />
      </label>
      <div className="pair">
        <label>
          Pay in ₹ (optional)
          <input name="pay" type="number" min={1} max={999999999} />
        </label>
        <label>
          Per
          <select name="unit">
            <option>month</option>
            <option>hour</option>
            <option>project</option>
          </select>
        </label>
      </div>
      <label>
        Final application day in IST
        <input required type="date" name="deadline" min={indiaDate()} />
      </label>
      <label>
        Application link
        <input
          required
          type="url"
          name="url"
          maxLength={800}
          placeholder="https://"
        />
      </label>
      <label>
        Description and requirements
        <textarea
          required
          name="body"
          minLength={60}
          maxLength={3000}
          rows={5}
          placeholder="Include hours, duration and eligibility (60 characters minimum)."
        />
      </label>
      <input
        hidden
        tabIndex={-1}
        autoComplete="off"
        name="trap"
        aria-hidden="true"
      />
      <label className="check">
        <input type="checkbox" required name="consent" value="yes" />
        I’m authorised to submit this role for review and publication.
      </label>
      {state && state !== "sending" && (
        <p role="alert" className="warning">
          {state}
        </p>
      )}
      <button className="primary full" disabled={state === "sending"}>
        {state === "sending" ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}
