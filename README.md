# Afterclass

Discover student work in India. Compare advertised pay, track applications and learn the skills a role calls for.

## Student tools

- **Check a job post for red flags** applies English keyword and domain rules. Pasted text and screenshot recognition stay in the browser. For a single URL, the server can read supported public employer pages and individual Greenhouse or Lever postings. Blocked, unsupported or unreadable pages require pasted text. For .com and .net addresses the server attempts a registry lookup using only the domain. It does not retain checker input. The checker can miss risks and raise false alarms.
- **Draft a message** combines selected skills and a work example with a role-specific template. Drafts are local to the open dialog. Copying a message never submits an application.
- **Set reminder** keeps one next action per saved role in Indian Standard Time. Calendar exports are optional snapshots. Opening Google Calendar sends event details to Google. Afterclass does not send alerts in the background. The calendar app must have notifications enabled.
- **Calculate take-home** uses the lower advertised amount for a range. The hourly estimate includes unpaid prep, travel and revision time. Fees and expenses are user inputs. Figures are before tax.

## Run locally

Use Node.js 22.14+ and npm. Run `npm ci`, `npm test`, then `npm run dev`. Open http://localhost:3000. For a production check, run `npm run build` and `npm start`.

## Vercel

Import this repo with the Next.js preset and main as production. Connect a **private** Blob store, and add a random 48-byte SESSION_SECRET in Vercel project settings. The store supplies BLOB_READ_WRITE_TOKEN. Keep both server-only. Redeploy after any change. With no settings, guest mode works in browser storage.

Use one stable production hostname for passkeys. SimpleWebAuthn checks origin, relying party and user verification. A short-lived challenge and a seven-day HTTP-only session use separate token issuers. Each passkey identifies a separate account. Sign in on another device using the same synced passkey and hostname. There is no email recovery. Creating another passkey creates a separate account. Clearing profile data removes the saved student state, leaving the credential active. Guest data is separate. Concurrent profile edits use the last completed save.

## Google sign-in

In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure the app's branding and audience, then create a Web application client. Add the exact origin `https://afterclass-puce.vercel.app` to Authorized JavaScript origins. Include each additional hostname used for Google sign-in. Set `GOOGLE_CLIENT_ID` to the public web client ID in Vercel and redeploy. This popup flow requires no redirect URI or client secret. When testing, ensure the intended Google accounts can access the app.

Identity Services loads only when the login dialog opens. The server checks the ID token against Google's signing keys, audience, issuer, expiration and a signed browser challenge. It uses a hash of the stable Google subject for profile storage and includes the first name in the session to prefill onboarding. The ID token and email are not stored in the profile. Google profiles and passkey profiles are separate. Removing the client ID and redeploying keeps the other sign-in methods available.

## Data sources and maintenance

- app/data.js contains the editorial selection, dates, course resources, earnings calculations, search builders and ranking. Review against each original source regularly. Assign an official project ID and an ISO review date to every curated Freelancer.in project. The app checks public bid status at page load and every 15 minutes while open. A missing or closed project leaves Explore. On errors, a labelled fallback lasts only through its review day in India. User shortlists keep their history. An exclusive date is a closing deadline for Unstop and a conservative removal date for other curated roles. Update checked only after reviewing the listings. Government programme links remain visible between intakes.
- `app/employer-feeds.js` lists the public Greenhouse, Lever and Ashby boards. They must return real data before inclusion. The feed includes internships, apprenticeships, trainee and fresher roles with explicit Indian locations or India-eligible remote work. Check each role's eligibility at the source. Missing dates go below dated results. A fetch time is never a posting date.
- `/api/openings` refreshes on the first request after six hours. Lever loads independently with a 12-second limit per board. Other providers have 4.5 seconds per board and can render while Lever is still loading. Successful responses replace that board's snapshot, including empty results. Failures retain its previous jobs and timestamp, with a ten-minute retry window. Private Blob provides persistence on Vercel. Without it a cold start can lose the last result. The browser keeps the catalogue available independently. External search links open job boards directly.
- Skill tags are drawn from available catalogue entries. They do not estimate demand.
- PMIS sources include the [eligibility change](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254498) and [pilot benefits](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2350654).
- Fonts are locally hosted with their licences. The hero illustration was generated for Afterclass. Card marks are illustrative.

## Optional settings and preview checks

Use separate test credentials and a **private, non-production** Blob store in preview. Keep secrets outside version control. Use the existing account variables described above. Do not rotate a live session secret for these tests.

- `ADMIN_EMAIL` enables employer submissions with `SESSION_SECRET`, `GOOGLE_CLIENT_ID` and `BLOB_READ_WRITE_TOKEN`. Use the owner's Gmail or Google Workspace address. Sign in again through Google on the preview host, then visit `/admin`. Posts go through the checker and wait for an explicit decision. A pending or rejected post must never appear in the public response. Check the supplied link and details independently before publishing.
- The new private namespaces are `afterclass-submissions/v1/` for submissions and decisions and `afterclass-feed-cache/v1/` for snapshots. The platform supplies `VERCEL_ENV`. Request limits are per server instance. Use platform limits as well for protection across instances.
- `REPORT_EMAIL` is a public mailbox for mailto drafts. Check the site footer and a public role. Opening a draft does not send it.
- `NEXT_PUBLIC_SENTRY_DSN` is an optional public project DSN for scrubbed errors. Leave unset without a Sentry project. Do not put credentials in public variables.
- Set `ANALYTICS_ENABLED=true` and enable Vercel Web Analytics for home page counts. Look for `view_on` in runtime logs for outbound listing clicks by kind. Clicks contain no role URL or account identifier.

## Browser checks

Run `npm ci`, `npm test`, `npm run build`, `npx playwright install chromium` and `npm run test:phone`. Use a local build with optional integrations off. The script starts a temporary server on loopback, intercepts account and listing requests and uses the existing catalogue review date for the search regression. It checks layouts at 320, 390, 430 and 1440 pixels. Set `CHROMIUM_PATH` for an existing Chromium executable, `SHOTS` to capture screenshots or `BOARD_FIXTURES` for a directory of public board responses named by board ID. Keep screenshots and responses outside the repository.

Check real Google sign-in, passkeys, the private queue, owner decisions and any enabled monitoring on an isolated preview. Use separate browsers for different users. Sign in as another student in a second tab and confirm an older tab cannot write to that profile. Test on a physical phone with its keyboard open and check the calendar and mail apps.
