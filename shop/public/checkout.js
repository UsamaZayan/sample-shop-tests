const form = document.querySelector('form.checkout');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const response = await fetch(form.action, {
    method: 'POST',
    body: new URLSearchParams(new FormData(form)),
  });
  const result = await response.json();
  if (result.next) return location.assign(result.next);

  for (const field of form.querySelectorAll('.field input, .field select')) {
    const message = result.errors[field.name] ?? '';
    field.setAttribute('aria-invalid', String(message !== ''));
    document.getElementById(`${field.name}-error`).textContent = message;
  }
  form.querySelector('[aria-invalid="true"]').focus();
});
