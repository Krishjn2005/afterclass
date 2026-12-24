import * as Sentry from "@sentry/nextjs";
import { errorOptions } from "./app/telemetry";
if (process.env.NEXT_PUBLIC_SENTRY_DSN) Sentry.init(errorOptions);
