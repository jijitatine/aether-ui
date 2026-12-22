/* A single uninterrupted visual surface across the field and the native top-layer panel. */
(() => {
  const skins = new WeakMap();
  window.corailPickerFace = (panel, trigger, placement) => {
    const rect = trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const joined = placement !== 'center' && Math.abs(rect.width - p.width) < 1 && Math.abs(rect.left - p.left) < 1;
    if (!joined) {
      delete panel.dataset.corJoined;
      delete trigger.dataset.corPickerEdge;
      return;
    }
    let parts = skins.get(panel);
    if (!parts) {
      const skin = document.createElement('span');
      skin.className = 'cor-picker-skin';
      skin.setAttribute('aria-hidden', 'true');
      const header = document.createElement('div');
      header.className = 'calendar-trigger date-time-control cor-picker-mirror';
      header.setAttribute('aria-hidden', 'true');
      panel.prepend(skin, header);
      parts = { skin, header };
      skins.set(panel, parts);
    }
    const value = trigger.querySelector('[data-calendar-value]')?.textContent || '';
    if (parts.trigger !== trigger || parts.value !== value) {
      parts.header.replaceChildren(...[...trigger.children].map(node => {
        const clone = node.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        return clone;
      }));
      parts.trigger = trigger;
      parts.value = value;
    }
    panel.style.setProperty('--cor-picker-header', rect.height + 'px');
    trigger.dataset.corPickerEdge = placement;
    panel.dataset.corJoined = placement;
  };
})();

/** Only the visible field label is provisional; the submitted value stays untouched. */
window.corailPickerDraft = (panel, trigger) => {
  const label = trigger.querySelector('[data-calendar-value]');
  const original = { text: label.textContent, empty: label.hasAttribute('data-empty') };
  let active = true;
  function paint(text, empty) {
    label.textContent = text;
    label.toggleAttribute('data-empty', empty);
    if (!panel.hidden && panel.dataset.corJoined) {
      window.corailPickerFace(panel, trigger, panel.dataset.placement);
    }
  }
  return {
    show(text) {
      if (!active) return;
      paint(text ?? original.text, text == null ? original.empty : false);
    },
    cancel() {
      if (!active) return;
      active = false;
      paint(original.text, original.empty);
    },
    accept() { active = false; }
  };
};
