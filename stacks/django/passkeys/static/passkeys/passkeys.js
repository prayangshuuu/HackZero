(() => {
  const b64ToBytes = (b64) => {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + pad);
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  };
  const bytesToB64 = (buf) =>
    btoa(String.fromCharCode(...new Uint8Array(buf)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

  const regForm = document.getElementById("passkey-register-form");
  if (regForm) {
    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("passkey-status");
      const csrf = regForm.querySelector("[name=csrfmiddlewaretoken]")?.value ?? "";
      const optRes = await fetch(regForm.dataset.optionsUrl, {
        method: "POST",
        headers: { "X-CSRFToken": csrf },
      });
      const opts = await optRes.json();
      if (!optRes.ok) {
        status.textContent = opts.error || "Unable to start passkey setup.";
        return;
      }
      opts.challenge = b64ToBytes(opts.challenge);
      opts.user.id = b64ToBytes(opts.user.id);
      opts.excludeCredentials = (opts.excludeCredentials || []).map((c) => ({
        ...c,
        id: b64ToBytes(c.id),
      }));
      const cred = await navigator.credentials.create({ publicKey: opts });
      const res = await fetch(regForm.dataset.completeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
        body: JSON.stringify({
          name: document.getElementById("passkey-name")?.value || "Passkey",
          credential: {
            id: cred.id,
            rawId: bytesToB64(cred.rawId),
            type: cred.type,
            clientExtensionResults: cred.getClientExtensionResults(),
            response: {
              clientDataJSON: bytesToB64(cred.response.clientDataJSON),
              attestationObject: bytesToB64(cred.response.attestationObject),
              transports: cred.response.getTransports?.(),
            },
          },
        }),
      });
      if (res.ok) window.location.reload();
      else status.textContent = (await res.json()).error || "Registration failed.";
    });
  }

  const signinBtn = document.getElementById("passkey-signin-btn");
  if (signinBtn) {
    signinBtn.addEventListener("click", async () => {
      const csrf = document.querySelector("[name=csrfmiddlewaretoken]")?.value ?? "";
      const optRes = await fetch(signinBtn.dataset.optionsUrl, {
        method: "POST",
        headers: { "X-CSRFToken": csrf },
      });
      const opts = await optRes.json();
      opts.challenge = b64ToBytes(opts.challenge);
      const assertion = await navigator.credentials.get({ publicKey: opts });
      const res = await fetch(signinBtn.dataset.completeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
        body: JSON.stringify({
          id: assertion.id,
          rawId: bytesToB64(assertion.rawId),
          type: assertion.type,
          clientExtensionResults: assertion.getClientExtensionResults(),
          response: {
            clientDataJSON: bytesToB64(assertion.response.clientDataJSON),
            authenticatorData: bytesToB64(assertion.response.authenticatorData),
            signature: bytesToB64(assertion.response.signature),
            userHandle: assertion.response.userHandle
              ? bytesToB64(assertion.response.userHandle)
              : undefined,
          },
        }),
      });
      if (res.ok) window.location.assign((await res.json()).redirect || "/dashboard/");
    });
  }
})();
