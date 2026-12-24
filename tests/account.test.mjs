import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { SignJWT } from "jose";

test("student reads, saves and deletions stay with the signed-in account across tab changes", async (t) => {
  const secret = randomBytes(48).toString("base64url");
  process.env.SESSION_SECRET = secret;
  process.env.BLOB_READ_WRITE_TOKEN = "test-only";
  const origin = "https://afterclass.test";
  let cookie;
  const storage = new Map();
  t.mock.module("next/headers.js", {
    namedExports: { cookies: async () => ({ get: () => ({ value: cookie }) }) },
  });
  t.mock.module("@vercel/blob", {
    namedExports: {
      get: async (path, opts) => {
        assert.equal(opts.access, "private");
        assert.equal(opts.useCache, false);
        return storage.has(path)
          ? { stream: storage.get(path), blob: { etag: "test" } }
          : null;
      },
      put: async (path, body, opts) => {
        assert.equal(opts.access, "private");
        storage.set(path, body);
      },
      del: async (path) => storage.delete(path),
    },
  });
  const { GET, PUT } = await import("../app/api/student/route.js");
  const login = async (sub) => {
    cookie = await new SignJWT({ sub })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("10m")
      .setIssuer("__Host-aclogin")
      .setAudience(origin)
      .sign(new TextEncoder().encode(secret));
  };
  const read = async () => {
    const r = await GET(new Request(origin + "/api/student"));
    assert.match(r.headers.get("cache-control"), /no-store/);
    return r.json();
  };
  const save = async (data, key, from = origin) =>
    (
      await PUT(
        new Request(origin + "/api/student", {
          method: "PUT",
          headers: {
            "X-Afterclass": "student",
            origin: from,
            "X-Afterclass-Sync": key,
          },
          body: JSON.stringify(data),
        }),
      )
    ).status;
  const data = { steps: ["web0"], saved: [], stages: {} };
  assert.equal(await save(data, ""), 401);
  const a = randomUUID(),
    b = "google-" + randomBytes(32).toString("hex");
  await login(a);
  const first = await read();
  assert.equal(await save(data, first.syncKey, "https://other.test"), 403);
  assert.equal(await save(data, first.syncKey), 200);
  assert.deepEqual((await read()).state, data);
  await login(b);
  const second = await read();
  assert.equal(second.state, null);
  assert.equal(await save(data, first.syncKey), 409);
  assert.equal(await save(null, first.syncKey), 409);
  assert.equal(await save({ ...data, steps: [] }, second.syncKey), 200);
  assert.equal(await save(null, second.syncKey), 200);
  assert.equal((await read()).state, null);
  await login(a);
  assert.deepEqual((await read()).state, data);
  assert.equal(storage.size, 1);
  cookie = undefined;
  assert.equal((await read()).state, undefined);
  assert.equal(await save(null, first.syncKey), 401);
});
