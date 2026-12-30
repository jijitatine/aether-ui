/* Framework-neutral WeatherWidget; data is supplied by the host, never fetched here. */
(function (root) {
  'use strict';
  const views = ['today', 'week', 'air'];
  const labels = ['Aujourd’hui', '7 jours', 'Air'];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const degree = n => Number.isFinite(n) ? Math.round(n) + '°' : '—';
  const value = (n, unit) => Number.isFinite(n) ? n.toLocaleString('fr-FR') + unit : '—';
  const dayIndex = (x, width) => clamp(Math.floor(x / Math.max(1, width) * 7), 0, 6);
  function chartPoints(days, key, width, height, bounds) {
    const low = bounds.min, range = Math.max(1, bounds.max - low);
    return days.map((d, i) => Number.isFinite(d[key]) ?
      { x: (i + .5) * width / 7, y: 12 + (height - 24) * (1 - (d[key] - low) / range) } : null);
  }
  function chartBounds(days) {
    const values = days.flatMap(d => [d.high, d.low]).filter(Number.isFinite);
    return values.length ? { min: Math.min(...values) - 2, max: Math.max(...values) + 2 } : { min: 0, max: 1 };
  }
  let sequence = 0;
  function create(container, data = {}, options = {}) {
    const id = 'aether-weather-' + (++sequence);
    const doc = container.ownerDocument;
    const win = doc.defaultView;
    const el = (tag, cls, txt) => {
      const node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (txt !== undefined) node.textContent = txt;
      return node;
    };
    const append = (parent, ...children) => { parent.append(...children); return parent; };
    const button = (cls, txt) => { const b = el('button', cls, txt); b.type = 'button'; return b; };
    const card = el('section', 'aether-weather-widget');
    card.setAttribute('aria-label', 'Météo – ' + (data?.location || 'Localisation inconnue'));
    container.replaceChildren(card);
    let shown = views.includes(options.view) ? views.indexOf(options.view) : 0;
    let requested = shown, selected = 0, brightness = Number.isFinite(options.brightness) ? Math.round(clamp(options.brightness, 0, 100)) : 65;
    let switching = false, disposed = false, animation;
    const announce = el('span', 'ww-sr');
    announce.setAttribute('aria-live', 'polite');
    const notify = () => options.onChange?.({ view: views[requested], dayIndex: selected, brightness });
    const screen = el('div', 'ww-screen');
    const unit = el('span','ww-unit','°C');
    const header = append(el('div', 'ww-head'), el('span','ww-city', data?.location || 'Météo'), unit);
    unit.hidden = shown === 2;
    const panels = el('div', 'ww-panels');
    append(screen, header, panels);
    append(card, screen, announce);
    const panel = index => {
      const p = el('section','ww-panel');
      p.id = id + '-panel-' + index;
      p.setAttribute('role','tabpanel');
      p.setAttribute('aria-labelledby',id + '-tab-' + index);
      p.dataset.active = String(index === shown);
      p.inert = index !== shown;
      p.setAttribute('aria-hidden',String(index !== shown));
      panels.append(p);
      return p;
    };
    const metric = (label, text) => append(el('div','ww-metric'),el('span','',label),el('strong','',text));
    const unavailable = (p, message) => append(p,el('p','ww-muted ww-status',message));
    const today = panel(0), week = panel(1), air = panel(2);
    const current = data?.current;
    append(today, el('h3','','Aujourd’hui'));
    if (current) {
      const hero = el('div','ww-today-main');
      const temp = append(el('div'),el('strong','ww-temperature',degree(current.temperature)),el('p','ww-condition',current.condition || 'Conditions indisponibles'),el('p','ww-muted','Ressenti ' + degree(current.feelsLike)));
      const art = el('div','ww-weather-art');
      art.setAttribute('aria-hidden','true');
      const sun = el('div','ww-sun');
      for (let i=0;i<8;i++) { const ray=el('i'); ray.style.setProperty('--ray',i); sun.append(ray); }
      // Decorative original CSS illustration; only displayed for supplied sunny / partly cloudy conditions.
      if (['sunny','partly-cloudy'].includes(current.icon)) art.append(sun);
      if (['cloudy','partly-cloudy'].includes(current.icon)) art.append(el('div','ww-cloud'));
      append(hero,temp);
      if (art.childElementCount) hero.append(art);
      append(today,hero,append(el('div','ww-metrics'),metric('Max. / Min.',degree(current.high)+' / '+degree(current.low)),metric('Vent',value(current.wind,' km/h'))));
    } else unavailable(today, options.status === 'loading' ? 'Chargement de la météo…' : options.status === 'error' ? 'Météo indisponible.' : 'Aucune donnée météo.');
    const days = Array.isArray(data?.forecast) && data.forecast.length === 7 ? data.forecast : [];
    append(week, el('h3','','Les 7 prochains jours'));
    let canvas, guide, dot, plot, dayButtons = [], readout;
    function draw() {
      if (!canvas || disposed) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr=win.devicePixelRatio || 1;
      canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
      const ctx=canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr,dpr);
      const colors=win.getComputedStyle(card);
      const accent=colors.getPropertyValue('--aether-semantic-accent').trim(),
        secondary=colors.getPropertyValue('--aether-semantic-text-secondary').trim(),
        surface=colors.getPropertyValue('--aether-semantic-surface').trim(),
        border=colors.getPropertyValue('--aether-semantic-border').trim();
      const bounds=chartBounds(days);
      ctx.strokeStyle=border; ctx.globalAlpha=.5; ctx.lineWidth=1;
      [0.25,.5,.75].forEach(r=>{ctx.beginPath();ctx.moveTo(0,height*r);ctx.lineTo(width,height*r);ctx.stroke();});
      ctx.globalAlpha=1;
      const highs=chartPoints(days,'high',width,height,bounds);
      const lows=chartPoints(days,'low',width,height,bounds);
      function line(points,color,dashed) {
        ctx.strokeStyle=color; ctx.lineWidth=dashed?1.5:2.5;
        ctx.setLineDash(dashed?[3,5]:[]); ctx.lineCap='round'; ctx.lineJoin='round';
        ctx.beginPath();
        let prev=null;
        points.forEach(p=>{
          if (!p) { prev=null; return; }
          if (!prev) ctx.moveTo(p.x,p.y);
          else {const mid=(prev.x+p.x)/2; ctx.bezierCurveTo(mid,prev.y,mid,p.y,p.x,p.y);}
          prev=p;
        });
        ctx.stroke(); ctx.setLineDash([]);
        points.forEach(p=>{if(!p)return;ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fillStyle=surface;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();});
      }
      line(lows,secondary,true); line(highs,accent,false);
      const point=highs[selected];
      dot.hidden=!point;
      if(point) { plot.style.setProperty('--ww-dot-x',point.x/width*100+'%');plot.style.setProperty('--ww-dot-y',point.y/height*100+'%'); }
    }
    function selectDay(i, report = true) {
      if (!days.length || i === selected && report) return;
      selected = i;
      dayButtons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      plot.style.setProperty('--ww-day',i);
      const d=days[i];
      readout.textContent=(d.label || d.day || 'Jour '+(i+1))+' · Max. '+degree(d.high)+' · Min. '+degree(d.low);
      const bounds=chartBounds(days);
      const point=chartPoints(days,'high',plot.clientWidth,plot.clientHeight,bounds)[i];
      dot.hidden=!point;
      if (point && plot.clientWidth && plot.clientHeight) {
        plot.style.setProperty('--ww-dot-x',point.x/plot.clientWidth*100+'%');
        plot.style.setProperty('--ww-dot-y',point.y/plot.clientHeight*100+'%');
      }
      if(report) { announce.textContent=readout.textContent; notify(); }
    }
    if(days.length) {
      readout=el('p','ww-muted');
      const legend=append(el('div','ww-chart-legend'),append(el('span'),el('i'),doc.createTextNode('Max.')),append(el('span'),el('i'),doc.createTextNode('Min.')));
      plot=el('div','ww-chart'); canvas=el('canvas'); canvas.setAttribute('aria-hidden','true');
      guide=el('div','ww-guide'); guide.setAttribute('aria-hidden','true');
      dot=el('div','ww-dot');dot.setAttribute('aria-hidden','true');
      append(plot,guide,canvas,dot);
      const grid=el('div','ww-day-grid');
      days.forEach((d,i)=>{
        const b=button('ww-day');
        append(b,el('span','',d.day || String(i+1)),el('strong','',degree(d.high)),el('span','',degree(d.low)));
        b.setAttribute('aria-label',(d.label||d.day||'Jour '+(i+1))+', maximum '+degree(d.high)+', minimum '+degree(d.low));
        b.addEventListener('click',()=>selectDay(i));
        b.addEventListener('focus',()=>selectDay(i));
        grid.append(b);dayButtons.push(b);
      });
      const choose=e=>selectDay(dayIndex(e.clientX-plot.getBoundingClientRect().left,plot.clientWidth));
      // Pointer exploration leaves vertical scrolling and pinch zoom to the browser.
      plot.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons===1)choose(e);});
      plot.addEventListener('pointerdown',choose);
      append(week,readout,legend,plot,grid);
      selectDay(0,false);
    } else unavailable(week,'Prévisions indisponibles.');
    const a=data?.air;
    append(air,el('h3','','Qualité de l’air'));
    if(a) {
      const stat=append(el('div','ww-air-main'),el('strong','ww-air-value',value(a.index,'')),append(el('div'),el('div','ww-air-status',a.label || 'Non renseignée'),el('div','ww-muted',a.scaleLabel || 'Indice de qualité de l’air')));
      // Host supplies index definition, rating and scale position; no regulatory assumptions.
      const scale=el('div','ww-air-scale');scale.setAttribute('aria-hidden','true');
      for(let i=0;i<5;i++){const tick=el('i');tick.dataset.current=String(i===a.level);scale.append(tick);}
      if(['success','warning','danger'].includes(a.tone))stat.querySelector('.ww-air-status').style.color='var(--aether-semantic-'+a.tone+')';
      append(air,stat,scale,append(el('div','ww-metrics'),metric('PM2,5',value(a.pm25,' µg/m³')),metric('CO₂ (capteur)',value(a.co2,' ppm')),metric('Humidité',value(a.humidity,' %')),metric('Pression',value(a.pressure,' hPa'))));
    } else unavailable(air,'Mesures de qualité de l’air indisponibles.');
    const tablist=el('div','ww-tabs');tablist.setAttribute('role','tablist');tablist.setAttribute('aria-label','Vue météo');
    const indicator=el('span','ww-tab-indicator');indicator.setAttribute('aria-hidden','true');tablist.append(indicator);
    const tabs=labels.map((label,i)=>{
      const b=button('ww-tab');
      const icon=el('span','ww-tab-icon',['☀','⌁','≋'][i]);icon.setAttribute('aria-hidden','true');
      append(b,icon,doc.createTextNode(label));b.id=id+'-tab-'+i;
      b.setAttribute('role','tab');b.setAttribute('aria-controls',id+'-panel-'+i);
      b.addEventListener('click',()=>setView(i));
      b.addEventListener('keydown',e=>{
        let next;
        if(e.key==='ArrowRight')next=(i+1)%3;else if(e.key==='ArrowLeft')next=(i+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;else return;
        e.preventDefault();tabs[next].focus();setView(next);
      });
      tablist.append(b);return b;
    });
    function updateTabs() {
      tablist.style.setProperty('--ww-tab',requested);
      tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===requested));b.tabIndex=i===requested?0:-1;});
    }
    const allPanels=[today,week,air];
    const reduced=()=>win.matchMedia('(prefers-reduced-motion: reduce)').matches||!!card.closest('[data-motion="off"]');
    function activate(i) {
      allPanels.forEach((p,j)=>{p.dataset.active=String(i===j);p.inert=i!==j;p.setAttribute('aria-hidden',String(i!==j));});
      shown=i;
      unit.hidden = i === 2;
      if(i===1)draw();
    }
    function duration() {
      const token=win.getComputedStyle(card).getPropertyValue('--aether-duration-fast').trim();
      return parseFloat(token)*(token.endsWith('ms')?1:1000)||180;
    }
    async function animate(p,frames) {
      if(reduced()||typeof p.animate!=='function')return;
      animation=p.animate(frames,{duration:duration(),easing:'cubic-bezier(.22,1,.36,1)'});
      try{await animation.finished;}catch(_){/* cancelled when preferences change or widget is destroyed */}
      animation=null;
    }
    async function transition() {
      if(switching||disposed)return;
      switching=true;
      while(shown!==requested&&!disposed) {
        if(reduced()){activate(requested);break;}
        const outgoing=allPanels[shown], dir=requested>shown?1:-1;
        outgoing.inert=true;outgoing.setAttribute('aria-hidden','true');
        await animate(outgoing,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX('+(-dir*8)+'px)'}]);
        if(disposed)break;
        activate(requested);
        await animate(allPanels[shown],[{opacity:0,transform:'translateX('+(dir*8)+'px)'},{opacity:1,transform:'translateX(0)'}]);
      }
      switching=false;
    }
    function setView(i) {
      if(i===requested)return;
      requested=i;updateTabs();
      if(allPanels[shown].contains(doc.activeElement))tabs[i].focus();
      notify();transition();
    }
    append(card,tablist);
    updateTabs();
    const light=el('div','ww-light'), range=el('input'), output=el('output');
    range.type='range';range.min='0';range.max='100';range.step='1';range.id=id+'-brightness';
    range.value=String(brightness);
    const label=append(el('label'),doc.createTextNode('Luminosité'),output);
    label.htmlFor=range.id;output.htmlFor=range.id;
    function setBrightness(n, report) {
      brightness=Math.round(clamp(n,0,100));
      card.style.setProperty('--ww-brightness',brightness+'%');
      output.textContent=brightness+' %';range.value=String(brightness);range.setAttribute('aria-valuetext',brightness+' pour cent');
      if(report)notify();
    }
    range.addEventListener('input',()=>setBrightness(Number(range.value),true));setBrightness(brightness,false);
    const ticks=el('div','ww-ticks');ticks.setAttribute('aria-hidden','true');for(let i=0;i<11;i++)ticks.append(el('i'));
    append(light,label,range,ticks);append(card,light);
    if(options.demo)card.append(el('p','ww-demo-note','Données fictives · Démonstration'));
    const resize=win.ResizeObserver&&canvas?new win.ResizeObserver(draw):null;
    resize?.observe(canvas);
    const theme=new win.MutationObserver(()=>{draw();if(reduced())animation?.cancel();});
    theme.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme','data-motion','data-palette']});
    const mq=win.matchMedia('(prefers-reduced-motion: reduce)');
    const motionChange=()=>{if(reduced())animation?.cancel();};
    mq.addEventListener?.('change',motionChange);
    if(canvas)draw();
    return {setView:view=>{if(views.includes(view))setView(views.indexOf(view));},setBrightness:n=>{if(Number.isFinite(n))setBrightness(n,true);},destroy(){disposed=true;animation?.cancel();resize?.disconnect();theme.disconnect();mq.removeEventListener?.('change',motionChange);card.remove();}};
  }
  const demo = {
    location:'Aix-en-Provence',
    current:{temperature:14,feelsLike:12,condition:'Éclaircies',icon:'partly-cloudy',high:16,low:7,wind:12},
    forecast:[{day:'Mer.',label:'Mercredi',high:16,low:7},{day:'Jeu.',label:'Jeudi',high:17,low:8},{day:'Ven.',label:'Vendredi',high:19,low:9},{day:'Sam.',label:'Samedi',high:15,low:8},{day:'Dim.',label:'Dimanche',high:13,low:5},{day:'Lun.',label:'Lundi',high:15,low:6},{day:'Mar.',label:'Mardi',high:18,low:8}],
    air:{index:2,label:'Bon',scaleLabel:'Échelle de démonstration 1–5',level:1,tone:'success',pm25:7,co2:425,humidity:57,pressure:1022}
  };
  if(typeof module!=='undefined'&&module.exports)module.exports={chartPoints,chartBounds,dayIndex,degree};
  if(root&&root.document) {
    root.AetherWeatherWidget={create};
    function init(){root.document.querySelectorAll('[data-weather-widget-demo]').forEach(node=>create(node,demo,{demo:true}));}
    if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  }
})(typeof window!=='undefined'?window:null);
