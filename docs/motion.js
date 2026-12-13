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

(() => {
  document.querySelectorAll('dialog').forEach(dialog => {
    const nativeClose = dialog.close.bind(dialog);
    let closing = false, timer;
    dialog.close = (...args) => {
      if (!dialog.open || closing) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || dialog.closest('[data-motion="off"]')) { nativeClose(...args); return; }
      closing = true;
      dialog.classList.add('motion-closing');
      const duration = parseFloat(getComputedStyle(dialog).getPropertyValue('--aether-duration-normal')) || 350;
      timer = setTimeout(() => {
        if (dialog.open) nativeClose(...args);
        dialog.classList.remove('motion-closing');
        closing = false;
      }, duration);
    };
    dialog.addEventListener('cancel', event => {
      if (event.defaultPrevented) return;
      event.preventDefault(); dialog.close();
    });
    dialog.addEventListener('submit', event => {
      if (event.defaultPrevented || !(event.target instanceof HTMLFormElement)) return;
      const method = event.submitter?.getAttribute('formmethod') || event.target.getAttribute('method');
      if (method?.toLowerCase() !== 'dialog') return;
      event.preventDefault(); dialog.close(event.submitter?.value ?? '');
    });
    dialog.addEventListener('close', () => {clearTimeout(timer);closing=false;dialog.classList.remove('motion-closing');});
  });
})();

/* Visual-only exit snapshots: original controls hide immediately, preserving
   keyboard, ARIA, focus restoration and rapid reopen behavior. */
(() => {
  const selector='.select-popover,.combobox-popup,.combobox-popover,.action-menu-popup,.calendar-popover:not(.aether-time-popover),.tab-panel,[data-stepper-panel],.feedback-alert';
  const snapshots=new WeakMap(), exits=new WeakMap();
  const enabled=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.closest('[data-motion="off"]');
  const capture=el=>{
    if(el.hidden || !el.getClientRects().length)return;
    const rect=el.getBoundingClientRect();
    const clone=el.cloneNode(true);
    clone.classList.add('motion-exit-snapshot');
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
    clone.setAttribute('aria-hidden','true');clone.inert=true;
    const style=getComputedStyle(el);
    Object.assign(clone.style,{position:'fixed',inset:'auto',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:'0',boxSizing:'border-box',zIndex:'10000',pointerEvents:'none',background:style.background,border:style.border,borderRadius:style.borderRadius,boxShadow:style.boxShadow,color:style.color,overflow:'hidden'});
    snapshots.set(el,clone);
  };
  const cancel=el=>{exits.get(el)?.remove();exits.delete(el);};
  const exit=el=>{
    cancel(el);
    const clone=snapshots.get(el);snapshots.delete(el);
    if(!clone||!enabled())return;
    // Avoid painting outside a native modal top layer.
    const host=el.closest('dialog[open]')||document.body;
    clone.hidden=false;
    const content=el.matches('.tab-panel,[data-stepper-panel]');
    clone.style.animation=(el.matches('.action-menu-popup')?'aether-shutter-out':content?'aether-content-exit':'aether-overlay-exit')+' var(--aether-duration-normal) var(--motion-exit-ease) both';
    host.append(clone);exits.set(el,clone);
    clone.addEventListener('animationend',()=>{clone.remove();if(exits.get(el)===clone)exits.delete(el);},{once:true});
    setTimeout(()=>{clone.remove();if(exits.get(el)===clone)exits.delete(el);},parseFloat(getComputedStyle(clone).getPropertyValue('--aether-duration-normal'))+150 || 650);
  };
  const elements=[...document.querySelectorAll(selector)];
  // Capture before the synchronous handlers change hidden state.
  const before=()=>{if(enabled())elements.forEach(capture);};
  ['pointerdown','click','keydown','focusin','input'].forEach(type=>document.addEventListener(type,before,true));
  const observer=new MutationObserver(records=>records.forEach(({target})=>{
    if(target.hidden)exit(target);else{cancel(target);requestAnimationFrame(()=>capture(target));}
  }));
  elements.forEach(el=>{observer.observe(el,{attributes:true,attributeFilter:['hidden']});capture(el);});
  window.addEventListener('resize',()=>elements.forEach(capture));
})();

/* Native details: keep content visible during the closing animation. */
document.querySelectorAll('details').forEach(details=>{
 const summary=details.querySelector(':scope > summary');if(!summary)return;
 let animation;
 summary.addEventListener('click',event=>{
  if(!details.open||matchMedia('(prefers-reduced-motion: reduce)').matches||details.closest('[data-motion="off"]'))return;
  event.preventDefault();if(animation)return;
  const from=details.getBoundingClientRect().height,to=summary.getBoundingClientRect().height+parseFloat(getComputedStyle(details).paddingTop)+parseFloat(getComputedStyle(details).paddingBottom);
  details.style.overflow='hidden';
  animation=details.animate([{height:from+'px'},{height:to+'px'}],{duration:parseFloat(getComputedStyle(details).getPropertyValue('--aether-duration-normal'))||350,easing:'cubic-bezier(.4,0,.7,1)'});
  animation.onfinish=()=>{details.open=false;details.style.removeProperty('overflow');animation=null;};
 });
});
