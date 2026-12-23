import { current, indiaDate, roles } from "./data.js";

// Never fetch links supplied by a student. Keep requester data and the client's
// private details out of the response. Only the catalogue and availability matter.
export async function projectState(projectId) {
  try {
    const res = await fetch(
      "https://www.freelancer.com/api/projects/0.1/projects/" + projectId + "/",
      {
        next: { revalidate: 900 },
        signal: AbortSignal.timeout(2200),
        headers: { Accept: "application/json" },
      },
    );
    if (res.status === 404 || res.status === 410) return "unavailable";
    if (!res.ok) return "unknown";
    const { result: p, status } = await res.json();
    if (status !== "success" || p?.id !== projectId) return "unknown";
    if (p.deleted || p.nonpublic || p.hireme) return "unavailable";
    if (!p.status || !p.frontend_project_status) return "unknown";
    return p.status === "active" && p.frontend_project_status === "open"
      ? "open"
      : "unavailable";
  } catch {
    return "unknown";
  }
}
export async function projectChecks(date = indiaDate()) {
  const projects = roles.filter((r) => r.projectId && current(r, date));
  const results = await Promise.all(
    projects.map(async (r) => [r.id, await projectState(r.projectId)]),
  );
  return Object.fromEntries(results);
}
