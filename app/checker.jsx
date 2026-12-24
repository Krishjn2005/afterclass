"use client";
import { useState, useRef, useEffect } from "react";
import { ShieldAlert, ImagePlus, ArrowRight } from "lucide-react";
import { assess } from "./risk";
import { parsePost, hoursText } from "./student-tools";

async function recognize(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 6 * 1024 * 1024
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  const pixels = bitmap.width * bitmap.height;
  bitmap.close();
  if (pixels > 12000000) throw Error();
  const { createWorker } = await import("tesseract.js");
  const root = location.origin + "/ocr";
  const worker = await createWorker("eng", 1, {
    workerPath: root + "/worker.min.js",
    corePath: root + "/tesseract-core-lstm.wasm.js",
    langPath: root,
    cacheMethod: "none",
    workerBlobURL: false,
  });
  try {
    return (await worker.recognize(file)).data.text.trim();
  } finally {
    await worker.terminate();
  }
}
export function Checker() {
  const [text, change] = useState(""),
    [busy, work] = useState(""),
    [result, show] = useState(null),
    [error, warn] = useState("");
  const box = useRef(),
    summary = useRef();
  useEffect(() => {
    if (result) summary.current?.focus();
  }, [result]);
  function edit(value) {
    change(value);
    show(null);
    warn("");
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    work("Reading screenshot on this device…");
    warn("");
    show(null);
    try {
      const raw = await recognize(file);
      if (!raw) throw Error();
      const next = [text, raw].filter(Boolean).join("\n");
      if (next.length > 12000) {
        warn(
          "That image contains too much text. Crop it or paste a shorter excerpt.",
        );
        return;
      }
      edit(next);
      box.current.focus();
    } catch {
      warn(
        "Couldn’t read the screenshot. Use a clear PNG, JPG or WebP up to 6 MB and 12 megapixels, or paste the text.",
      );
    } finally {
      work("");
    }
  }
  async function run(e) {
    e.preventDefault();
    const value = text.trim();
    show(null);
    warn("");
    if (!value) return warn("Enter a public job URL or the job description.");
    if (!/^https?:\/\/\S+$/i.test(value)) {
      if (/^\w+:\/\/\S+$|^www\.\S+$/i.test(value))
        return warn("Use an http:// or https:// link.");
      if (value.length < 12)
        return warn("Paste a longer description to check.");
      show({ ...assess(value), details: parsePost(value) });
      return;
    }
    const local = assess(value);
    work("Checking the link…");
    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Afterclass": "check",
        },
        body: JSON.stringify({ url: value }),
        signal: AbortSignal.timeout(7500),
      });
      const report = await response.json();
      if (response.status === 429) {
        warn(report.error);
        return;
      }
      if (!response.ok || !report.read) {
        warn(
          "We couldn’t read this page. Paste the job description instead. LinkedIn, sign-in pages and unsupported sites are skipped.",
        );
        if (report.reasons?.length) show(report);
        else if (local.reasons.length) show(local);
      } else show(report);
    } catch {
      warn("Couldn’t read this link. Paste the description to check it here.");
    } finally {
      work("");
    }
  }
  return (
    <form className="post-check" onSubmit={run}>
      <div className="sheet-hero">
        <ShieldAlert size={24} />
        <h2>Any red flags?</h2>
        <p>
          Check for payment demands, pressure tactics or requests for sensitive
          details. A keyword check can miss scams.
        </p>
      </div>
      <label htmlFor="raw-post">Job link or description</label>
      <textarea
        ref={box}
        id="raw-post"
        rows={5}
        placeholder="Paste a public job URL or the job description…"
        value={text}
        maxLength={12000}
        onChange={(e) => edit(e.target.value)}
        readOnly={!!busy}
        autoComplete="off"
      />
      <div className="tool-line">
        <label className="text upload">
          <ImagePlus size={17} /> Upload screenshot
          <input
            type="file"
            aria-label="Upload screenshot"
            accept="image/png,image/jpeg,image/webp"
            disabled={!!busy}
            onChange={upload}
          />
        </label>
        {text && (
          <button
            type="button"
            className="text"
            disabled={!!busy}
            onClick={() => edit("")}
          >
            Clear
          </button>
        )}
      </div>
      <p className="small">
        Text and screenshots stay on this device. Review the extracted English
        text before checking. Only a standalone URL goes to our server. Checks
        aren’t saved.
      </p>
      <button className="primary full" disabled={!!busy}>
        {busy || "Check this post"} <ArrowRight size={16} />
      </button>
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className="post-summary" tabIndex={-1} ref={summary}>
          <h3>{result.level}</h3>
          {result.reasons.length ? (
            <ul>
              {result.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : (
            <p>
              None of the patterns we check appeared. Confirm the offer with the
              employer before sharing details.
            </p>
          )}
          {result.details?.pay > 0 && (
            <p>
              Advertised starting pay · ₹
              {result.details.pay.toLocaleString("en-IN")} /{" "}
              {result.details.unit}
            </p>
          )}
          {result.details?.hours > 0 && <p>{hoursText(result.details)}</p>}
          {!!result.details?.skills.length && (
            <p>Skills mentioned · {result.details.skills.join(", ")}</p>
          )}
          {!result.ageKnown && (
            <p className="small">
              Domain age wasn’t checked. Registration dates are only available
              for some .com and .net links.
            </p>
          )}
        </div>
      )}
    </form>
  );
}
