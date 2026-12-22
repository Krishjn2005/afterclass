import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { googleIdentity } from "../app/google-identity.js";

const { publicKey, privateKey } = await generateKeyPair("RS256");
const client = "web.apps.googleusercontent.com";
const claims = {
  iss: "https://accounts.google.com",
  sub: "test-123",
  aud: client,
  azp: client,
  exp: Math.floor(Date.now() / 1000) + 120,
  nonce: "signed-challenge",
  given_name: " Student ",
  email: "sample@example.com",
};
async function credential(changes = {}, signingKey = privateKey) {
  return new SignJWT({ ...claims, ...changes })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .sign(signingKey);
}
const verify = (token) =>
  googleIdentity(token, claims.nonce, client, publicKey);

test("a Google account keeps its profile when the email changes", async () => {
  const identity = await verify(await credential());
  assert.match(identity.sub, /^google-[a-f0-9]{64}$/);
  assert.equal(identity.provider, "Google");
  assert.equal(identity.givenName, "Student");
  assert.equal(identity.email, undefined);
  assert.deepEqual(
    await verify(await credential({ email: "changed@example.com" })),
    identity,
  );
  assert.notEqual(
    (await verify(await credential({ sub: "other-user" }))).sub,
    identity.sub,
  );
});
for (const [reason, override] of Object.entries({
  audience: { aud: "different-app" },
  issuer: { iss: "https://example.com" },
  presenter: { azp: "unknown" },
  expiry: { exp: 60 },
  subject: { sub: "" },
  nonce: { nonce: "other-browser" },
  missingNonce: { nonce: undefined },
})) {
  test("rejects invalid Google " + reason, async () => {
    await assert.rejects(verify(await credential(override)));
  });
}
test("rejects a Google credential signed by a different issuer key", async () => {
  const other = await generateKeyPair("RS256");
  await assert.rejects(verify(await credential({}, other.privateKey)));
});
