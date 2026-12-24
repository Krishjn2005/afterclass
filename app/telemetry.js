export function pageOnly(event) {
  if (event.type !== "pageview") return null;
  const url = new URL(event.url);
  if (url.pathname !== "/") return null;
  return { type: event.type, url: url.origin + "/" };
}

// Only keep error types and code locations. Never forward raw error messages,
// requests, breadcrumbs, form values, profile data or URLs with query strings.
export function scrubError(event) {
  const values = event.exception?.values;
  if (!values?.length) return null;
  const { event_id, timestamp, platform, release, environment } = event;
  return {
    event_id,
    timestamp,
    platform,
    release,
    environment,
    level: "error",
    exception: {
      values: values.map(({ type, stacktrace }) => ({
        type: /^[A-Za-z]{0,40}Error$/.test(type) ? type : "Error",
        stacktrace: stacktrace?.frames
          ? {
              frames: stacktrace.frames.map(
                ({ filename, lineno, colno, in_app }) => {
                  const file = filename?.split(/[?#]/)[0].split("/").pop();
                  return {
                    filename: /^[\w.-]+\.(?:js|mjs|cjs|jsx)$/.test(file)
                      ? file
                      : "unknown",
                    lineno,
                    colno,
                    in_app,
                  };
                },
              ),
            }
          : undefined,
      })),
    },
  };
}
export const errorOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  sendDefaultPii: false,
  maxBreadcrumbs: 0,
  sendClientReports: false,
  beforeSend: scrubError,
};
