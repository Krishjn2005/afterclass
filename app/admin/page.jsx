import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { isOwner, submissionsEnabled } from "../admin-auth";
import { pending } from "../submissions";
import Review from "./review";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Admin() {
  if (!submissionsEnabled()) notFound();
  const h = await headers();
  const origin =
    (process.env.NODE_ENV === "development" ? "http" : "https") +
    "://" +
    h.get("host");
  if (!(await isOwner((await cookies()).get("__Host-aclogin")?.value, origin)))
    return (
      <main className="wrap">
        <section className="box">
          <h2>Owner sign-in required</h2>
          <p>
            Sign in with the owner’s Google account on Afterclass, then return
            to this page.
          </p>
          <a className="text" href="/">
            Go to sign-in
          </a>
        </section>
      </main>
    );
  const queue = await pending();
  return (
    <main className="wrap">
      <a href="/" className="text">
        Back to Afterclass
      </a>
      <h1>Pending roles</h1>
      <Review entries={queue} />
    </main>
  );
}
