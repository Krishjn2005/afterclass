import {
  startRegistration,
  startAuthentication,
} from "@simplewebauthn/browser";

export async function postAccount(action, response) {
  const r = await fetch("/api/student", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Afterclass": "student",
    },
    body: JSON.stringify({ action, response }),
  });
  if (!r.ok) throw Error("Could not verify your account. Please try again.");
  return r.json();
}

export function signedIn() {
  try {
    sessionStorage.setItem("afterclass-setup", "yes");
  } catch {}
  location.reload();
}

export async function passkey(action) {
  const optionsJSON = await postAccount(action);
  if (action === "logout") {
    location.reload();
    return;
  }
  const result = await (action === "register"
    ? startRegistration({ optionsJSON })
    : startAuthentication({ optionsJSON }));
  await postAccount(action, result);
  signedIn();
}
