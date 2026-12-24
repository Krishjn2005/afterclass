import * as Sentry from "@sentry/nextjs";
import { errorOptions } from "./app/telemetry";
Sentry.init(errorOptions);
