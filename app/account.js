import {
  startRegistration,
  startAuthentication,
} from "@simplewebauthn/browser";
export async function passkey(action) {
  const post = async (response) => {
    const r = await fetch("/api/student", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Afterclass": "student",
      },
      body: JSON.stringify({ action, response }),
    });
    if (!r.ok)
      throw Error(
        "Could not verify the passkey. Use the original site and try again.",
      );
    return r.json();
  };
  const optionsJSON = await post();
  if (action !== "logout") {
    const result = await (action === "register"
      ? startRegistration({ optionsJSON })
      : startAuthentication({ optionsJSON }));
    await post(result);
    sessionStorage.setItem("afterclass-setup", "yes");
  }
  location.reload();
}
