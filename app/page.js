import { submissionsEnabled } from "./admin-auth";
import Portal from "./portal";
import { indiaDate } from "./data";
import { projectChecks } from "./projects";

export const dynamic = "force-dynamic";
export default async function Home() {
  const reportAddress = process.env.REPORT_EMAIL?.trim() || "";
  const checks = await projectChecks();
  return (
    <Portal
      analytics={process.env.ANALYTICS_ENABLED === "true"}
      reportAddress={reportAddress}
      acceptRoles={submissionsEnabled()}
      initial={indiaDate()}
      initialChecks={checks}
    />
  );
}
