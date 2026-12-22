const root = document.querySelector('.cor-dashboard');
if (root) {
  const datasets = {
    day:{labels:['8 h','9 h','10 h','11 h','12 h','13 h','14 h'], values:[10,25,30,18,8,7,12], target:30, max:50, sessions:4, average:'16 min', series:'1 jour'},
    week:{labels:['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'], values:[150,130,165,240,160,105,170], target:180, max:300, sessions:27, average:'2 h 40', series:'6 jours'},
    month:{labels:['1–4','5–8','9–12','13–16','17–20','21–24','25–28'], values:[520,660,575,740,520,380,480], target:600, max:1000, sessions:89, average:'2 h 23', series:'6 jours'}
  };
  const fullWeek=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
  const duration = n => n<60 ? n+' min' : Math.floor(n/60)+' h'+(n%60?' '+String(n%60).padStart(2,'0'):'');
  let current = 'week';
  const levels = [...root.querySelectorAll('.cor-plot button')];
  const period = [...root.querySelectorAll('.cor-period button')];
  function draw(){
    const d = datasets[current];
    period.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.period===current)));
    root.querySelector('.cor-metric').textContent=duration(d.values.reduce((a,b)=>a+b,0));
    root.querySelector('.cor-target').textContent='Objectif '+duration(d.target);
    root.querySelector('.cor-readout').textContent='Sélectionne une capsule pour voir sa durée.';
    for(const key of ['sessions','average','series']) root.querySelector('[data-cor-'+key+']').textContent=d[key];
    levels.forEach((b,i)=>{
      b.lastElementChild.textContent=d.labels[i];
      b.style.setProperty('--level',d.values[i]/d.max*100+'%');
      b.setAttribute('aria-label',(current==='week'?fullWeek[i]:d.labels[i])+' : '+duration(d.values[i]));
      b.setAttribute('aria-pressed','false');
    });
  }
  period.forEach(b=>b.addEventListener('click',()=>{current=b.dataset.period;draw()}));
  levels.forEach(b=>b.addEventListener('click',()=>{
    for(const item of levels) item.setAttribute('aria-pressed',String(item===b));
    root.querySelector('.cor-readout').textContent=b.getAttribute('aria-label');
  }));
  draw();
}
