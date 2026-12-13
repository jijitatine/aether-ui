// Animate data arrival without delaying insertion or accessibility announcements.
(() => {
  const bodies = document.querySelectorAll('[data-table-rows], #product-rows');
  const animate = body => {
    if (body.hidden || body.closest('[aria-busy="true"]')) return;
    const rows = [...body.rows].filter(row => !row.hidden && row.cells.length > 1);
    rows.forEach(row => row.classList.remove('aether-motion-row'));
    void body.offsetWidth;
    rows.forEach((row,index) => {
      row.style.setProperty('--motion-index', Math.min(index, 6));
      row.classList.add('aether-motion-row');
    });
  };
  bodies.forEach(body => {
    new MutationObserver(() => animate(body)).observe(body,{childList:true});
    animate(body);
  });
  const demo = document.querySelector('#table');
  if (demo) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button secondary small';
    button.textContent = 'Rejouer l’animation';
    button.addEventListener('click', () => bodies.forEach(animate));
    demo.querySelector('.component-heading').append(button);
  }
})();
