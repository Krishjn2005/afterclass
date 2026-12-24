import { test } from "node:test";
import assert from "node:assert/strict";
import { pageOnly, scrubError } from "../app/telemetry.js";
test("page counts ignore query strings, fragments and custom events", () => {
  assert.deepEqual(
    pageOnly({
      type: "pageview",
      url: "https://afterclass.test/?private=private#private",
    }),
    { type: "pageview", url: "https://afterclass.test/" },
  );
  assert.equal(
    pageOnly({ type: "event", url: "https://afterclass.test/" }),
    null,
  );
});
test("error events omit messages, URL parameters, users, cookies and request data", () => {
  const event = scrubError({
    request: { data: "private" },
    user: { id: "private" },
    breadcrumbs: ["private"],
    exception: {
      values: [
        {
          type: "TypeError",
          value: "private",
          stacktrace: {
            frames: [
              {
                filename: "https://private/script.js?q=private",
                vars: { x: "private" },
                lineno: 20,
              },
            ],
          },
        },
      ],
    },
  });
  assert.equal(event.exception.values[0].stacktrace.frames[0].lineno, 20);
  assert.doesNotMatch(JSON.stringify(event), /private/);
  assert.equal(scrubError({ message: "private" }), null);
});
import { POST } from "../app/api/view-on/route.js";
test("view-on events are opt-in, limited to source groups and exclude arbitrary fields", async (t) => {
  const log = t.mock.method(console, "info", () => {});
  const send = (kind) =>
    POST(
      new Request("https://afterclass.test/api/view-on", {
        method: "POST",
        headers: {
          Origin: "https://afterclass.test",
          "X-Afterclass": "click",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ kind, url: "private" }),
      }),
    );
  delete process.env.ANALYTICS_ENABLED;
  assert.equal((await send("feed")).status, 404);
  process.env.ANALYTICS_ENABLED = "true";
  assert.equal((await send("catalogue")).status, 204);
  assert.equal((await send("private")).status, 400);
  assert.equal(log.mock.callCount(), 1);
  assert.deepEqual(JSON.parse(log.mock.calls[0].arguments[0]), {
    event: "view_on",
    kind: "catalogue",
  });
});
