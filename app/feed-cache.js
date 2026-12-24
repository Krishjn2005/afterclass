import { get, put } from "@vercel/blob";
import { boards, load } from "./employer-feeds.js";
import { indiaDate } from "./data.js";
export const interval = 6 * 60 * 60 * 1000;
const path =
  "afterclass-feed-cache/v1/" +
  (process.env.VERCEL_ENV === "production" ? "production" : "preview") +
  ".json";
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
async function restore() {
  const file = await get(path, { access: "private", useCache: false });
  if (!file) return {};
  const state = await new Response(file.stream).json();
  return { state, etag: file.blob.etag };
}

export function makeCache(sources, fetcher, now = Date.now, persist = durable) {
  let state = {},
    pending;
  async function refresh() {
    let etag;
    if (persist()) {
      const previous = await bounded(restore()).catch(() => null);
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
        if (prior?.until > now()) return;
        try {
          const fresh = await fetcher(source);
          state[id] = {
            ...fresh,
            ok: true,
            checked: now(),
            until: now() + interval,
          };
        } catch {
          state[id] = {
            jobs: prior?.jobs || [],
            fetchedAt: prior?.fetchedAt || null,
            ok: false,
            checked: now(),
            until: now() + 10 * 60000,
          };
        }
      }),
    );
    if (persist()) {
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
    const distinct = new Map(),
      ids = new Set();
    const summary = sources.map(([name, , id]) => {
      const { jobs, ok, fetchedAt } = state[id];
      for (const row of jobs) {
        if ((row.deadlineDay && row.deadlineDay < today) || ids.has(row.id))
          continue;
        const url = new URL(row.url);
        url.hash = "";
        for (const k of [...url.searchParams.keys()])
          if (/^utm_|^(gh_src|ref|source)$/i.test(k))
            url.searchParams.delete(k);
        const key = url.href.replace(/\/$/, "");
        if (distinct.has(key)) continue;
        distinct.set(key, row);
        ids.add(row.id);
      }
      return { name, ok, fetchedAt };
    });
    return {
      jobs: [...distinct.values()],
      boards: summary.filter((b) => b.ok).length,
      sources: summary,
      nextRefreshAt: Math.min(...sources.map((s) => state[s[2]].until)),
    };
  };
}
export const openings = makeCache(boards, load);
