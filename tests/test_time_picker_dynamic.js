// Exercise the shared picker controller with a minimal DOM contract. No browser is required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function run(path) {
  function node(extra = {}) {
    const attributes = new Map(), listeners = new Map();
    return {
      dataset: {}, style: {}, value: '', hidden: false, children: [],
      classList: { add() {}, remove() {} },
      setAttribute(k,v) { attributes.set(k,String(v)); },
      getAttribute(k) { return attributes.get(k) ?? null; },
      removeAttribute(k) { attributes.delete(k); },
      hasAttribute(k) { return attributes.has(k); },
      addEventListener(type, fn) { const list=listeners.get(type)||[]; list.push(fn); listeners.set(type,list); },
      emit(type, target=this, extra={}) {
        for(const fn of listeners.get(type)||[]) fn({target, preventDefault(){}, ...extra});
      },
      dispatchEvent(event) { this.emit(event.type); },
      getBoundingClientRect() { return {left:20,right:320,width:300,top:100,bottom:148}; },
      focus() {}, select() {}, contains(other) {return this===other||this.children.includes(other);},
      ...extra
    };
  }
  const doc = node(), cancel = node(), h2 = node();
  const fields = [node(),node()];
  fields.forEach(f=>{f.parentElement={querySelectorAll:()=>[]};f.setCustomValidity=()=>{};f.validity={valid:true};});
  const form = node({querySelectorAll: q=>q==='[data-time-part]'?fields:[]});
  const panel = node({hidden:true, offsetWidth:300,offsetHeight:250,children:[form,h2,cancel],
    querySelector:q=>q==='form'?form:q==='h2'?h2:cancel
  });
  const targets = new Map();
  doc.querySelector=q=>q==='#aether-time-popover'?panel:null;
  doc.getElementById=id=>targets.get(id);
  doc.documentElement={dataset:{}};
  const win = node({
    corailPickerDraft(_panel, trigger) {
      const label=trigger.querySelector();
      const original=label.textContent, empty=label.hasAttribute('data-empty');
      let active=true;
      return {
        show(text){if(active){label.textContent=text;label.removeAttribute('data-empty');}},
        cancel(){if(active){active=false;label.textContent=original;if(empty)label.setAttribute('data-empty','');}},
        accept(){active=false;}
      };
    }
  });
  vm.runInNewContext(fs.readFileSync(path,'utf8'),{
    document:doc,window:win,innerWidth:390,innerHeight:900,
    matchMedia:()=>({matches:true}),clearTimeout(){},setTimeout(){},
    Event:class {constructor(type){this.type=type;}}
  });
  // These controls are inserted after the controller has loaded.
  function add(id, time='') {
    const label=node({textContent:time||'Choisir une heure'});
    if(!time)label.setAttribute('data-empty','');
    const trigger=node({dataset:{timeInput:id}, querySelector:()=>label});
    trigger.setAttribute('aria-expanded','false');
    trigger.closest=selector=>selector==='[data-time-input]'?trigger:null;
    const input=node({value:time});
    targets.set(id,input);
    return {trigger,input,label};
  }
  const booking=add('booking','09:15'), agenda=add('agenda');
  const choose=(h,m)=>{fields[0].value=h;fields[1].value=m;fields[1].emit('input');};
  const open=item=>doc.emit('click',item.trigger);
  open(agenda);assert.equal(panel.hidden,false);
  assert.equal(agenda.trigger.getAttribute('aria-expanded'),'true');
  choose('18','51');
  assert.equal(agenda.label.textContent,'18:51');
  assert.equal(agenda.input.value,''); // Draft must never commit early.
  cancel.emit('click');
  assert.equal(panel.hidden,true);
  assert.equal(agenda.label.textContent,'Choisir une heure');
  assert.equal(agenda.label.hasAttribute('data-empty'),true);
  open(agenda);choose('18','51');form.emit('submit');
  assert.equal(agenda.input.value,'18:51');
  assert.equal(agenda.trigger.getAttribute('aria-expanded'),'false');
  assert.equal(panel.hidden,true);
  open(agenda);choose('20','30');
  win.AetherTimePicker.dismiss(agenda.trigger);
  assert.equal(panel.hidden,true);
  assert.equal(agenda.label.textContent,'18:51');
  assert.equal(agenda.input.value,'18:51');
  open(agenda);choose('10','00');open(booking);
  assert.equal(agenda.input.value,'18:51');
  assert.equal(agenda.label.textContent,'18:51');
  assert.equal(agenda.trigger.getAttribute('aria-expanded'),'false');
  assert.equal(booking.trigger.getAttribute('aria-expanded'),'true');
  win.AetherTimePicker.dismiss(agenda.trigger);assert.equal(panel.hidden,false);
  doc.emit('keydown',doc,{key:'Escape'});
  assert.equal(panel.hidden,true);
  assert.equal(booking.input.value,'09:15');
  assert.equal(booking.label.textContent,'09:15');
  agenda.trigger.disabled=true;open(agenda);assert.equal(panel.hidden,true);
}
run('docs/time-picker.js');
run('docs/corail/time-picker.js');
