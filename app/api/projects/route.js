import { projectChecks } from "../../projects.js";

export async function GET() {
  return Response.json(await projectChecks(), {
    headers: { "Cache-Control": "no-store" },
  });
}
