'use strict';
// The text shortcuts dialog: each row is a name, a key, a switch and the text the key pastes in other programs.
// Nothing is changed in Windows until "Save" is pressed; then the keys are taken and the list is written to the profile.
(()=>{
 const {t}=window.OrinText,bridge=window.orinHost,$=id=>document.getElementById(id),list=$('shortcutList');
 let state=null,draft=null,dirty=false,picking=null;
 const box=window.OrinDialog($('shortcutOverlay'),{onClose:()=>{if(picking)void stopPicking();}});
 const node=(tag,cls='',text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
 function button(text,run,cls=''){const el=node('button','button '+cls,text);el.type='button';el.addEventListener('click',run);return el;}
 const say=(text,bad=false)=>{$('shortcutNote').textContent=text;$('shortcutNote').style.color=bad?'':'var(--bone-dim)';};
 const touched=()=>{dirty=true;say(t('short.unsaved'));};
 const keyName=key=>window.OrinKeys.keyName(key);

 function status(row){
  const saved=state?.config.shortcuts.find(r=>r.id===row.id),same=saved&&saved.enabled===row.enabled&&saved.key===row.key&&saved.text===row.text&&saved.label===row.label;
  const reg=state?.registrations.find(r=>r.id===row.id);
  if(!same)return[t('short.unsaved'),false];if(!row.enabled)return[t('short.off'),false];
  if(state.capture)return[t('short.waiting'),false];if(reg?.message)return[reg.message,true];return[reg?.registered?t('short.active'):t('short.off'),false];
 }
 function rowView(row){
  const el=node('fieldset','shortcut-row');el.dataset.id=row.id;
  const name=node('input');Object.assign(name,{type:'text',maxLength:80,value:row.label,spellcheck:false});name.setAttribute('aria-label',t('short.name'));name.addEventListener('input',()=>{row.label=name.value;touched();});
  const mine=picking===row.id,key=button(mine?t('key.press'):row.key?keyName(row.key):t('short.pickKey'),()=>mine?void stopPicking():void startPicking(row.id),mine?'capturing':'');key.dataset.key=row.id;
  const sw=node('span','switch'),on=node('input');Object.assign(on,{type:'checkbox',checked:row.enabled});on.setAttribute('aria-label',t('short.enabled',{name:row.label||t('short.newName')}));
  on.addEventListener('change',()=>{row.enabled=on.checked;touched();draw();});sw.append(on,node('i'));
  let sure=false;const remove=button(t('short.remove'),()=>{if(!sure){sure=true;remove.textContent=t('short.removeSure');remove.classList.add('is-danger');return;}draft={...draft,shortcuts:draft.shortcuts.filter(r=>r!==row)};touched();draw();$('shortcutAdd').focus();});
  const top=node('div','top');top.append(name,key,sw,remove);
  const text=node('textarea');Object.assign(text,{maxLength:100000,value:row.text,placeholder:t('short.textHint'),spellcheck:false});text.setAttribute('aria-label',t('short.text'));text.addEventListener('input',()=>{row.text=text.value;touched();});
  const [words,bad]=status(row),note=node('small',bad?'is-bad':'',words);
  el.append(top,text,note);return el;
 }
 function draw(){
  if(!draft)return;const focused=document.activeElement,at=focused?.closest?.('.shortcut-row')?.dataset.id,kind=focused?.tagName,keyId=focused?.dataset?.key;
  list.replaceChildren(...(draft.shortcuts.length?draft.shortcuts.map(rowView):[node('p','empty',t('short.none'))]));
  $('shortcutHelper').hidden=state?.available!==false;$('shortcutSave').disabled=!dirty||!!state?.loadError;
  if(keyId)list.querySelector(`[data-key="${keyId}"]`)?.focus();else if(at&&kind)list.querySelector(`[data-id="${at}"] ${kind.toLowerCase()}`)?.focus();
 }
 // ---------- picking a key: every key of the desk rests meanwhile ----------
 async function startPicking(id){if(picking)return;picking=id;await bridge.captureKeys(true);say(t('key.press'));draw();list.querySelector(`[data-key="${id}"]`)?.focus();}
 async function stopPicking(){picking=null;await bridge.captureKeys(false);draw();}
 document.addEventListener('keydown',async event=>{
  if(!picking||$('shortcutOverlay').hidden)return;event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
  if(event.key==='Escape'){const id=picking;await stopPicking();say('');list.querySelector(`[data-key="${id}"]`)?.focus();return;}
  const value=window.OrinKeys.pressed(event);if(!value)return;const id=picking,row=draft.shortcuts.find(r=>r.id===id);
  if(row){row.key=value;row.enabled=true;touched();}await stopPicking();list.querySelector(`[data-key="${id}"]`)?.focus();
 },true);

 async function load(){
  try{state=await bridge.getShortcuts();}catch{say(t('short.err.read'),true);return;}
  if(!dirty)draft=structuredClone(state.config);
  if(state.loadError)say(state.loadError,true);else if(!dirty)say('');draw();
 }
 function add(){
  if(!draft)return;const row={id:crypto.randomUUID(),label:t('short.newName'),enabled:false,key:'',text:''};
  draft={...draft,shortcuts:[...draft.shortcuts,row]};touched();draw();list.querySelector(`[data-id="${row.id}"] input[type="text"]`)?.select();
 }
 async function save(){
  if(!draft||picking)return;$('shortcutSave').disabled=true;
  let result;try{result=await bridge.saveShortcuts(draft);}catch{result={ok:false,message:t('short.err.save')};}
  if(result.ok){state=result.state;draft=structuredClone(state.config);dirty=false;say(result.message);draw();return;}
  say(result.message,true);draw();if(result.rowId)list.querySelector(`[data-id="${result.rowId}"] [data-key]`)?.focus();
 }
 $('shortcutAdd').addEventListener('click',add);$('shortcutSave').addEventListener('click',()=>void save());
 $('shortcutsButton').addEventListener('click',()=>window.OrinShortcuts.open());
 window.OrinShortcuts=Object.freeze({open:async()=>{await load();box.open($('shortcutAdd'));}});
 bridge?.onShortcuts?.(value=>{state=value;if(!$('shortcutOverlay').hidden)draw();});
})();
