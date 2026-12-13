(() => {
 const panel=document.querySelector('#aether-time-popover');if(!panel)return;
 const wheels=[...panel.querySelectorAll('[data-wheel]')], values=[0,0], pad=n=>String(n).padStart(2,'0');
 let trigger,input,timer,closing=false;
 const native=typeof panel.showPopover==='function';if(native)panel.popover='manual';
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
 function select(i,n,scroll=false){const w=wheels[i];n=Math.max(0,Math.min(w.children.length-1,n));values[i]=n;[...w.children].forEach((el,j)=>el.setAttribute('aria-selected',String(j===n)));w.setAttribute('aria-activedescendant',w.children[n].id);if(scroll)w.scrollTop=n*44;}
 wheels.forEach((w,i)=>{
  for(let n=0;n<(i?60:24);n++){const el=document.createElement('div');el.id='time-option-'+i+'-'+n;el.setAttribute('role','option');el.textContent=pad(n);el.addEventListener('click',()=>select(i,n,true));w.append(el);}
  w.addEventListener('scroll',()=>select(i,Math.round(w.scrollTop/44)),{passive:true});
  w.addEventListener('keydown',e=>{let n=values[i];if(e.key==='ArrowDown')n++;else if(e.key==='ArrowUp')n--;else if(e.key==='Home')n=0;else if(e.key==='End')n=w.children.length-1;else return;e.preventDefault();select(i,n,true);});
 });
 function position(){if(panel.hidden||closing||!trigger)return;const r=trigger.getBoundingClientRect(),v=window.visualViewport,x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight;panel.style.maxWidth=Math.max(0,w-16)+'px';panel.style.maxHeight=Math.max(0,h-16)+'px';panel.style.left=Math.max(x+8,Math.min(r.left,x+w-panel.offsetWidth-8))+'px';panel.dataset.placement=r.bottom+8+panel.offsetHeight<=y+h-8?'below':'above';panel.style.top=Math.max(y+8,Math.min(r.bottom+8+panel.offsetHeight<=y+h-8?r.bottom+8:r.top-panel.offsetHeight-8,y+h-panel.offsetHeight-8))+'px';}
 function finish(){clearTimeout(timer);if(native&&panel.matches(':popover-open'))panel.hidePopover();panel.hidden=true;panel.classList.remove('time-closing');panel.inert=false;closing=false;}
 function close(focus=false){if(panel.hidden||closing)return;trigger.setAttribute('aria-expanded','false');closing=true;if(focus)trigger.focus({preventScroll:true});if(reduced()){finish();return;}panel.inert=true;panel.classList.add('time-closing');timer=setTimeout(finish,250);}
 document.querySelectorAll('[data-time-input]').forEach(button=>button.addEventListener('click',()=>{if(!panel.hidden&&trigger===button&&!closing){close();return;}if(!panel.hidden){trigger.setAttribute('aria-expanded','false');finish();}trigger=button;input=document.getElementById(button.dataset.timeInput);const now=new Date(), parts=input.value?input.value.split(':').map(Number):[now.getHours(),now.getMinutes()];panel.hidden=false;if(native)panel.showPopover();button.setAttribute('aria-expanded','true');parts.forEach((n,i)=>select(i,n,true));position();wheels[0].focus({preventScroll:true});}));
 panel.querySelector('[data-time-apply]').addEventListener('click',()=>{input.value=values.map(pad).join(':');const label=trigger.querySelector('[data-calendar-value]');label.textContent=input.value;label.removeAttribute('data-empty');input.dispatchEvent(new Event('change',{bubbles:true}));close(true);});
 panel.querySelector('[data-time-cancel]').addEventListener('click',()=>close(true));
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&!closing){e.preventDefault();close(true);}});
 document.addEventListener('focusin',e=>{if(!panel.hidden&&!closing&&!panel.contains(e.target)&&!trigger.contains(e.target))close();});
 window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true});window.visualViewport?.addEventListener('resize',position);
})();