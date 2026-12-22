"use client";
import { useEffect, useRef, useState } from "react";
import { postAccount, signedIn } from "./account";

// Load Identity Services only after a student opens the sign-in dialog.
// Reuse the same challenge when React remounts the dialog.
let sdk,
  activeCallback,
  expires = 0;
function loadGoogle() {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const failed = () => {
      clearTimeout(timer);
      script.remove();
      reject(Error("Unable to load Google"));
    };
    const timer = setTimeout(failed, 12000);
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onerror = failed;
    script.onload = () => {
      clearTimeout(timer);
      if (!window.google?.accounts?.id) return failed();
      resolve(window.google.accounts.id);
    };
    document.head.appendChild(script);
  });
}
function initialize(clientId) {
  if (sdk && Date.now() < expires) return sdk;
  expires = Date.now() + 9 * 60_000;
  sdk = Promise.all([loadGoogle(), postAccount("google")])
    .then(([id, { nonce }]) => {
      id.initialize({
        client_id: clientId,
        nonce,
        ux_mode: "popup",
        auto_select: false,
        callback: (result) => activeCallback?.(result),
      });
      return id;
    })
    .catch((error) => {
      sdk = undefined;
      throw error;
    });
  return sdk;
}

export default function GoogleButton({ clientId }) {
  const target = useRef(null);
  const [status, setStatus] = useState("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let closed = false,
      observer,
      timer;
    const element = target.current;
    setStatus("loading");
    activeCallback = async ({ credential }) => {
      if (closed || !credential) return;
      expires = 0;
      setStatus("checking");
      try {
        await postAccount("google", credential);
        signedIn();
      } catch {
        if (!closed) setStatus("failed");
      }
    };
    initialize(clientId)
      .then((id) => {
        if (closed) return;
        let lastWidth = 0;
        const render = () => {
          const width = Math.min(400, Math.floor(element.clientWidth));
          if (!width || lastWidth === width) return;
          lastWidth = width;
          element.replaceChildren();
          id.renderButton(element, {
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "pill",
            width,
            logo_alignment: "left",
          });
          setStatus("ready");
        };
        render();
        observer = new ResizeObserver(render);
        observer.observe(element);
        timer = setTimeout(
          () => setStatus((s) => (s === "ready" ? "expired" : s)),
          Math.max(0, expires - Date.now()),
        );
      })
      .catch(() => {
        if (!closed) setStatus("unavailable");
      });
    return () => {
      closed = true;
      activeCallback = undefined;
      observer?.disconnect();
      clearTimeout(timer);
      element.replaceChildren();
    };
  }, [clientId, attempt]);
  const messages = {
    loading: "Loading Google sign-in…",
    checking: "Signing you in…",
    unavailable: "Couldn’t load Google sign-in.",
    expired: "This sign-in request expired.",
    failed: "Google couldn’t verify this sign-in.",
  };
  return (
    <div className="google-wrap">
      <div
        className="google-target"
        ref={target}
        hidden={status !== "ready" && status !== "loading"}
      />
      {status !== "ready" && (
        <span className="small" role="status">
          {messages[status]}{" "}
          {["failed", "unavailable", "expired"].includes(status) && (
            <button className="text" onClick={() => retry((n) => n + 1)}>
              Try again
            </button>
          )}
        </span>
      )}
    </div>
  );
}
