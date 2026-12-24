"use client";
import { Analytics } from "@vercel/analytics/next";
import { pageOnly } from "./telemetry";
export default function Traffic() {
  return <Analytics beforeSend={pageOnly} />;
}
