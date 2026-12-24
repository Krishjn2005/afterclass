import { ownerClaim } from "./admin-auth.js";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createHash } from "node:crypto";

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
  { timeoutDuration: 6000 },
);

export async function googleIdentity(
  token,
  nonce,
  clientId,
  keys = googleKeys,
) {
  if (!clientId || !nonce || typeof token !== "string")
    throw Error("Missing Google sign-in data");
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    audience: clientId,
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    requiredClaims: ["exp", "iat", "sub", "nonce"],
    clockTolerance: 5,
  });
  if (
    payload.nonce !== nonce ||
    typeof payload.sub !== "string" ||
    !payload.sub ||
    (payload.azp && payload.azp !== clientId)
  )
    throw Error("Invalid Google sign-in");
  // Google subject IDs survive email changes. Never link accounts by name or email.
  const id = createHash("sha256").update(payload.sub).digest("hex");
  return {
    sub: "google-" + id,
    ...ownerClaim(payload, "google-" + id),
    provider: "Google",
    givenName:
      typeof payload.given_name === "string"
        ? payload.given_name.trim().slice(0, 36)
        : "",
  };
}
