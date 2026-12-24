export function reportLink(email, listing) {
  if (!email || !/^[a-z\d._+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(email)) return "";
  const subject = listing
    ? "Afterclass listing report"
    : "Afterclass site report";
  const context =
    listing && !listing.custom
      ? [
          listing.title,
          listing.company,
          listing.via,
          listing.url,
          "Reference " + listing.id,
          "",
        ]
      : [];
  const body = [...context, "What went wrong?", ""].join("\r\n");
  return (
    "mailto:" +
    email +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body)
  );
}
