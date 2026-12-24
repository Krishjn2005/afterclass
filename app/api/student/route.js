import { cookies } from "next/headers.js";
import { get, put, del } from "@vercel/blob";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { googleIdentity } from "../../google-identity.js";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const enabled = () =>
  !!(process.env.SESSION_SECRET && process.env.BLOB_READ_WRITE_TOKEN);
const send = (o, status = 200) =>
  Response.json(o, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);
const base = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };
const auth = "__Host-aclogin",
  googlePending = "__Host-acgoogle",
  pending = "__Host-acchallenge";
async function sign(name, payload, ttl, origin) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(origin)
    .setIssuer(name)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttl)
    .sign(key());
  (await cookies()).set(name, token, { ...base, maxAge: ttl });
}
async function verify(name, origin) {
  const value = (await cookies()).get(name)?.value;
  if (!value || !enabled()) return null;
  try {
    return (
      await jwtVerify(value, key(), {
        issuer: name,
        audience: origin,
        algorithms: ["HS256"],
        requiredClaims: ["iat", "exp"],
      })
    ).payload;
  } catch {
    return null;
  }
}
const read = async (path) => {
  const item = await get(path, { access: "private", useCache: false });
  return item
    ? { data: await new Response(item.stream).json(), etag: item.blob.etag }
    : null;
};
const write = (path, data, opts = {}) =>
  put(path, JSON.stringify(data), {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json",
    ...opts,
  });
const same = (req) =>
  req.headers.get("origin") === new URL(req.url).origin &&
  req.headers.get("x-afterclass") === "student";
// Profile paths only accept identities issued by the two sign-in flows.
function profileSession(session) {
  if (
    !session ||
    typeof session.sub !== "string" ||
    !/^(?:google-[0-9a-f]{64}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.test(
      session.sub,
    )
  )
    return null;
  // Bind a tab's pending saves to the login it originally read. Cookies can
  // change when another tab signs in as a different student.
  return {
    path: "profiles/" + session.sub + ".json",
    syncKey: createHmac("sha256", key())
      .update(
        JSON.stringify(["profile", session.aud, session.sub, session.iat]),
      )
      .digest("base64url"),
  };
}
export async function GET(req) {
  const session = await verify(auth, new URL(req.url).origin);
  const profile = profileSession(session);
  if (!profile)
    return send({
      passkey: enabled(),
      googleClientId: enabled()
        ? process.env.GOOGLE_CLIENT_ID?.trim()
        : undefined,
    });
  const state = (await read(profile.path))?.data || null;
  return send({
    syncKey: profile.syncKey,
    name: state?.profile?.name || session.givenName || "Student",
    provider: session.provider || "Passkey",
    state,
    signOut: "local",
  });
}
export async function PUT(req) {
  if (!same(req)) return send({}, 403);
  const session = await verify(auth, new URL(req.url).origin);
  const profile = profileSession(session);
  if (!profile) return send({}, 401);
  if (req.headers.get("x-afterclass-sync") !== profile.syncKey)
    return send({}, 409);
  const body = await req.text();
  if (body.length > 200000) return send({}, 413);
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return send({}, 400);
  }
  if (data === null) {
    await del(profile.path);
    return send({ ok: true });
  }
  if (
    !Array.isArray(data?.saved) ||
    !Array.isArray(data?.steps) ||
    !data.stages ||
    typeof data.stages !== "object"
  )
    return send({}, 400);
  await write(profile.path, data, { allowOverwrite: true });
  return send({ ok: true });
}
export async function POST(req) {
  if (!same(req) || !enabled()) return send({}, 403);
  const jar = await cookies(),
    { origin, hostname: rpID } = new URL(req.url);
  try {
    const body = await req.text();
    if (body.length > 48000) return send({}, 413);
    const { action, response } = JSON.parse(body);
    if (action === "logout") {
      for (const cookie of [auth, pending, googlePending])
        jar.set(cookie, "", { ...base, maxAge: 0 });
      return send({ ok: true });
    }
    if (action === "google") {
      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      if (!clientId) return send({}, 503);
      if (response === undefined) {
        const nonce = randomUUID();
        await sign(googlePending, { nonce }, 600, origin);
        return send({ nonce });
      }
      const challenge = await verify(googlePending, origin);
      jar.set(googlePending, "", { ...base, maxAge: 0 });
      if (!challenge) return send({}, 401);
      try {
        const identity = await googleIdentity(
          response,
          challenge.nonce,
          clientId,
        );
        await sign(auth, identity, 7 * 86400, origin);
        return send({ ok: true });
      } catch {
        return send({ error: "Google sign-in failed. Please try again." }, 401);
      }
    }
    if (!["register", "login"].includes(action)) return send({}, 400);
    if (!response) {
      const id = randomUUID();
      const options =
        action === "register"
          ? await generateRegistrationOptions({
              rpID,
              rpName: "Afterclass",
              userName: "Student " + id.slice(0, 8),
              userID: new TextEncoder().encode(id),
              attestationType: "none",
              authenticatorSelection: {
                residentKey: "required",
                userVerification: "required",
              },
            })
          : await generateAuthenticationOptions({
              rpID,
              userVerification: "required",
            });
      await sign(
        pending,
        { id, action, nonce: options.challenge },
        180,
        origin,
      );
      return send(options);
    }
    const challenge = await verify(pending, origin);
    jar.set(pending, "", { ...base, maxAge: 0 });
    if (
      !challenge ||
      challenge.action !== action ||
      typeof response.id !== "string" ||
      !/^[a-zA-Z0-9_-]{8,2048}$/.test(response.id)
    )
      return send({}, 401);
    const common = {
      response,
      expectedChallenge: challenge.nonce,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    };
    const file =
      "credentials/" +
      createHash("sha256")
        .update(origin + "/" + response.id)
        .digest("hex") +
      ".json";
    let id = challenge.id;
    if (action === "register") {
      const result = await verifyRegistrationResponse(common);
      if (!result.verified) return send({}, 401);
      const c = result.registrationInfo.credential;
      if (c.id !== response.id) return send({}, 401);
      await write(file, {
        id,
        publicKey: Buffer.from(c.publicKey).toString("base64url"),
        counter: c.counter,
        used: [],
      });
    } else {
      const prior = await read(file);
      if (!prior) return send({}, 401);
      const record = prior.data;
      const result = await verifyAuthenticationResponse({
        ...common,
        credential: {
          id: response.id,
          publicKey: new Uint8Array(Buffer.from(record.publicKey, "base64url")),
          counter: record.counter,
        },
      });
      if (!result.verified || record.used.some((a) => a.id === challenge.id))
        return send({}, 401);
      const used = record.used.filter((a) => a.exp > Date.now() / 1000);
      used.push({ id: challenge.id, exp: challenge.exp });
      await write(
        file,
        { ...record, counter: result.authenticationInfo.newCounter, used },
        { ifMatch: prior.etag },
      );
      id = record.id;
    }
    await sign(auth, { sub: id }, 7 * 86400, origin);
    return send({ ok: true });
  } catch {
    return send(
      { error: "Sign-in failed. Try again on the original site." },
      400,
    );
  }
}
