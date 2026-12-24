import { getDomain } from "tldts";
const shortened = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "is.gd",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "lnkd.in",
  "ow.ly",
  "tiny.cc",
  "buff.ly",
  "rebrand.ly",
]);
export const shortHost = (host) => shortened.has(host.replace(/^www\./, ""));
const brands = [
  "linkedin",
  "internshala",
  "paytm",
  "razorpay",
  "enterpret",
  "google",
  "amazon",
  "microsoft",
  "flipkart",
  "infosys",
  "tcs",
  "wipro",
  "accenture",
  "naukri",
  "indeed",
];
export function lookalike(host) {
  const domain = getDomain(host) || host;
  const name = domain.split(".")[0];
  if (/(^|\.)xn--/.test(host)) return true;
  const normalized = name
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m")
    .replace(/-/g, "");
  return brands.some(
    (brand) =>
      name !== brand &&
      (normalized === brand ||
        name.replace(/1/g, "l") === brand ||
        name.startsWith(brand + "-") ||
        name.endsWith("-" + brand) ||
        host.startsWith(brand + ".com.") ||
        host.startsWith(brand + ".in.")),
  );
}
export function assess(input, { recent = false } = {}) {
  const text = input.slice(0, 24000).normalize("NFKC").replace(/\s+/g, " ");
  const reasons = [];
  let severe = false;
  function flag(test, reason, strong = false) {
    if (test) {
      reasons.push(reason);
      if (strong) severe = true;
    }
  }
  const paid = text.replace(
    /\b(?:no|zero|without)\s+(?:any\s+)?(?:(?:registration|training|joining|application|interview|upfront|processing)\s+)?fees?\b/gi,
    "",
  );
  flag(
    /\b(?:(?:registration|training|joining|application|interview|processing|onboarding|refundable|equipment|upfront) fees?|(?:security|refundable|initial) deposit|upfront payment|pay (?:a |an )?(?:fee|deposit|to (?:apply|register|start))|pay\s*(?:₹|rs\.?|inr)?\s*[\d,]+.{0,35}(?:register|registration|apply|training|join|start|interview|secure)|pay.{0,15}in advance)\b/i.test(
      paid,
    ),
    "An upfront fee or deposit is mentioned. Don’t pay to apply.",
    true,
  );
  const high = [
    ...text.matchAll(
      /(?:₹|rs\.?|inr)\s*(\d[\d,]*)(k|\s*lakh)?\s*(?:\/|per|a|each)?\s*(day|daily|hour|hr|month)/gi,
    ),
  ].some(
    ([, n, s, u]) =>
      Number(n.replaceAll(",", "")) *
        (s ? (/k$/i.test(s) ? 1000 : 100000) : 1) >=
      (/^m/i.test(u) ? 150000 : /^h/i.test(u) ? 1500 : 3000),
  );
  flag(
    high ||
      /(?:guaranteed|easy) (?:income|earnings|money)|earn.{0,60}(?:liking videos|rating products|liking posts)/i.test(
        text,
      ),
    "The pay claim looks unusually high for student work. Ask how it’s calculated.",
  );
  flag(
    /\b(no interviews?|without (?:an? )?interview|interview not (?:required|needed)|direct joining)\b/i.test(
      text,
    ),
    "The post promises work without an interview.",
  );
  flag(
    /\b(?:whats\s?app|telegram|wa\.me|t\.me)\b.{0,25}\bonly\b|\bonly\b.{0,25}\b(?:whats\s?app|telegram|wa\.me|t\.me)\b/i.test(
      text,
    ),
    "Contact is restricted to WhatsApp or Telegram.",
  );
  const personal = text.replace(
    /(?:never|do not|don’t|don't) (?:send|share|give)[^.!?]{0,55}/gi,
    "",
  );
  flag(
    /\b(?:otp|one[ -]time (?:password|code)|upi pin|banking pin)\b/i.test(
      personal,
    ),
    "A one-time code or PIN is mentioned. Never send one to a recruiter.",
    true,
  );
  flag(
    /\b(?:bank (?:details|account|statement)|account (?:number|details)|ifsc|aadha+r|adhar|aadhar|pan(?: card)?)\b/i.test(
      personal,
    ),
    "The post mentions financial or identity details before you’ve confirmed the offer.",
    true,
  );
  flag(
    /\b(?:hurry|urgent(?:ly)?|(?:pay|decide|respond|act|apply|join|confirm) (?:now|immediately|today|within)|limited (?:slots|seats)|last chance|offer expires (?:today|in))\b/i.test(
      text,
    ),
    "You’re being pushed to make a quick decision.",
  );
  const hosts = [];
  for (const m of text.matchAll(
    /(?:https?:\/\/)?(?:[a-z\d-]+\.)+[a-z]{2,63}\b/gi,
  )) {
    try {
      hosts.push(
        new URL(m[0].includes("://") ? m[0] : "https://" + m[0]).hostname,
      );
    } catch {}
  }
  flag(hosts.some(shortHost), "A shortened link hides the destination.");
  flag(
    hosts.some(lookalike),
    "The domain may imitate a familiar name. Compare its spelling with the official site.",
  );
  flag(recent, "The domain was registered less than 30 days ago.");
  return {
    level:
      severe || reasons.length >= 3
        ? "High risk"
        : reasons.length
          ? "Some warning signs"
          : "No warning signs found",
    reasons,
  };
}
