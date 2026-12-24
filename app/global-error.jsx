"use client";
import { useEffect } from "react";
export default function GlobalError({ error, reset }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN)
      import("@sentry/nextjs")
        .then(({ captureException }) => captureException(error))
        .catch(() => {});
  }, [error]);
  return (
    <html lang="en-IN">
      <body
        style={{ fontFamily: "system-ui", color: "#363453", padding: "8vw" }}
      >
        <strong>Afterclass</strong>
        <h1>We couldn’t load this page.</h1>
        <button
          onClick={reset}
          style={{
            border: 0,
            borderRadius: 12,
            padding: "14px 22px",
            color: "white",
            background: "#6145d8",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
