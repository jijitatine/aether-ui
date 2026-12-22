/** Visual shell for an anchored dropdown. The owning component still controls ARIA and focus. */
export function connectedPopup(host, anchor, panel) {
  const face = document.createElement('span');
  face.className = 'cor-drop-face';
  face.setAttribute('aria-hidden', 'true');
  host.prepend(face);
  anchor.classList.add('cor-drop-anchor');
  panel.classList.add('cor-drop-panel');
  let timer;
  const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.dataset.motion === 'off';

  function measure() {
    if (!host.dataset.corDrop || panel.hidden) return;
    const origin = host.getBoundingClientRect();
    const rect = anchor.getBoundingClientRect();
    host.style.setProperty('--drop-x', (rect.left - origin.left - host.clientLeft) + 'px');
    host.style.setProperty('--drop-y', (rect.top - origin.top - host.clientTop) + 'px');
    host.style.setProperty('--drop-w', rect.width + 'px');
    host.style.setProperty('--drop-anchor-h', rect.height + 'px');
    host.style.setProperty('--drop-panel-h', panel.getBoundingClientRect().height + 'px');
  }
  const observer = new ResizeObserver(measure);

  function direction(side) {
    if (host.dataset.corDrop) host.dataset.corDropSide = side;
  }

  return {
    direction,
    open(side = 'below') {
      clearTimeout(timer);
      if (host.dataset.corDrop === 'open') { direction(side); measure(); return; }
      const reopening = host.dataset.corDrop === 'closing';
      host.dataset.corDrop = reopening ? 'closing' : 'primed';
      host.dataset.corDropSide = side;
      panel.inert = false;
      panel.hidden = false;
      measure();
      if (!reopening) void face.offsetHeight;
      host.dataset.corDrop = 'open';
      observer.observe(anchor);
      observer.observe(panel);
    },
    close() {
      if (!host.dataset.corDrop) { panel.hidden = true; return; }
      if (host.dataset.corDrop === 'closing') return;
      panel.inert = true;
      host.dataset.corDrop = 'closing';
      const finish = () => {
        panel.hidden = true;
        panel.inert = false;
        observer.disconnect();
        delete host.dataset.corDrop;
        delete host.dataset.corDropSide;
      };
      if (motionOff()) finish();
      else timer = setTimeout(finish, 230);
    }
  };
}
