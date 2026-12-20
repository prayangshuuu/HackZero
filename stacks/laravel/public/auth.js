for (const toggle of document.querySelectorAll('[data-password-toggle]')) {
  const input = document.getElementById(toggle.getAttribute('aria-controls'));
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(reveal));
    toggle.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
  });
}

const nameInput = document.getElementById('name');
const profileName = document.querySelector('[data-profile-name]');
const profileInitial = document.querySelector('[data-profile-initial]');

if (nameInput && profileName && profileInitial) {
  const updateProfile = () => {
    const name = nameInput.value.trim();
    profileName.textContent = name || 'Your name here';
    profileInitial.textContent = Array.from(name)[0]?.toUpperCase() || '';
    profileInitial.hidden = !name;
    document.querySelector('[data-profile-mark]').hidden = Boolean(name);
  };
  nameInput.addEventListener('input', updateProfile);
  updateProfile();
}

const menuToggle = document.querySelector('[data-auth-menu]');
const menu = document.getElementById(menuToggle.getAttribute('aria-controls'));
menuToggle.addEventListener('click', () => {
  menu.hidden = !menu.hidden;
  menuToggle.setAttribute('aria-expanded', String(!menu.hidden));
});
menu.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    menuToggle.click();
    menuToggle.focus();
  }
});

const strengthField = document.querySelector('[data-auth-strength]');
if (strengthField) {
  const field = strengthField.closest('.auth-field');
  const label = document.getElementById(strengthField.id + '-description');
  const bars = Array.from(field.querySelectorAll('.auth-strength span'));
  const minimum = strengthField.minLength;
  const messages = [
    'At least ' + minimum + ' characters.',
    'Too short. Use ' + minimum + ' or more characters.',
    'Okay. Longer is better.',
    'Good.',
    'Strong.',
  ];
  strengthField.addEventListener('input', () => {
    const value = strengthField.value;
    const score = value.length < minimum
      ? Number(Boolean(value))
      : 2 + Number(value.length >= minimum + 4)
        + Number(/[A-Z]/.test(value) && /[a-z]/.test(value) && /[^A-Za-z]/.test(value));
    bars.forEach((bar, index) => bar.classList.toggle('filled', index < score));
    label.textContent = messages[score];
  });
}

const confirmation = document.querySelector('[data-auth-match]');
if (confirmation) {
  const password = document.getElementById(confirmation.dataset.authMatch);
  const status = confirmation.closest('.auth-field').querySelector('[data-match-status]');
  const update = () => {
    status.textContent = confirmation.value
      ? confirmation.value === password.value ? '✓ Passwords match.' : 'Doesn’t match yet.'
      : '';
  };
  password.addEventListener('input', update);
  confirmation.addEventListener('input', update);
}

const sendCode = document.querySelector('[data-send-code]');
if (sendCode) {
  sendCode.addEventListener('submit', (event) => {
    const email = document.getElementById('email');
    if (!email.reportValidity()) {
      event.preventDefault();
      return;
    }
    sendCode.elements.email.value = email.value;
    sendCode.elements.remember.value = Number(document.getElementById('remember').checked);
  });
}

for (const form of document.querySelectorAll('[data-auth-busy]')) {
  form.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return;
    const button = event.submitter ?? form.querySelector('button[type="submit"]');
    const label = button.querySelector('span') ?? button;
    button.dataset.authOriginalText = label.textContent;
    label.textContent = form.dataset.authBusy;
    button.disabled = true;
    button.dataset.authPending = '';
  });
}
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  for (const button of document.querySelectorAll('[data-auth-pending]')) {
    const label = button.querySelector('span') ?? button;
    label.textContent = button.dataset.authOriginalText;
    button.disabled = false;
    delete button.dataset.authPending;
  }
});
