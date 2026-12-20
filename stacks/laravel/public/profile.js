(() => {
  const email = document.querySelector('[data-current-email]');
  const confirmation = document.querySelector('[data-profile-email-confirm]');

  if (email && confirmation) {
    const currentPassword = confirmation.querySelector('input');
    const updateConfirmation = () => {
      const emailChanged = email.value.trim().toLowerCase() !== email.dataset.currentEmail;
      confirmation.hidden = !emailChanged;
      currentPassword.required = emailChanged;
      currentPassword.disabled = !emailChanged;
    };
    email.addEventListener('input', updateConfirmation);
    updateConfirmation();
  }

  const upload = document.querySelector('[data-profile-photo-form]');
  const photo = upload?.querySelector('input[type="file"]');

  if (!upload || !photo) return;

  const submitPhoto = () => {
    if (photo.files?.length === 1) upload.requestSubmit();
  };
  upload.classList.add('profile-upload-ready');
  photo.addEventListener('change', submitPhoto);
  upload.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    upload.classList.add('profile-upload-active');
  });
  upload.addEventListener('dragleave', (event) => {
    if (!upload.contains(event.relatedTarget)) upload.classList.remove('profile-upload-active');
  });
  upload.addEventListener('drop', (event) => {
    event.preventDefault();
    upload.classList.remove('profile-upload-active');

    if (event.dataTransfer.files.length === 1) {
      photo.files = event.dataTransfer.files;
      submitPhoto();
    }
  });
})();
