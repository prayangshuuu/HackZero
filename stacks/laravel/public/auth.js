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
    profileInitial.textContent = Array.from(name)[0]?.toUpperCase() || 'H';
  };
  nameInput.addEventListener('input', updateProfile);
  updateProfile();
}
