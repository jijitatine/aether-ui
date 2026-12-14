export function createToast() {
  const container = document.createElement('div');
  container.innerHTML = '<div class="sr-only" role="status"></div><div class="sr-only" role="alert"></div><div class="toast-stack" role="region" aria-label="Notifications"></div>';
  document.body.append(container);
  const [status, urgent, stack] = container.children;
  const icons = {info:'i',success:'✓',warning:'!',danger:'×'};
  const queue = [];
  const wallet = document.createElement('div');
  wallet.className = 'toast-wallet';
  wallet.hidden = true;
  stack.after(wallet);
  const dock = document.createElement('div');
  dock.className = 'toast-dock';
  stack.before(dock);
  dock.append(stack,wallet);
  function renderWallet(){
    wallet.hidden = !queue.length;
    wallet.replaceChildren();
    for(let i=0;i<Math.min(queue.length,3);i++){
      const card=document.createElement('div');
      card.className='toast-wallet-card';
      card.style.setProperty('--wallet-depth',i);
      card.dataset.tone=queue[i].tone;
      card.setAttribute('aria-hidden','true');
      wallet.append(card);
    }
    if(queue.length){
      const count=document.createElement('span');
      count.className='toast-wallet-count';
      count.textContent=queue.length+' notification'+(queue.length>1?'s':'')+' en attente';
      wallet.append(count);
    }
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
  function drain() {
    while (stack.children.length < 3 && queue.length) mount(queue.shift());
    renderWallet();
  }
  function mount({trigger,tone,title,message}) {
    const toast = document.createElement('div');
    toast.className = 'feedback feedback-toast';
    toast.dataset.tone = tone;
    toast.innerHTML = '<span class="feedback-icon" aria-hidden="true"></span><div class="feedback-copy"><strong></strong><p></p></div><button class="feedback-close" type="button" aria-label="Fermer la notification">×</button>';
    toast.querySelector('.feedback-icon').textContent = icons[tone] || 'i';
    toast.querySelector('strong').textContent = title;
    const detail = toast.querySelector('p'); detail.textContent = message; detail.hidden = !message;
    let timer, closing=false, drag=null;
    function schedule() {
      clearTimeout(timer);
      if (!closing && !drag && ['info','success'].includes(tone) && !toast.matches(':hover,:focus-within')) timer=setTimeout(()=>dismiss(),6000);
    }
    function dismiss(direction=0) {
      if(closing)return;
      closing=true;clearTimeout(timer);
      if(toast.contains(document.activeElement) && trigger?.isConnected) trigger.focus({preventScroll:true});
      toast.inert=true;
      const remove=()=>{
        const siblings=[...stack.children].filter(el=>el!==toast);
        const before=siblings.map(el=>el.getBoundingClientRect().top);
        toast.remove();
        if(!reduced()) siblings.forEach((el,i)=>{
          const dy=before[i]-el.getBoundingClientRect().top;
          if(dy) el.animate([{translate:'0 '+dy+'px'},{translate:'0 0px'}],{duration:250,easing:'ease-out'});
        });
        drain();
      };
      if(reduced()){remove();return;}
      const from=getComputedStyle(toast).transform;
      toast.style.animation='none';
      const animation=toast.animate([{transform:from,opacity:1},{transform:direction?'translateX('+direction*(toast.offsetWidth+40)+'px)':'translateY(12px) scale(.97)',opacity:0}],{duration:200,easing:'ease-in',fill:'forwards'});
      animation.finished.then(remove,remove);
    }
    toast.querySelector('button').addEventListener('click',()=>dismiss());
    toast.addEventListener('pointerenter',()=>clearTimeout(timer));
    toast.addEventListener('pointerleave',schedule);
    toast.addEventListener('focusin',()=>clearTimeout(timer));
    toast.addEventListener('focusout',()=>queueMicrotask(schedule));
    toast.addEventListener('pointerdown',e=>{
      if(closing || e.pointerType!=='touch' || e.target.closest('button'))return;
      clearTimeout(timer);drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0};
      toast.setPointerCapture(e.pointerId);
    });
    toast.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>12&&!drag.dx){drag=null;schedule();return;}
      drag.dx=dx;toast.style.animation='none';toast.style.transition='none';
      toast.style.transform='translateX('+dx+'px)';toast.style.opacity=String(Math.max(.35,1-Math.abs(dx)/toast.offsetWidth));
    });
    function release(e,cancel=false){
      if(!drag||drag.id!==e.pointerId)return;
      const dx=drag.dx;drag=null;
      if(!cancel&&Math.abs(dx)>=Math.min(90,toast.offsetWidth*.3)){dismiss(Math.sign(dx));return;}
      toast.style.transition=reduced()?'none':'transform 180ms ease-out, opacity 180ms ease-out';
      toast.style.transform='';toast.style.opacity='';schedule();
    }
    toast.addEventListener('pointerup',e=>release(e));
    toast.addEventListener('pointercancel',e=>release(e,true));
    toast.addEventListener('lostpointercapture',e=>release(e,true));
    stack.append(toast);
    const announcement=tone==='danger'?urgent:status;
    announcement.textContent=message?title+'. '+message:title;
    schedule();
  }
  return (trigger,tone,title,message='')=>{queue.push({trigger,tone,title,message});drain();};
}
