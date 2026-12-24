import { createHmac } from "node:crypto";
import { jwtVerify } from "jose";

const address = () => process.env.ADMIN_EMAIL?.trim().toLowerCase();
export const submissionsEnabled = () =>
  Boolean(
    address() &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.SESSION_SECRET &&
    process.env.BLOB_READ_WRITE_TOKEN,
  );
const proof = (subject) =>
  createHmac("sha256", process.env.SESSION_SECRET)
    .update(JSON.stringify(["owner", subject, address()]))
    .digest("hex");
export function ownerClaim(payload, subject) {
  const email = payload.email?.trim().toLowerCase();
  // Only Google-managed mailboxes. Third-party email claims can be stale.
  if (
    !submissionsEnabled() ||
    !email ||
    email !== address() ||
    payload.email_verified !== true ||
    (!email.endsWith("@gmail.com") && !payload.hd)
  )
    return {};
  return { ownerProof: proof(subject) };
}
export async function isOwner(token, origin) {
  if (!token || !submissionsEnabled()) return false;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.SESSION_SECRET),
      {
        issuer: "__Host-aclogin",
        audience: origin,
        algorithms: ["HS256"],
        requiredClaims: ["sub", "exp", "iat"],
      },
    );
    return (
      payload.provider === "Google" && payload.ownerProof === proof(payload.sub)
    );
  } catch {
    return false;
  }
}
