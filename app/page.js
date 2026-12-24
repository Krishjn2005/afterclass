import { submissionsEnabled } from "./admin-auth";
import Portal from "./portal";
import { indiaDate } from "./data";
import { projectChecks } from "./projects";

export const dynamic = "force-dynamic";
export default async function Home() {
  const checks = await projectChecks();
  return (
    <Portal
      acceptRoles={submissionsEnabled()}
      initial={indiaDate()}
      initialChecks={checks}
    />
  );
}
