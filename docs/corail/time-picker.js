(() => {
  const panel = document.querySelector('#aether-time-popover');
  if (!panel) return;
  const form = panel.querySelector('form');
  const fields = [...form.querySelectorAll('[data-time-part]')];
  const shortcuts = [...form.querySelectorAll('[data-time-minute]')];
  const pad = n => String(n).padStart(2, '0');
  const limits = [24, 60];
  const native = typeof panel.showPopover === 'function';
  const viewport = window.visualViewport;
  const topbar = document.querySelector('.topbar');
  let trigger, input, draft, timer, closing = false;
  if (native) panel.popover = 'manual';

  function validate(i) {
    const field = fields[i];
    field.setCustomValidity(Number(field.value) >= limits[i]
      ? i === 0 ? 'Saisissez une heure de 00 à 23.' : 'Saisissez des minutes de 00 à 59.' : '');
  }

  function syncShortcuts() {
    for (const button of shortcuts) {
      button.setAttribute('aria-pressed', String(fields[1].value !== '' && Number(button.dataset.timeMinute) === Number(fields[1].value)));
    }
  }

  function showDraft() {
    draft?.show(fields.map(field => field.validity.valid && /^[0-9]{1,2}$/.test(field.value)
      ? pad(Number(field.value)) : '––').join(':'));
  }

  function setPart(i, value) {
    fields[i].value = pad(value);
    validate(i);
    syncShortcuts();
    showDraft();
  }

  function step(i, amount) {
    const limit = limits[i];
    const value = Number(fields[i].value);
    const current = Number.isInteger(value) && value < limit ? value : 0;
    setPart(i, (current + amount + limit) % limit);
  }

  fields.forEach((field, i) => {
    field.addEventListener('focus', () => field.select());
    field.addEventListener('input', () => { validate(i); syncShortcuts(); showDraft(); });
    field.addEventListener('blur', () => {
      if (field.value && field.validity.valid) setPart(i, Number(field.value));
    });
    field.addEventListener('keydown', event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      step(i, event.key === 'ArrowUp' ? 1 : -1);
      field.select();
    });
    field.parentElement.querySelectorAll('[data-time-step]').forEach(button => {
      button.addEventListener('click', () => step(i, Number(button.dataset.timeStep)));
    });
  });
  shortcuts.forEach(button => button.addEventListener('click', () => setPart(1, Number(button.dataset.timeMinute))));

  function position() {
    if (panel.hidden || closing || !trigger) return;
    const r = trigger.getBoundingClientRect();
    const x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0;
    const w = viewport?.width ?? innerWidth, h = viewport?.height ?? innerHeight;
    panel.style.maxWidth = Math.max(0, w - 16) + 'px';
    const canJoin = r.width >= 270 && r.left >= x + 8 && r.right <= x + w - 8;
    panel.style.width = canJoin ? r.width + 'px' : '';
    const ph = panel.offsetHeight;
    const below = r.bottom + (canJoin ? 0 : 8), above = r.top - ph - (canJoin ? 0 : 8);
    const visibleTop = Math.max(y + 8, (topbar?.getBoundingClientRect().bottom ?? y) + 8);
    const placement = below >= visibleTop && below + ph <= y + h - 8 ? 'below'
      : r.top <= y + h - 8 && above >= visibleTop ? 'above' : 'center';
    panel.dataset.placement = placement;
    panel.style.left = Math.max(x + 8, Math.min(placement === 'center' ? x + (w - panel.offsetWidth) / 2 : r.left, x + w - panel.offsetWidth - 8)) + 'px';
    panel.style.top = (placement === 'below' ? below : placement === 'above' ? above : y + Math.max(8, (h - ph) / 2)) + 'px';
    window.corailPickerFace?.(panel, trigger, placement);
  }

  function finish() {
    clearTimeout(timer);
    if (native && panel.matches(':popover-open')) panel.hidePopover();
    panel.hidden = true;
    panel.classList.remove('time-closing');
    delete panel.dataset.corPickerPhase;
    delete panel.dataset.corJoined;
    if (trigger) delete trigger.dataset.corPickerEdge;
    panel.inert = false;
    closing = false;
  }

  function close(focus = false) {
    if (panel.hidden || closing) return;
    draft?.cancel();
    closing = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus({preventScroll:true});
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off') {
      finish();
      return;
    }
    panel.inert = true;
    panel.classList.add('time-closing');
    timer = setTimeout(finish, 250);
  }

  // The same picker serves static fields and dynamically inserted form controls.
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-time-input]');
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
    const targetInput = document.getElementById(button.dataset.timeInput);
    if (!targetInput || targetInput.disabled || targetInput.readOnly) return;
    if (!panel.hidden && trigger === button && !closing) { close(); return; }
    if (!panel.hidden) { draft?.cancel(); trigger.setAttribute('aria-expanded', 'false'); finish(); }
    trigger = button;
    input = targetInput;
    draft = window.corailPickerDraft(panel, trigger);
    const now = new Date();
    const parts = input.value ? input.value.split(':').map(Number) : [now.getHours(), now.getMinutes()];
    parts.forEach((value, i) => setPart(i, value));
    panel.dataset.corPickerPhase = 'primed';
    panel.hidden = false;
    if (native) panel.showPopover();
    trigger.setAttribute('aria-expanded', 'true');
    position();
    void panel.offsetHeight;
    panel.dataset.corPickerPhase = 'open';
    panel.querySelector('h2').focus({preventScroll:true});
  });

  // Release the top-layer panel before its owning form is hidden or reset.
  window.AetherTimePicker = {
    dismiss(button) {
      if (trigger !== button || panel.hidden) return;
      if (!closing) close();
      if (!panel.hidden) finish();
    }
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    draft?.accept();
    input.value = fields.map(field => pad(Number(field.value))).join(':');
    const label = trigger.querySelector('[data-calendar-value]');
    label.textContent = input.value;
    label.removeAttribute('data-empty');
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    close(true);
  });

  panel.querySelector('[data-time-cancel]').addEventListener('click', () => close(true));
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (!panel.hidden && !closing && !panel.contains(event.target) && !trigger.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden && !closing) { event.preventDefault(); close(true); }
  });
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, {passive:true});
  viewport?.addEventListener('resize', position);
  viewport?.addEventListener('scroll', position);
})();
