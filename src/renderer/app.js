'use strict';
// Joins the desk with the program: hands the cards over, opens them and keeps their state fresh.
(()=>{
 const {t,lang}=window.OrinText,desk=window.OrinDesk,bar=window.OrinBar,bridge=window.orinHost,$=id=>document.getElementById(id),REFRESH_MS=15000,OPEN_SHOWN_MS=4000;
 let cards=[],drawn='',opening=false;
 $('stage').setAttribute('aria-label',t('bar.cards'));$('deskDate').textContent=new Intl.DateTimeFormat(lang,{day:'numeric',month:'long',weekday:'long'}).format(new Date());
 if(!bridge){bar.say(t('note.noBridge'),true);return;}
 async function refresh(){
  const rows=await bridge.getCards(),look=JSON.stringify(rows);if(look===drawn)return;drawn=look;cards=rows;
  desk.sync(rows.filter(card=>!card.hidden).map(card=>{const broken=card.state==='broken';return{...card,broken,state:broken?'blocked':card.state,stateLabel:t('state.'+card.state),title:broken?t('error.gone'):t('card.title',{name:card.name})};}));
  if(!rows.length)bar.say(t('note.empty'));else if(!rows.some(card=>!card.hidden))bar.say(t('note.allHidden'));
 }
 const refreshQuietly=()=>{if(!document.hidden&&!opening)refresh().catch(()=>{});};
 /** Opens a card while it breaks apart; null while another one is still being opened. */
 function launch(card){
  if(opening)return null;opening=true;bar.say(t('note.opening',{name:card.name}));
  return bridge.openCard(card.id).catch(()=>({ok:false,message:t('error.open')})).then(result=>({ok:result.ok===true,message:result.message||''})).finally(()=>{opening=false;drawn='';setTimeout(refreshQuietly,OPEN_SHOWN_MS);});
 }
 desk.handle({launch,say:bar.say});window.OrinCardEditor.onSaved(text=>{bar.say(text);refreshQuietly();});
 $('addButton').addEventListener('click',()=>window.OrinCardEditor.edit());
 addEventListener('orin:cards-changed',()=>{drawn='';refreshQuietly();});
 $('stage').addEventListener('contextmenu',event=>{
  const id=event.target.closest?.('.card')?.dataset.id,card=cards.find(row=>row.id===id);if(!card)return;event.preventDefault();
  const {state:_state,...plain}=card;window.OrinCardEditor.edit(plain);
 });
 for(const [id,action]of [['minimizeButton','minimize'],['closeButton','close'],['fullscreenButton','fullscreen']])$(id).addEventListener('click',()=>void bridge.windowControl(action));
 $('shelfButton').addEventListener('click',()=>void bridge.openShelf().catch(()=>{}));
 $('downloadsButton').addEventListener('click',()=>void bridge.openDownloads(null).catch(()=>{}));
 // A video link pasted anywhere on the desk opens the download window with it.
 document.addEventListener('paste',event=>{
  if(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement||document.querySelector('.dialog-overlay:not([hidden])'))return;
  const text=(event.clipboardData?.getData('text')||'').trim();
  if(!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com)\//i.test(text))return;
  event.preventDefault();void bridge.openDownloads(text).catch(()=>{});
 });
 addEventListener('keydown',event=>{if(event.key==='F11'){event.preventDefault();if(!event.repeat)void bridge.windowControl('fullscreen');}});
 setInterval(refreshQuietly,REFRESH_MS);refresh().catch(()=>bar.say(t('error.card'),true));
})();
