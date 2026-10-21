// Mobile Exam Center footer disclosure. No examination workflow dependencies.
(() => {
  const button = document.getElementById('examCenterContactsToggle');
  const panel = document.getElementById('examCenterContactsPanel');
  if (!button || !panel) return;

  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    panel.setAttribute('aria-hidden', String(!expanded));
    panel.inert = !expanded;
    panel.classList.toggle('is-open', expanded);
  });

  button.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.key === 'Enter' && !event.repeat) button.click();
  });
  button.addEventListener('keyup', (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    button.click();
  });
})();
