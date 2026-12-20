'use strict';
// Adding a card with + and changing one with a right-click.
(()=>{
 const {t}=window.OrinText,{names,iconOf}=window.OrinIcons,bridge=window.orinHost,$=id=>document.getElementById(id);
 const FRESH=Object.freeze({name:'',subtitle:'',kind:'file',target:'',icon:'rocket',color:'#8fd6c2'});
 let id=null,sure=false,saved=()=>{};
 const box=window.OrinDialog($('cardOverlay'));
 for(const name of names){
  const label=document.createElement('label'),input=document.createElement('input'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  Object.assign(input,{type:'radio',name:'icon',value:name});input.setAttribute('aria-label',name);svg.setAttribute('viewBox','0 0 32 32');svg.innerHTML=iconOf({icon:name});label.append(input,svg);$('cardIcons').append(label);
 }
 const note=text=>{$('cardNote').textContent=text;},failed=()=>({ok:false,message:t('error.card')});
 function showKind(){const link=$('cardKind').value==='link';$('cardPick').hidden=link;$('cardTarget').placeholder=link?t('edit.linkHint'):'';}
 function edit(card=null){
  const now=card||FRESH;id=card?.id||null;sure=false;note('');
  $('cardTitle').textContent=t(card?'edit.change':'edit.new');$('cardName').value=now.name;$('cardSubtitle').value=now.subtitle;$('cardKind').value=now.kind;$('cardTarget').value=now.target;$('cardColour').value=now.color;
  document.querySelector(`#cardIcons input[value="${now.icon}"]`).checked=true;$('cardRemove').hidden=!card;$('cardRemove').textContent=t('edit.remove');showKind();box.open($('cardName'));
 }
 /** Asks Windows for a file or folder; an empty name is filled in from it. */
 const pick=folder=>async()=>{
  const path=await bridge.pickTarget(folder);if(!path)return;$('cardTarget').value=path;
  if(!$('cardName').value)$('cardName').value=path.split(/[\\/]/).filter(Boolean).pop().replace(/\.[a-z0-9]+$/i,'').slice(0,24);
 };
 $('pickFile').addEventListener('click',pick(false));$('pickFolder').addEventListener('click',pick(true));$('cardKind').addEventListener('change',()=>{note('');showKind();});
 $('cardDialog').addEventListener('submit',async event=>{
  event.preventDefault();
  const card={name:$('cardName').value,subtitle:$('cardSubtitle').value,kind:$('cardKind').value,target:$('cardTarget').value.trim().replace(/^"(.*)"$/,'$1'),icon:document.querySelector('#cardIcons input:checked').value,color:$('cardColour').value,...(id?{id}:{})};
  const result=await bridge.saveCard(card).catch(failed);if(!result.ok){note(result.message);return;}
  box.close();saved(t('edit.saved',{name:card.name.trim()}));
 });
 $('cardRemove').addEventListener('click',async()=>{
  if(!sure){sure=true;$('cardRemove').textContent=t('edit.removeSure');return;}
  const name=$('cardName').value,result=await bridge.removeCard(id).catch(failed);if(!result.ok){note(result.message);return;}box.close();saved(t('edit.removed',{name}));
 });
 window.OrinCardEditor=Object.freeze({edit,onSaved:run=>{saved=run;}});
})();
