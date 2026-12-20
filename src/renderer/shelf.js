'use strict';
// The shelf: a line of recent files and copied texts; a preview with crop (C); Enter saves a crop, Enter again copies.
(()=>{
 const api=window.orinShelf,choose=window.shelfSelect,{t,lang}=window.OrinText,$=id=>document.getElementById(id);
 const list=$('shelfList'),empty=$('shelfEmpty'),shelfView=$('shelfView'),previewView=$('previewView');
 const canvas=$('previewCanvas'),ctx=canvas.getContext('2d'),status=$('previewStatus'),thumbs=new Map();
 document.title=window.OrinBrand.app+' · '+t('shelf.title');
 // `selected` is the card the keyboard is on; `selection` holds every picked card (Shift/Ctrl).
 let items=[],filter='all',selected=0,selection=choose.EMPTY,view='shelf';
 // Preview state: the item, its decoded image, the crop rectangle in image pixels.
 let current=null,image=null,scale=1,crop=null,cropping=false,dragOp=null,toastTimer=null;

 const KIND={screenshot:t('shelf.kind.screenshot'),download:t('shelf.kind.download'),text:t('shelf.kind.text')};
 const EMPTY={all:t('shelf.empty.all'),screenshot:t('shelf.empty.screenshot'),download:t('shelf.empty.download'),text:t('shelf.empty.text')};
 const number=new Intl.NumberFormat(lang),relative=new Intl.RelativeTimeFormat(lang,{numeric:'auto'});
 const measure=item=>item.kind==='text'?t('shelf.chars',{count:number.format(item.size)}):size(item.size);
 const visible=()=>items.filter(i=>filter==='all'||i.kind===filter);
 const ext=name=>(name.match(/\.([^.]+)$/)||[,''])[1].slice(0,5);
 function ago(ms){const s=Math.max(0,(Date.now()-ms)/1000);if(s<60)return relative.format(0,'second');if(s<3600)return relative.format(-Math.floor(s/60),'minute');if(s<86400)return relative.format(-Math.floor(s/3600),'hour');return relative.format(-Math.floor(s/86400),'day');}
 function size(b){return b<1024?b+' B':b<1048576?(b/1024).toFixed(0)+' KB':(b/1048576).toFixed(1)+' MB';}
 function toast(text){const el=$('toast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},1600);}
 function setStatus(text,kind=''){status.textContent=text;status.className='preview-status'+(kind?' '+kind:'');}
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};

 // ---------- shelf ----------
 function card(item,index){
  const li=node('li','shelf-card peg');li.style.setProperty('--tilt',(((index*37)%7)-3)*0.7+'deg');li.tabIndex=-1;li.draggable=item.kind!=='text';li.dataset.id=item.id;li.setAttribute('role','option');
  const thumb=node('div','shelf-thumb'),badge=node('span','shelf-badge '+item.kind,KIND[item.kind]),num=node('span','shelf-num',index<9?String(index+1):'');
  const extEl=node('span','file-ext',ext(item.name)||t('shelf.file'));
  if(item.kind==='text'){thumb.classList.add('note');extEl.className='note-text';extEl.textContent=item.text;}
  thumb.append(extEl,badge,num);
  const info=node('div','shelf-info'),name=node('span','shelf-name',item.name);name.title=item.name;info.append(name,node('span','shelf-sub',ago(item.mtime)+' · '+measure(item)));
  const pin=node('span','pin');pin.setAttribute('aria-hidden','true');const print=node('div','print');print.append(thumb,info);li.append(pin,print);
  if(item.kind!=='text')void loadThumb(item.id,extEl);
  li.addEventListener('click',event=>select(index,{ctrl:event.ctrlKey||event.metaKey,shift:event.shiftKey}));
  li.addEventListener('dblclick',event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey)void activate(index);});
  li.addEventListener('dragstart',event=>{event.preventDefault();dragCards(item,index);});
  return li;
 }
 async function loadThumb(id,placeholder){
  let url=thumbs.get(id);
  if(!url){try{url=await api.thumb(id);}catch{url=null;}if(url)thumbs.set(id,url);}
  if(!url)return;const img=document.createElement('img');img.alt='';img.src=url;placeholder.replaceWith(img);
 }
 function render(){
  const rows=visible();list.replaceChildren(...rows.map(card));empty.hidden=rows.length>0;empty.textContent=EMPTY[filter];$('clearTexts').hidden=filter!=='text'||!rows.length;
  requestAnimationFrame(layoutRope);
  selection=choose.keep(rows.map(row=>row.id),selection);selected=Math.min(selected,Math.max(0,rows.length-1));
  if(selection.picked.length)paintSelection(false);else select(selected,{},false);
 }
 function select(index,keys={},focus=true){const ids=visible().map(row=>row.id);selected=Math.max(0,Math.min(index,ids.length-1));selection=choose.pick(ids,selection,selected,keys);paintSelection(focus);}
 function selectAll(){selection=choose.all(visible().map(row=>row.id),selection);paintSelection(true);}
 function picked(){return visible().filter(row=>selection.picked.includes(row.id));}
 function paintSelection(focus){
  const cards=[...list.children],count=selection.picked.length;
  $('shelfCount').textContent=cards.length?cards.length+(count>1?' · '+t('shelf.picked',{count}):''):'';
  if(!cards.length)return;
  cards.forEach(c=>c.setAttribute('aria-selected',String(selection.picked.includes(c.dataset.id))));
  const el=cards[selected];el.scrollIntoView({block:'nearest',inline:'nearest'});if(focus)el.focus({preventScroll:true});
 }
 // Dragging a picked card takes every picked file along; dragging any other card picks just that one, as in Windows.
 function dragCards(item,index){
  if(!selection.picked.includes(item.id))select(index);
  const rows=picked(),files=rows.filter(row=>row.kind!=='text');api.drag(files.map(row=>row.id));
  if(files.length<rows.length)toast(t('shelf.noTextDrag'));
 }
 // The rope sags in a gentle curve; each card hangs where the rope is at its centre.
 const ROPE_Y=26,SAG_RATIO=0.045,SAG_MAX=46;
 function layoutRope(){
  const w=window.innerWidth,sag=Math.min(SAG_MAX,w*SAG_RATIO),d=`M-4 ${ROPE_Y} Q ${w/2} ${ROPE_Y+2*sag} ${w+4} ${ROPE_Y}`;
  $('ropePath').setAttribute('d',d);$('ropeShadow').setAttribute('d',d);
  for(const el of list.children){const b=el.getBoundingClientRect(),x=Math.max(0,Math.min(1,(b.left+b.width/2)/w));el.style.setProperty('--drop',(4*sag*x*(1-x)).toFixed(1)+'px');}
 }
 function setFilter(value){filter=value;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.filter===value)));selected=0;selection=choose.EMPTY;render();}
 async function copyItem(item){if(!item)return null;const result=await api.copy(item.id);toast(result.message);return result;}
 // A copied text goes straight back to the clipboard and the shelf steps aside, so Ctrl+V lands where the person was.
 async function activate(index){
  const item=visible()[index];if(!item)return;if(item.kind!=='text'){await openPreview(index);return;}
  const result=await copyItem(item);if(result?.ok)setTimeout(()=>api.hide(),350);
 }
 async function removeTexts(rows){const texts=rows.filter(row=>row.kind==='text');let result;for(const row of texts)result=await api.removeText(row.id);if(result)toast(texts.length>1&&result.ok?t('shelf.textsRemoved',{count:texts.length}):result.message);}
 function copyPicked(){const rows=picked();if(rows.length>1){toast(t('shelf.noBulkCopy'));return;}void copyItem(rows[0]||visible()[selected]);}

 // ---------- preview ----------
 async function openPreview(index){
  const item=visible()[index];if(!item)return;selected=index;
  view='preview';document.body.classList.remove('shelf-mode');shelfView.hidden=true;previewView.hidden=false;await api.mode('preview');await showItem(item);
 }
 async function showItem(item){
  current=item;image=null;crop=null;delete canvas.dataset.ready;setCropping(false);
  $('previewName').textContent=item.name;$('previewMeta').textContent=KIND[item.kind]+' · '+ago(item.mtime)+' · '+measure(item);
  const isText=item.kind==='text';$('actReveal').hidden=isText;$('previewText').hidden=!isText;$('actCrop').hidden=!item.image;
  $('actPrimary').replaceChildren(t(item.image||isText?'shelf.copy':'shelf.open')+' ',node('kbd','','Enter'));
  setStatus(t(item.image?'shelf.help.image':isText?'shelf.help.text':'shelf.help.file'));
  canvas.hidden=!item.image;$('previewFile').hidden=item.image||isText;
  if(isText){const result=await api.text(item.id);if(current===item){$('previewText').textContent=result.ok?result.text:result.message;$('previewText').scrollTop=0;}return;}
  if(!item.image){const url=thumbs.get(item.id)||await api.thumb(item.id);$('previewIcon').src=url||'';return;}
  const data=await api.image(item.id);if(current!==item)return;
  if(!data.ok){setStatus(data.message,'error');return;}
  const img=new Image();img.onload=()=>{if(current!==item)return;image=img;fit();draw();canvas.dataset.ready=item.id;};img.src=data.dataUrl;
 }
 function fit(){
  if(!image)return;const stage=$('previewStage'),pad=24;
  scale=Math.min(1,(stage.clientWidth-pad)/image.naturalWidth,(stage.clientHeight-pad)/image.naturalHeight);
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 }
 function draw(){
  if(!image)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  if(!cropping)return;ctx.fillStyle='rgba(20,28,26,.55)';
  if(!crop){ctx.fillRect(0,0,canvas.width,canvas.height);return;}
  const r={x:crop.x*scale,y:crop.y*scale,w:crop.width*scale,h:crop.height*scale};
  ctx.save();ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);ctx.rect(r.x,r.y,r.w,r.h);ctx.fill('evenodd');ctx.restore();
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);ctx.setLineDash([]);
  const label=`${crop.width} × ${crop.height}`;ctx.font='600 12px "Segoe UI",sans-serif';const w=ctx.measureText(label).width+12;
  ctx.fillStyle='#1d2a27';ctx.fillRect(r.x,Math.max(0,r.y-22),w,20);ctx.fillStyle='#fff';ctx.fillText(label,r.x+6,Math.max(14,r.y-8));
 }
 function setCropping(on){
  cropping=on&&!!current?.image;previewView.classList.toggle('cropping',cropping);$('actCrop').setAttribute('aria-pressed',String(cropping));
  if(cropping)setStatus(t('shelf.help.crop'));draw();
 }
 function toImage(event){const b=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(image.naturalWidth,(event.clientX-b.left)/scale)),y:Math.max(0,Math.min(image.naturalHeight,(event.clientY-b.top)/scale))};}
 function inside(p){return crop&&p.x>=crop.x&&p.x<=crop.x+crop.width&&p.y>=crop.y&&p.y<=crop.y+crop.height;}
 canvas.addEventListener('mousedown',event=>{
  if(!cropping||!image||event.button!==0)return;event.preventDefault();const p=toImage(event);
  dragOp=inside(p)?{type:'move',start:p,orig:{...crop}}:{type:'new',start:p};
 });
 window.addEventListener('mousemove',event=>{
  if(!dragOp||!image)return;const p=toImage(event);
  if(dragOp.type==='new')crop={x:Math.round(Math.min(p.x,dragOp.start.x)),y:Math.round(Math.min(p.y,dragOp.start.y)),width:Math.round(Math.abs(p.x-dragOp.start.x)),height:Math.round(Math.abs(p.y-dragOp.start.y))};
  else{const o=dragOp.orig;crop={...o,x:Math.round(Math.max(0,Math.min(image.naturalWidth-o.width,o.x+p.x-dragOp.start.x))),y:Math.round(Math.max(0,Math.min(image.naturalHeight-o.height,o.y+p.y-dragOp.start.y)))};}
  draw();
 });
 window.addEventListener('mouseup',()=>{dragOp=null;if(crop&&(crop.width<2||crop.height<2))crop=null;draw();});
 canvas.addEventListener('dragstart',event=>{event.preventDefault();if(!cropping&&current)api.drag([current.id]);});
 $('previewFile').addEventListener('dragstart',event=>{event.preventDefault();if(current)api.drag([current.id]);});

 async function saveCrop(){
  if(!crop){setStatus(t('shelf.pickArea'),'error');return;}
  const result=await api.crop(current.id,crop);if(!result.ok){setStatus(result.message,'error');return;}
  items=(await api.state()).items;const saved=result.id&&items.find(i=>i.id===result.id);
  if(saved){setFilter('all');selected=visible().indexOf(saved);await showItem(saved);}else setCropping(false);
  setStatus(t('shelf.savedAs',{name:result.name}),'ok');
 }
 async function primary(){
  if(!current)return;if(cropping){await saveCrop();return;}
  if(current.image||current.kind==='text'){const result=await copyItem(current);if(result?.ok)setStatus(result.message+' '+t('shelf.pasteNow'),'ok');return;}
  toast((await api.open(current.id)).message);
 }
 async function step(delta){const rows=visible();if(!rows.length)return;selected=(selected+delta+rows.length)%rows.length;await showItem(rows[selected]);}
 async function closePreview(){view='shelf';document.body.classList.add('shelf-mode');current=null;image=null;setCropping(false);previewView.hidden=true;shelfView.hidden=false;await api.mode('shelf');selection=choose.EMPTY;render();}

 // ---------- keys and wiring ----------
 document.addEventListener('keydown',event=>{
  const key=event.key,ctrl=event.ctrlKey||event.metaKey;
  if(view==='shelf'){
   if(key==='Escape'){event.preventDefault();void api.hide();}
   else if(key==='ArrowRight'){event.preventDefault();select(selected+1,{shift:event.shiftKey});}
   else if(key==='ArrowLeft'){event.preventDefault();select(selected-1,{shift:event.shiftKey});}
   else if((key==='Enter'||key===' ')&&event.target.closest?.('button'))return;
   else if(key==='Enter'){event.preventDefault();void activate(selected);}
   else if(key===' '){event.preventDefault();void openPreview(selected);}
   else if(key==='Delete'){event.preventDefault();void removeTexts(picked());}
   else if(ctrl&&key.toLowerCase()==='c'){event.preventDefault();copyPicked();}
   else if(ctrl&&key.toLowerCase()==='a'){event.preventDefault();selectAll();}
   else if(/^[1-9]$/.test(key)&&!event.ctrlKey&&!event.altKey)select(Number(key)-1);
   return;
  }
  if(key==='Escape'){event.preventDefault();if(cropping){crop=null;setCropping(false);setStatus(t('shelf.cropCancelled'));}else void closePreview();}
  else if(key==='Enter'){event.preventDefault();void primary();}
  else if((key==='c'||key==='C')&&!ctrl&&!event.altKey){event.preventDefault();if(current?.image)setCropping(!cropping);}
  else if(ctrl&&key.toLowerCase()==='c'){event.preventDefault();void copyItem(current);}
  else if(!cropping&&key==='ArrowRight'){event.preventDefault();void step(1);}
  else if(!cropping&&key==='ArrowLeft'){event.preventDefault();void step(-1);}
 });
 document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter)));
 list.addEventListener('scroll',()=>requestAnimationFrame(layoutRope),{passive:true});
 list.addEventListener('wheel',event=>{if(Math.abs(event.deltaY)>Math.abs(event.deltaX)){list.scrollLeft+=event.deltaY;event.preventDefault();}},{passive:false});
 // Clicking the empty, see-through part of the line puts the shelf away; with Ctrl or Shift held it is a near miss while picking.
 shelfView.addEventListener('mousedown',event=>{if(event.ctrlKey||event.metaKey||event.shiftKey)return;if(event.target===shelfView||event.target===list)void api.hide();});
 $('clearTexts').addEventListener('click',async()=>toast((await api.clearTexts()).message));
 $('previewBack').addEventListener('click',()=>void closePreview());
 $('actCrop').addEventListener('click',()=>setCropping(!cropping));
 $('actPrimary').addEventListener('click',()=>void primary());
 $('actReveal').addEventListener('click',async()=>{if(current)toast((await api.reveal(current.id)).message);});
 window.addEventListener('resize',()=>{if(view==='preview'&&image){fit();draw();}else if(view==='shelf')layoutRope();});
 document.body.classList.add('shelf-mode');
 function apply(state,reset){
  const cursorId=visible()[selected]?.id;items=state.items;
  if(reset){selected=0;selection=choose.EMPTY;if(view==='preview')void closePreview();}
  else if(view==='shelf')selected=Math.max(0,visible().findIndex(row=>row.id===cursorId));
  if(view==='shelf')render();
 }
 api.onOpened(state=>{apply(state,true);setTimeout(()=>select(0),30);});
 api.onChanged(state=>apply(state,false));
 void api.state().then(state=>apply(state,true));
})();
