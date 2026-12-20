'use strict';
// The video editor: player, timeline with draggable parts, split, rotate, still frame and saving. The cut list itself is in edit-model.js.
(()=>{
 const api=window.orinDownloads,model=window.editModel,{t}=window.OrinText,$=id=>document.getElementById(id);
 const FILM=16,STEP=1/30,SNAP_PX=7,MAX_ZOOM=40,MAX_UNDO=100,MARK_PX=70;
 const video=$('video'),line=$('line'),scroll=$('scroll');
 const drafts=new Map();// id → {plan,undo}: unsaved work stays when the editor is left and opened again
 let id=null,plan=null,undo=[],selected=0,zoom=1,drag=null,raf=0,filmRun=0,job=null,note=null;

 const two=n=>String(n).padStart(2,'0');
 const clock=t=>{const s=Math.floor(t+1e-6),h=Math.floor(s/3600);return(h?h+':':'')+two(Math.floor(s/60)%60)+':'+two(s%60);};
 const exact=t=>clock(t)+'.'+two(Math.floor((t-Math.floor(t))*100));
 const pct=t=>(t/plan.duration*100)+'%';
 const now=()=>Math.min(video.currentTime,plan.duration);
 const saving=()=>['running','cancelling'].includes(job?.status);
 function say(text,bad=false){note={text,bad};renderSave();}

 // ---------- drawing ----------
 function element(cls,start,end){const n=document.createElement('div');n.className=cls;n.style.left=pct(start);n.style.width=pct(end-start);return n;}
 function edgeHandle(i,edge){const h=document.createElement('div');h.className='edge '+edge;h.dataset.part=i;h.dataset.edge=edge;h.title=t('vid.dragEdge');return h;}
 function renderParts(){
  selected=Math.min(selected,plan.parts.length-1);
  const ends=[0,...plan.parts.map(p=>p.end)],starts=[...plan.parts.map(p=>p.start),plan.duration];
  $('gaps').replaceChildren(...ends.flatMap((end,i)=>starts[i]-end>0.001?[element('gap',end,starts[i])]:[]));
  $('parts').replaceChildren(...plan.parts.map((part,i)=>{const n=element('part'+(i===selected?' is-selected':''),part.start,part.end);n.append(edgeHandle(i,'start'),edgeHandle(i,'end'));return n;}));
  $('remove').disabled=plan.parts.length<2;$('undo').disabled=!undo.length;renderSave();renderHead();
 }
 function renderHead(){
  const t=now();$('head').style.left=pct(t);$('head').setAttribute('aria-valuemax',plan.duration.toFixed(1));$('head').setAttribute('aria-valuenow',t.toFixed(1));
  $('clock').textContent=exact(t)+' / '+clock(plan.duration);
 }
 function renderRuler(){
  const width=line.clientWidth||1,steps=[0.1,0.5,1,2,5,10,30,60,120,300,600,1800,3600],step=steps.find(s=>s/plan.duration*width>=MARK_PX)||3600;
  $('ruler').replaceChildren(...Array.from({length:Math.ceil(plan.duration/step)},(_,i)=>{const t=i*step,n=document.createElement('span');n.style.left=pct(t);n.textContent=step<1?exact(t+1e-6).slice(0,-1):clock(t);return n;}));
 }
 function renderSave(){
  const busy=saving(),text=note??(job?{text:job.message,bad:job.status==='failed'}:{text:(plan&&model.isChanged(plan)?t('vid.length',{time:exact(model.length(plan))})+' ':'')+t('vid.keepsSource'),bad:false});
  $('editMessage').textContent=text.text;$('editMessage').title=text.text;$('editMessage').classList.toggle('failed',text.bad);
  $('editTrack').hidden=!busy;$('editBar').style.width=Math.round((job?.progress||0)*100)+'%';
  $('editCancel').hidden=!busy;
  $('save').disabled=busy||!plan||!model.isChanged(plan);$('saveParts').disabled=busy;$('saveParts').hidden=!plan||plan.parts.length<2;
 }
 /** Fits the picture into the stage; turned on its side it uses the stage the other way round. */
 function fit(){
  if(!video.videoWidth||!plan)return;
  const side=plan.rotation%180!==0,box=$('stage').getBoundingClientRect(),w=side?video.videoHeight:video.videoWidth,h=side?video.videoWidth:video.videoHeight,k=Math.min(box.width/w,box.height/h);
  video.style.width=video.videoWidth*k+'px';video.style.height=video.videoHeight*k+'px';video.style.transform=`rotate(${plan.rotation}deg)`;
 }
 function setZoom(value,atX=scroll.clientWidth/2){
  const before=(scroll.scrollLeft+atX)/(line.clientWidth||1);zoom=Math.max(1,Math.min(MAX_ZOOM,value));line.style.width=zoom*100+'%';
  scroll.scrollLeft=before*line.clientWidth-atX;renderRuler();$('zoomOut').disabled=zoom<=1;$('zoomIn').disabled=zoom>=MAX_ZOOM;
 }
 /** Small pictures along the timeline, taken one after another by a second, silent player. */
 async function drawFilm(src){
  const run=++filmRun,cells=Array.from({length:FILM},()=>Object.assign(document.createElement('canvas'),{width:120,height:70}));$('film').replaceChildren(...cells);
  const player=Object.assign(document.createElement('video'),{muted:true,preload:'auto'});
  const once=name=>new Promise((resolve,reject)=>{player.addEventListener(name,resolve,{once:true});player.addEventListener('error',reject,{once:true});});
  try{
   const loaded=once('loadeddata');player.src=src;await loaded;
   for(const [i,cell]of cells.entries()){
    if(run!==filmRun)break;const sought=once('seeked');player.currentTime=(i+0.5)/FILM*player.duration;await sought;
    const k=Math.max(cell.width/player.videoWidth,cell.height/player.videoHeight),w=player.videoWidth*k,h=player.videoHeight*k;
    cell.getContext('2d').drawImage(player,(cell.width-w)/2,(cell.height-h)/2,w,h);
   }
  }catch{/* the timeline works without pictures; the main player reports a broken video */}
  finally{player.removeAttribute('src');player.load();}
 }

 // ---------- changes ----------
 const keep=()=>drafts.set(id,{plan,undo});
 function change(next){if(next===plan)return false;undo=[...undo,plan].slice(-MAX_UNDO);plan=next;note=null;keep();renderParts();fit();return true;}
 function seek(t){video.currentTime=Math.max(0,Math.min(plan.duration-0.001,t));renderHead();}
 function split(){const t=now();if(change(model.split(plan,t))){selected=model.indexAt(plan,t);renderParts();}else say(t('vid.splitHere'));}
 function remove(){change(model.remove(plan,selected));}
 function rotate(){change(model.rotate(plan));}
 function goBack(){if(!undo.length||drag)return;plan=undo.at(-1);undo=undo.slice(0,-1);note=null;keep();renderParts();fit();}

 // ---------- playing: gaps are skipped ----------
 function tick(){
  raf=0;if(video.paused||!plan)return;const t=video.currentTime,next=model.playFrom(plan,t);
  if(next===null)video.pause();else if(next-t>0.02)video.currentTime=next;
  renderHead();follow();raf=requestAnimationFrame(tick);
 }
 function follow(){const x=now()/plan.duration*line.clientWidth;if(x<scroll.scrollLeft||x>scroll.scrollLeft+scroll.clientWidth)scroll.scrollLeft=x-40;}
 function togglePlay(){
  if(!video.paused){video.pause();return;}
  const from=model.playFrom(plan,video.currentTime);if(from===null||from>=plan.parts.at(-1).end-0.05)video.currentTime=plan.parts[0].start;
  video.play().catch(()=>say(t('vid.err.play'),true));
 }

 // ---------- frame and saving ----------
 async function frame(){
  if(!video.videoWidth)return;video.pause();const time=now(),side=plan.rotation%180!==0,canvas=document.createElement('canvas');
  canvas.width=side?video.videoHeight:video.videoWidth;canvas.height=side?video.videoWidth:video.videoHeight;
  const ctx=canvas.getContext('2d');ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(plan.rotation*Math.PI/180);ctx.drawImage(video,-video.videoWidth/2,-video.videoHeight/2);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob){say(t('vid.err.frame'),true);return;}
  const r=await api.editFrame({time,png:new Uint8Array(await blob.arrayBuffer())});say(r.message,!r.ok);$('editShow').hidden=!r.ok;
 }
 async function save(mode){note=null;$('editShow').hidden=true;const r=await api.editExport({plan:{rotation:plan.rotation,parts:plan.parts},mode});if(!r.ok)say(r.message,true);}

 // ---------- pointer ----------
 const timeAt=event=>{const b=line.getBoundingClientRect();return Math.max(0,Math.min(1,(event.clientX-b.left)/b.width))*plan.duration;};
 line.addEventListener('pointerdown',event=>{
  if(event.button!==0||!plan)return;event.preventDefault();line.setPointerCapture(event.pointerId);video.pause();
  const edge=event.target.closest('.edge');
  if(edge){selected=Number(edge.dataset.part);drag={edge:edge.dataset.edge,part:selected,from:plan,mark:now()};renderParts();return;}
  const t=timeAt(event),i=model.indexAt(plan,t);if(i>=0)selected=i;drag={seek:true};seek(t);renderParts();
 });
 line.addEventListener('pointermove',event=>{
  if(!drag)return;const at=timeAt(event);if(drag.seek){seek(at);return;}
  // An edge sticks to the place the line was at, as in other editors.
  const t=Math.abs(at-drag.mark)/plan.duration*line.clientWidth<SNAP_PX?drag.mark:at;
  plan=model.trim(drag.from,drag.part,drag.edge,t);const part=plan.parts[drag.part];
  renderParts();seek(drag.edge==='start'?part.start:part.end-STEP);
 });
 function drop(){
  if(!drag)return;const {from}=drag;drag=null;if(!from)return;
  const next=plan;plan=from;if(JSON.stringify(next.parts)!==JSON.stringify(from.parts))change(next);else renderParts();
 }
 for(const name of ['pointerup','pointercancel'])line.addEventListener(name,drop);
 scroll.addEventListener('wheel',event=>{
  event.preventDefault();if(event.ctrlKey)setZoom(zoom*(event.deltaY<0?1.25:0.8),event.clientX-scroll.getBoundingClientRect().left);else scroll.scrollLeft+=event.deltaY+event.deltaX;
 },{passive:false});

 // ---------- wiring ----------
 const BUTTONS={play:togglePlay,split,remove,rotate,frame,undo:goBack,zoomIn:()=>setZoom(zoom*1.6),zoomOut:()=>setZoom(zoom/1.6),save:()=>save('join'),saveParts:()=>save('parts'),editCancel:()=>api.editCancel(),editShow:()=>api.editShowFile()};
 for(const [name,run]of Object.entries(BUTTONS))$(name).addEventListener('click',()=>run());
 const KEYS={' ':togglePlay,s:split,r:rotate,f:frame,delete:remove,arrowleft:()=>{video.pause();seek(now()-STEP);},arrowright:()=>{video.pause();seek(now()+STEP);},home:()=>seek(plan.parts[0].start),end:()=>seek(plan.parts.at(-1).end-STEP)};
 document.addEventListener('keydown',event=>{
  if($('editor').hidden||!plan)return;const key=event.key.toLowerCase();
  if((event.ctrlKey||event.metaKey)&&key==='z'){event.preventDefault();goBack();return;}
  if(event.ctrlKey||event.altKey||event.metaKey||!Object.hasOwn(KEYS,key)||(event.repeat&&!key.startsWith('arrow')))return;
  event.preventDefault();if(!drag)KEYS[key]();
 });
 for(const name of ['play','pause'])video.addEventListener(name,()=>{
  $('editor').classList.toggle('is-playing',!video.paused);$('play').setAttribute('aria-label',t(video.paused?'vid.play':'vid.pause'));if(!video.paused&&!raf)raf=requestAnimationFrame(tick);
 });
 video.addEventListener('seeked',()=>{if(plan)renderHead();});
 video.addEventListener('loadedmetadata',fit);
 video.addEventListener('error',()=>{if(!plan)return;$('stageNote').textContent=t('vid.err.picture');$('stageNote').hidden=false;});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;video.pause();drop();});
 new ResizeObserver(()=>{if(plan&&!$('editor').hidden){fit();renderRuler();}}).observe($('stage'));

 function open(videoId,info){
  id=videoId;const kept=drafts.get(id),draft=kept?.plan.duration===info.duration?kept:null;// another file may have taken the name
  plan=draft?.plan??model.create(info.duration);undo=draft?.undo??[];selected=0;note=null;if(!saving())job=null;
  $('stageNote').hidden=true;$('editShow').hidden=true;video.src=info.src;void drawFilm(info.src);scroll.scrollLeft=0;setZoom(1);renderParts();
 }
 function close(){filmRun++;video.pause();plan=null;drag=null;video.removeAttribute('src');video.load();$('film').replaceChildren();}
 function onJob(edit){
  if(!edit?.job)return;const was=job?.status;job=edit.job;if(was!==job.status)note=null;
  if(job.status==='done'&&was==='running')$('editShow').hidden=false;renderSave();
 }
 // Tooltips name the key of each tool.
 for(const [id,key,label]of [['play','Space','vid.playPause'],['split','S','vid.split.note'],['remove','Delete','vid.remove.note'],['rotate','R','vid.rotate.note'],['frame','F','vid.frame.note'],['undo','Ctrl+Z','vid.undo.note'],['zoomIn','Ctrl+Wheel','vid.zoomIn'],['zoomOut','Ctrl+Wheel','vid.zoomOut']])$(id).title=t(label)+' · '+key;
 $('play').setAttribute('aria-label',t('vid.play'));
 window.videoEditor=Object.freeze({open,close,onJob});
})();
