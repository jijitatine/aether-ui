const form = document.querySelector('.cor-gesture');
if (form) {
  const button = form.querySelector('button');
  const icon = button.querySelector('span');
  const status = form.querySelector('[role="status"]');
  const panes = [...form.querySelectorAll('.cor-gesture-pane')];
  let step = 0;
  let revision = 0;
  function show(next) {
    for (const [i, pane] of panes.entries()) {
      pane.classList.toggle('is-leaving', i === step && i !== next);
      pane.classList.toggle('is-current', i === next);
      pane.inert = i !== next;
      if (i === next) pane.removeAttribute('aria-hidden');
      else pane.setAttribute('aria-hidden', 'true');
    }
    step = next;
    form.dataset.step = String(step);
    button.setAttribute('aria-label', step === 1 ? 'Tester le chargement' : 'Passer au code');
    status.textContent = step === 1 ? 'Étape 2 sur 2' : 'Étape 1 sur 2';
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (form.dataset.busy === 'true') return;
    if (step === 0) {
      const wasTyping = form.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';
      show(1);
      if (wasTyping) panes[1].querySelector('input').focus({preventScroll:true});
      return;
    }
    if (step === 2) {
      ++revision;
      form.reset();
      icon.textContent = '→';
      show(0);
      return;
    }
    const currentRevision = ++revision;
    form.dataset.busy = 'true';
    button.setAttribute('aria-disabled', 'true');
    button.setAttribute('aria-busy', 'true');
    status.textContent = 'Chargement…';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'off';
    setTimeout(() => {
      if (currentRevision !== revision) return;
      step = 2;
      form.dataset.step = '2';
      delete form.dataset.busy;
      button.removeAttribute('aria-disabled');
      button.removeAttribute('aria-busy');
      button.setAttribute('aria-label', 'Rejouer la démo');
      icon.textContent = '✓';
      status.textContent = 'Terminé · Appuie pour rejouer';
    }, reduced ? 130 : 780);
  });
}
