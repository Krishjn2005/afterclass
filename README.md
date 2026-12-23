# Afterclass

Discover student work in India. Compare advertised pay, track applications and learn the skills a role calls for.

## Student tools

- **Check a job post for red flags** reads pasted text in the browser. Review the extracted Indian rupee rate, hours, location and skills before saving. Only reviewed fields, derived flags and an optional manually entered public link are saved. The parser uses simple English keywords and can miss important details. It does not verify an employer or fetch a listing from a URL.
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
- app/api/openings/route.js reads public Paytm, Enterpret and Razorpay job boards with independent timeouts. Complete responses are cached for 30 minutes, partial responses for 60 seconds. A 7.5-second browser limit returns the curated fallback even if the entire endpoint stalls. The labels distinguish dated editorial review from feed retrieval and never treat an internal removal date as a closing date. The browser polls while open. Suggestions based on titles are labelled. LinkedIn, Internshala and other external searches use links. No scraping, platform access tokens or job applications.
- Skill radar counts tags in the local plus remote curated sample. Freelance rankings refer to the US demand methodology in [Upwork’s 2026 report](https://www.upwork.com/research/in-demand-skills-2026). Neither is a national market survey.
- PMIS sources include the [eligibility change](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2254498) and [pilot benefits](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2350654).
- Fonts are locally hosted with their licences. The hero illustration was generated for Afterclass. Card marks are illustrative.

## Pilot checklist

Before a wider campus launch, review data retention and account recovery, configure abuse limits and budget alerts, test passkey sync on real phones, assign a listings reviewer and verify provider permissions for any additional feeds. Track outcomes such as interviews, paid placements and reported scams with student consent. No government or job-board partnership is implied.
