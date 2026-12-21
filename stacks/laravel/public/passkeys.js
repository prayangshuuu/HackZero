(() => {
  const credentials = window.PublicKeyCredential;
  if (!window.isSecureContext || !credentials?.parseRequestOptionsFromJSON || !credentials?.parseCreationOptionsFromJSON) {
    return;
  }

  async function request(url, token, payload) {
    const options = { headers: { Accept: 'application/json' } };
    if (payload) {
      options.method = 'POST';
      options.headers['Content-Type'] = 'application/json';
      options.headers['X-CSRF-TOKEN'] = token;
      options.body = JSON.stringify(payload);
    }
    const response = await fetch(url, options);
    if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('The request was not accepted. Try again.');
    }
    return response.json();
  }

  for (const form of document.querySelectorAll('[data-passkey-form]')) {
    form.hidden = false;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('button');
      const status = form.querySelector('[data-passkey-status]');
      const token = form.elements._token.value;
      const name = form.elements.name;
      button.disabled = true;
      status.textContent = 'Waiting for your device…';

      try {
        const { options } = await request(form.dataset.options, token);
        const credential = name
          ? await navigator.credentials.create({ publicKey: credentials.parseCreationOptionsFromJSON(options) })
          : await navigator.credentials.get({ publicKey: credentials.parseRequestOptionsFromJSON(options) });
        const data = name
          ? { name: name.value.trim(), credential: credential.toJSON() }
          : { remember: Boolean(document.getElementById('remember')?.checked), credential: credential.toJSON() };
        const result = await request(form.action, token, data);
        window.location.assign(name ? window.location.href : result.redirect);
      } catch (error) {
        status.textContent = error?.name === 'NotAllowedError'
          ? 'Cancelled. Try again when you’re ready.'
          : 'The passkey could not be used. Try again.';
        button.disabled = false;
      }
    });
  }
})();
