// The public Lever endpoint can take several seconds longer than the other providers.
// These are fixed groups. Visitors cannot select an arbitrary board or URL.
export const groupFor = (source) =>
  source[1] === "lever" ? "lever" : "general";
export const timeoutFor = (group) => (group === "lever" ? 12000 : 4500);
export function mergeFeeds(...groups) {
  const ready = groups.filter((g) => g && g.boards !== null);
  if (!ready.length) return { boards: null, jobs: [], sources: [] };
  const jobs = [],
    ids = new Set(),
    urls = new Set();
  for (const row of ready.flatMap((g) => g.jobs)) {
    if (ids.has(row.id)) continue;
    const url = new URL(row.url);
    url.hash = "";
    for (const k of [...url.searchParams.keys()])
      if (/^utm_|^(gh_src|ref|source)$/i.test(k)) url.searchParams.delete(k);
    const key = url.href.replace(/\/$/, "");
    if (urls.has(key)) continue;
    urls.add(key);
    ids.add(row.id);
    jobs.push(row);
  }
  return {
    jobs,
    boards: ready.reduce((total, g) => total + g.boards, 0),
    sources: ready.flatMap((g) =>
      g.sources?.length
        ? g.sources
        : g.boards
          ? []
          : [{ name: "some employers", ok: false }],
    ),
    nextRefreshAt: Math.min(...ready.map((g) => g.nextRefreshAt || 0)),
  };
}
