import { get, put } from "@vercel/blob";
import { boards, load } from "./employer-feeds.js";
import { indiaDate } from "./data.js";
import { groupFor, mergeFeeds } from "./feed-groups.js";
export const interval = 6 * 60 * 60 * 1000;
const prefix =
  "afterclass-feed-cache/v1/" +
  (process.env.VERCEL_ENV === "production" ? "production" : "preview") +
  "/";
const durable = () =>
  !!process.env.BLOB_READ_WRITE_TOKEN && !!process.env.VERCEL_ENV;
function bounded(work, ms = 900) {
  let timer;
  return Promise.race([
    work,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Cache timeout")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
async function restore(path) {
  const file = await get(path, { access: "private", useCache: false });
  if (!file) return {};
  const state = await new Response(file.stream).json();
  return { state, etag: file.blob.etag };
}

export function makeCache(
  sources,
  fetcher,
  now = Date.now,
  persist = durable,
  group = "general",
) {
  const path = prefix + group + ".json";
  // Older Lever snapshots lacked structured pay. Keep them as fallback until a successful read.
  const schema = group === "lever" ? 2 : 1;
  let state = {},
    pending;
  async function refresh() {
    let etag,
      dirty = false;
    if (persist()) {
      const previous = await bounded(restore(path)).catch(() => null);
      if (previous) {
        etag = previous.etag;
        for (const [key, entry] of Object.entries(previous.state || {})) {
          if (!state[key] || entry.checked > state[key].checked)
            state[key] = entry;
        }
      }
    }
    await Promise.all(
      sources.map(async (source) => {
        const id = source[2],
          prior = state[id];
        if (prior?.until > now() && (prior.schema ?? 1) === schema) return;
        dirty = true;
        try {
          const fresh = await fetcher(source);
          state[id] = {
            ...fresh,
            schema,
            ok: true,
            checked: now(),
            until: now() + interval,
          };
        } catch {
          state[id] = {
            schema,
            jobs: prior?.jobs || [],
            fetchedAt: prior?.fetchedAt || null,
            ok: false,
            checked: now(),
            until: now() + 10 * 60000,
          };
        }
      }),
    );
    if (dirty && persist()) {
      // A conflicting refresh must never overwrite a newer snapshot.
      await bounded(
        put(path, JSON.stringify(state), {
          access: "private",
          contentType: "application/json",
          addRandomSuffix: false,
          ...(etag ? { ifMatch: etag } : {}),
        }),
      ).catch(() => {});
    }
  }
  return async function openings() {
    if (sources.some((s) => !state[s[2]] || state[s[2]].until <= now())) {
      pending ??= refresh().finally(() => {
        pending = null;
      });
      await pending;
    }
    const today = indiaDate(new Date(now()));
    const summary = sources.map(([name, , id]) => {
      const { ok, fetchedAt } = state[id];
      return { name, ok, fetchedAt };
    });
    return mergeFeeds({
      jobs: sources
        .flatMap((s) => state[s[2]].jobs)
        .filter((row) => !row.deadlineDay || row.deadlineDay >= today),
      boards: summary.filter((b) => b.ok).length,
      sources: summary,
      nextRefreshAt: Math.min(...sources.map((s) => state[s[2]].until)),
    });
  };
}
const grouped = (group) =>
  makeCache(
    boards.filter((s) => groupFor(s) === group),
    load,
    Date.now,
    durable,
    group,
  );
const general = grouped("general"),
  lever = grouped("lever");
export async function openings(group) {
  if (group === "general") return general();
  if (group === "lever") return lever();
  return mergeFeeds(...(await Promise.all([general(), lever()])));
}
