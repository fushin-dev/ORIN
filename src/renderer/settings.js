'use strict';
// The settings dialog. Every line is built from the same few pieces, so a new setting is one line in draw().
(()=>{
 const {t,LANGS}=window.OrinText,bridge=window.orinHost,desk=window.OrinDesk,$=id=>document.getElementById(id),list=$('settingsList');
 const CODES={Space:'Space',Insert:'Insert',Home:'Home',End:'End',PageUp:'PageUp',PageDown:'PageDown',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right',Pause:'Pause'},SHOWN={Control:'Ctrl',Super:'Win'};
 let now=null,update={phase:'off'},picking=null,notes={},cardRows=[],sureId=null;
 const box=window.OrinDialog($('settingsOverlay'),{onClose:()=>{if(picking)void stopPicking();}});

 // ---------- pieces ----------
 const node=(tag,cls='',text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
 function line(title,note,...controls){const el=node('div','line'),copy=node('span');copy.append(node('strong','',title),...(note?[node('small','',note)]:[]));el.append(copy,...controls);return el;}
 function button(text,run,cls=''){const el=node('button','button '+cls,text);el.type='button';el.addEventListener('click',run);return el;}
 function toggle(id,on,change,disabled=false){
  const el=node('span','switch'),input=node('input');Object.assign(input,{type:'checkbox',checked:on,disabled,id:'set-'+id});input.setAttribute('aria-label',t('set.'+id));
  input.addEventListener('change',()=>change(input.checked));el.append(input,node('i'));return line(t('set.'+id),t('set.'+id+'.note'),el);
 }
 const keep=async(name,value)=>{try{apply(await bridge.setSetting(name,value));}catch{apply(now);}};

 // ---------- keys ----------
 const keyName=key=>key?key.split('+').map(part=>SHOWN[part]||part).join(' + '):t('key.pick'),focusKey=id=>list.querySelector(`[data-key="${id}"]`)?.focus();
 function pressed(event){
  const key=/^Key[A-Z]$/.test(event.code)?event.code.slice(3):/^Digit\d$/.test(event.code)?event.code.slice(5):/^F([1-9]|1\d|2[0-4])$/.test(event.code)?event.code:CODES[event.code];
  return key?[...(event.ctrlKey?['Control']:[]),...(event.altKey?['Alt']:[]),...(event.shiftKey?['Shift']:[]),...(event.metaKey?['Super']:[]),key].join('+'):null;
 }
 function keyLine({id,key,active}){
  const mine=picking===id,pick=button(mine?t('key.press'):keyName(key),()=>mine?stopPicking():startPicking(id),mine?'capturing':''),off=button(t('key.off'),()=>saveKey(id,''));pick.dataset.key=id;off.disabled=!key||!!picking;
  return line(t('key.'+id),notes[id]||(key&&!active&&!picking?t('key.busy'):t('key.'+id+'.note')),pick,off);
 }
 async function startPicking(id){if(picking)return;picking=id;notes={...notes,[id]:''};await bridge.captureKeys(true);draw();focusKey(id);}
 async function stopPicking(){const id=picking;picking=null;await bridge.captureKeys(false);draw();focusKey(id);}
 async function saveKey(id,value){const result=await bridge.setKey(id,value);notes={...notes,[id]:result.message};now=await bridge.getSettings();draw();focusKey(id);}
 document.addEventListener('keydown',async event=>{
  if(!picking)return;event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;if(event.key==='Escape'){await stopPicking();return;}
  const value=pressed(event);if(!value)return;const id=picking;picking=null;await bridge.captureKeys(false);await saveKey(id,value);
 },true);

 window.OrinKeys=Object.freeze({pressed,keyName});

 // ---------- lines with their own control ----------
 function languages(){
  const el=node('select');el.id='set-language';el.setAttribute('aria-label',t('set.language'));
  for(const [value,name]of [['auto',t('set.auto')],...Object.entries(LANGS)]){const one=node('option','',name);one.value=value;el.append(one);}
  el.value=now.lang;el.addEventListener('change',()=>keep('lang',el.value));return line(t('set.language'),t('set.language.note'),el);
 }
 function volume(){
  const el=node('input');Object.assign(el,{type:'range',min:0,max:1,step:.05});el.value=desk.prefs().volume;el.setAttribute('aria-label',t('set.volume'));
  el.addEventListener('input',()=>desk.setPref('volume',el.value));return line(t('set.volume'),'',el);
 }
 function updates(){
  const busy=['checking','found','progress'].includes(update.phase),act=update.phase==='ready'?button(t('set.restart'),()=>void bridge.installUpdate(),'is-main'):button(t('set.check'),()=>void bridge.checkUpdate().catch(()=>{}));
  act.disabled=busy||update.phase==='off';const el=line(t('set.version',{version:now.version}),t('update.'+update.phase,update),act);el.id='updateLine';el.setAttribute('role','status');return el;
 }
 // ---------- cards: shown or hidden, or taken away ----------
 const loadCards=async()=>{try{cardRows=(await bridge.getCards()).map(({state:_state,...card})=>card);}catch{cardRows=[];}};
 async function cardChanged(focusId){await loadCards();dispatchEvent(new Event('orin:cards-changed'));draw();if(focusId)$(focusId)?.focus();}
 function cardLine(card){
  const el=node('span','switch'),input=node('input');Object.assign(input,{type:'checkbox',checked:!card.hidden,id:'show-'+card.id});input.setAttribute('aria-label',t('set.cardShown',{name:card.name}));
  input.addEventListener('change',async()=>{const result=await bridge.hideCard(card.id,!input.checked).catch(()=>({ok:false}));if(!result.ok)window.OrinBar.say(result.message||t('error.card'),true);await cardChanged(input.id);});el.append(input,node('i'));
  const sure=sureId===card.id,gone=button(sure?t('set.cardSure'):t('set.cardRemove'),async()=>{if(!sure){sureId=card.id;draw();$('remove-'+card.id)?.focus();return;}sureId=null;const result=await bridge.removeCard(card.id).catch(()=>({ok:false}));window.OrinBar.say(result.ok?t('edit.removed',{name:card.name}):result.message||t('error.card'),!result.ok);await cardChanged();},sure?'is-danger':'');gone.id='remove-'+card.id;
  return line(card.name,card.hidden?t('set.cardHidden'):card.subtitle||t('edit.'+card.kind),el,gone);
 }
 function cardList(){
  if(!cardRows.length)return[node('p','empty',t('set.cardsNone'))];
  const hidden=cardRows.filter(card=>card.hidden),all=hidden.length?[line(t('set.cardsHidden',{count:hidden.length}),'',button(t('set.cardsShowAll'),async()=>{for(const card of hidden)await bridge.hideCard(card.id,false).catch(()=>{});await cardChanged();}))]:[];
  return[...all,...cardRows.map(cardLine)];
 }
 function resetPlaces(){desk.resetLayout();window.OrinBar.resetIcons();window.OrinBar.say(t('note.reset'));}

 // ---------- the list ----------
 function draw(){
  if(!now)return;const prefs=desk.prefs(),at=list.parentElement.scrollTop;
  list.replaceChildren(
   languages(),toggle('fullscreen',now.fullscreen,on=>keep('fullscreen',on)),toggle('tray',now.trayOnly,on=>keep('trayOnly',on)),toggle('startup',now.startup,on=>keep('startup',on),!now.canStartup),
   toggle('muted',now.muted,on=>keep('muted',on)),toggle('sound',prefs.sound,on=>desk.setPref('sound',on)),volume(),toggle('lite',prefs.lite,on=>desk.setPref('lite',on)),
   line(t('set.places'),t('set.places.note'),button(t('set.reset'),resetPlaces)),
   node('h3','',t('set.cards')),...cardList(),
   node('h3','',t('set.keys')),...now.keys.keys.map(keyLine),
   line(t('set.shortcuts'),t('set.shortcuts.note'),button(t('set.shortcutsOpen'),()=>{box.close();window.OrinShortcuts.open();})),
   node('h3','',t('set.updates')),toggle('autoUpdate',now.autoUpdate,on=>keep('autoUpdate',on)),updates());
  list.parentElement.scrollTop=at;
 }
 function apply(value){
  now=value;desk.setMuted(now.muted);document.body.classList.toggle('is-fullscreen',now.fullscreen);$('fullscreenButton').setAttribute('aria-pressed',String(now.fullscreen));if(picking&&!now.keys.capturing)picking=null;
  if(!box.isOpen())return;const id=document.activeElement?.id;draw();if(id)$(id)?.focus();
 }
 function showUpdate(value){update=value;$('updateDot').hidden=update.phase!=='ready';const old=$('updateLine');if(old&&now)old.replaceWith(updates());}
 $('settingsButton').addEventListener('click',async()=>{notes={};sureId=null;await loadCards();draw();box.open(list.querySelector('select'));});
 if(!bridge)return;bridge.onSettings(apply);bridge.onUpdate(showUpdate);void bridge.getSettings().then(apply);void bridge.getUpdate().then(showUpdate);
})();
