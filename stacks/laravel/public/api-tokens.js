const copyButton = document.querySelector('[data-copy-token]');

if (copyButton && navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const status = document.querySelector('[data-copy-status]');

    try {
      await navigator.clipboard.writeText(document.querySelector('#new-token-value').textContent);
      copyButton.textContent = 'Copied';
      status.textContent = 'Token copied.';
    } catch {
      status.textContent = 'Copy the token by selecting it.';
    }
  });
}

for (const form of document.querySelectorAll('[data-confirm-token]')) {
  form.addEventListener('submit', (event) => {
    if (!window.confirm('Delete this token? Anything using it stops working right away.')) {
      event.preventDefault();
    }
  });
}
