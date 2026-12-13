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

(() => {
  const groups = [...document.querySelectorAll('.card-stage, #chart')];
  const replay = group => {
    const cards = [...group.querySelectorAll('.sample-card')];
    group.classList.remove('motion-chart');
    cards.forEach(card => card.classList.remove('aether-motion-enter'));
    void group.offsetWidth;
    cards.forEach((card,index) => {card.style.setProperty('--motion-index',Math.min(index,6));card.classList.add('aether-motion-enter');});
    if(group.id==='chart') group.classList.add('motion-chart');
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if(entry.isIntersecting){replay(entry.target);observer.unobserve(entry.target);}
    }),{threshold:.15});
    groups.forEach(group=>observer.observe(group));
  }
  const toggle=document.querySelector('[data-motion-toggle]');
  toggle?.addEventListener('change',()=>{document.documentElement.dataset.motion=toggle.checked?'on':'off';});
  document.querySelector('[data-motion-replay]')?.addEventListener('click',()=>{
    groups.forEach(replay);
    const skeleton=document.querySelector('.motion-skeleton');
    skeleton?.classList.remove('is-running');
    if(skeleton){void skeleton.offsetWidth;skeleton.classList.add('is-running');}
  });
  document.querySelectorAll('#card,#chart').forEach(section=>{
    const button=document.createElement('button');button.type='button';button.className='button secondary small';button.textContent='Rejouer';
    button.addEventListener('click',()=>replay(section.id==='card'?section.querySelector('.card-stage'):section));
    section.querySelector('.component-heading')?.append(button);
  });
})();
