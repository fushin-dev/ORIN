'use strict';
// Opening a project: the card rises in front of ORIN, cracks, and its pieces stream into the crack in ORIN's head.
(()=>{
 const T=window.OrinText.t,S=window.ShatterMath,NS='http://www.w3.org/2000/svg';
 const RISE=420,CRACK=320,BURST=170,FLOW=640,GATHER=520,SIZE={w:184,h:248};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 /** Calls step(0..1) every frame for ms. */
 const run=(ms,step)=>new Promise(resolve=>{const start=performance.now();const tick=now=>{const t=S.clamp((now-start)/ms,0,1);step(t);t<1?OrinClock.frame(tick):resolve();};OrinClock.frame(tick);});

 // ---------- sound: made here, no files; everything passes through one volume ----------
 let audio=null,master=null,volume=.5;
 function setVolume(value){volume=S.clamp(value,0,1);if(master)master.gain.value=volume;}
 function sound(){if(!volume)return null;if(!audio){try{audio=new AudioContext();master=audio.createGain();master.gain.value=volume;master.connect(audio.destination);}catch{return null;}}if(audio.state==='suspended')void audio.resume();return audio;}
 function noise({length,from,to,gain,q=1,delay=0,swell=false}){
  const a=sound();if(!a)return;const at=a.currentTime+delay,buffer=a.createBuffer(1,Math.ceil(a.sampleRate*length),a.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=a.createBufferSource(),filter=a.createBiquadFilter(),level=a.createGain();source.buffer=buffer;filter.type='bandpass';filter.Q.value=q;filter.frequency.setValueAtTime(from,at);filter.frequency.exponentialRampToValueAtTime(to,at+length);
  level.gain.setValueAtTime(swell?.0001:gain,at);level.gain.exponentialRampToValueAtTime(swell?gain:.0001,at+length*(swell?.85:1));level.gain.linearRampToValueAtTime(0,at+length);
  source.connect(filter).connect(level).connect(master);source.start(at);
 }
 const crackSound=()=>{noise({length:.05,from:5200,to:2600,gain:.35,q:2});noise({length:.04,from:6800,to:3900,gain:.25,q:3,delay:.14});};
 const breakSound=()=>{for(let i=0;i<7;i++)noise({length:.06+Math.random()*.09,from:3800+Math.random()*4200,to:2200+Math.random()*1500,gain:.16,q:7,delay:i*.022});noise({length:.16,from:900,to:260,gain:.3});};
 const pullSound=()=>noise({length:FLOW/1000,from:260,to:2400,gain:.22,q:1.6,swell:true});

 // ---------- pieces ----------
 function crackLines(card,pieces){
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('class','cracks');svg.setAttribute('viewBox',`0 0 ${SIZE.w} ${SIZE.h}`);
  for(const piece of pieces){const path=document.createElementNS(NS,'path');path.setAttribute('d','M'+piece.poly.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z');path.setAttribute('pathLength','1');svg.append(path);}
  card.el.querySelector('.face').append(svg);return svg;
 }
 function buildPieces(card,pieces,layer,far){
  return pieces.map(piece=>{
   const el=document.createElement('span');el.className='shard';el.setAttribute('aria-hidden','true');el.style.setProperty('--c',card.el.style.getPropertyValue('--c'));
   el.style.clipPath='polygon('+piece.poly.map(([x,y])=>x.toFixed(1)+'px '+y.toFixed(1)+'px').join(',')+')';el.style.transformOrigin=piece.centre.map(v=>v.toFixed(1)+'px').join(' ');
   const face=card.el.querySelector('.face').cloneNode(true);face.querySelector('.cracks')?.remove();
   const edge=document.createElementNS(NS,'svg');edge.setAttribute('class','edge');edge.setAttribute('viewBox',`0 0 ${SIZE.w} ${SIZE.h}`);const line=document.createElementNS(NS,'path');line.setAttribute('d','M'+piece.poly.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z');edge.append(line);
   el.append(face,edge);layer.append(el);
   return{piece,el,near:layer,far,pose:{x:0,y:0,angle:0,scale:1}};
  });
 }
 /** Poses are the piece's centre on screen. */
 function draw(part,pose){
  part.pose=pose;const [cx,cy]=part.piece.centre;
  part.el.style.transform=`translate3d(${(pose.x-cx).toFixed(2)}px,${(pose.y-cy).toFixed(2)}px,0) rotate(${pose.angle.toFixed(2)}deg) scale(${pose.scale.toFixed(3)})`;
  part.el.style.opacity=pose.opacity??1;part.el.style.filter=pose.light?`brightness(${pose.light.toFixed(2)})`:'';
  const layer=pose.behind?part.far:part.near;if(part.el.parentNode!==layer)layer.append(part.el);
 }
 const home=(part,at)=>({x:at.x+part.piece.centre[0]-SIZE.w/2,y:at.y+part.piece.centre[1]-SIZE.h/2,angle:0,scale:1});

 /**
  * Plays one opening. ready: promise of {ok,message}, already running while the animation fills the time.
  * desk: {layer, farLayer (under ORIN), orin(): {crack, around, hold}, pulse(colour), leave(card), comeBack(card), speak(text)}
  */
 async function open(card,ready,desk,lite=false){
  const result=Promise.resolve(ready).catch(()=>({ok:false,message:T('error.open')}));
  if(lite){card.el.classList.add('is-fading');await wait(220);const r=await result;card.el.classList.remove('is-fading');return finish(card,r,desk);}
  let settled=null;void result.then(r=>{settled=r;});
  card.el.classList.add('is-busy');
  const start={...card.shown},place=card.free?{x:start.x,y:start.y}:desk.orin().hold;desk.leave(card);
  card.act={x:start.x,y:start.y,angle:start.angle,scale:start.scale};
  if(!card.free)await run(RISE,t=>{const k=1-Math.pow(1-t,3);card.act=S.mix(start,{...place,angle:0,scale:1},k);});
  card.act={...place,angle:0,scale:1};
  const pieces=S.shards(SIZE.w,SIZE.h,Math.floor(Math.random()*1e9)),svg=crackLines(card,pieces);crackSound();
  await run(CRACK,t=>{svg.style.setProperty('--crack',String(1-S.smooth(t)));card.act={...place,angle:Math.sin(t*38)*t*1.1,scale:1};});
  const parts=buildPieces(card,pieces,desk.layer,desk.farLayer);svg.remove();card.el.classList.add('is-broken');breakSound();
  const seats=parts.map(part=>home(part,place));
  await run(BURST,t=>parts.forEach((part,i)=>{const b=S.burst(part.piece,t,SIZE);draw(part,{x:seats[i].x+b.x,y:seats[i].y+b.y,angle:b.angle,scale:1});}));
  if(!settled){
   const from=parts.map(part=>({...part.pose})),began=performance.now();desk.speak('');
   while(!settled){const seconds=(performance.now()-began)/1000,around=desk.orin().around;parts.forEach((part,i)=>{const to=S.orbit(part.piece,seconds,around);const k=S.smooth(S.clamp(seconds/.9,0,1));draw(part,{...S.mix(from[i],to,k),light:S.lerp(1,to.light,k),behind:to.behind&&k>.6});});await new Promise(step=>OrinClock.frame(step));}
  }
  const from=parts.map(part=>({...part.pose}));
  if(settled.ok){
   pullSound();await run(FLOW,t=>{const crack=desk.orin().crack;parts.forEach((part,i)=>draw(part,{...S.flow(part.piece,t,from[i],crack),behind:from[i].behind,light:S.lerp(from[i].light??1,1,t)}));});
   desk.pulse(card.el.style.getPropertyValue('--c'));
  }else{
   await run(GATHER,t=>parts.forEach((part,i)=>draw(part,{...S.mix(from[i],{...seats[i],angle:0,scale:1},S.smooth(t)),behind:from[i].behind&&t<.3})));
   card.el.classList.remove('is-broken');
  }
  for(const part of parts)part.el.remove();
  return finish(card,settled,desk);
 }
 function finish(card,result,desk){
  card.el.dataset.state=result.ok?'running':'blocked';card.el.querySelector('.state').textContent=result.ok?T('state.running'):T('state.failed');card.project={...card.project,state:card.el.dataset.state,stateLabel:result.ok?T('state.running'):T('state.failed')};
  card.el.classList.remove('is-broken','is-busy');if(result.ok){card.el.classList.add('is-forming');setTimeout(()=>card.el.classList.remove('is-forming'),1000);}
  desk.comeBack(card,result.ok);desk.speak(result.ok?T('note.opened',{name:card.project.name}):T('note.notOpened',{why:result.message}),!result.ok);return result;
 }
 const clips={};
 /** Loads a sound file once. */
 const load=url=>clips[url]||(clips[url]=fetch('orin/sounds/'+url).then(r=>r.arrayBuffer()).then(data=>sound()?.decodeAudioData(data)).catch(error=>{console.error('Sound could not be loaded: '+url,error);return null;}));
 /** Plays it and returns stop(seconds to fade); silent when the volume is off. */
 async function clip(url,from=0){const a=sound(),buffer=a&&await load(url);if(!buffer)return()=>{};const source=a.createBufferSource(),level=a.createGain();source.buffer=buffer;source.connect(level).connect(master);source.start(0,from);return(fade=.4)=>{level.gain.setValueAtTime(1,a.currentTime);level.gain.linearRampToValueAtTime(0,a.currentTime+fade);source.stop(a.currentTime+fade+.05);};}
 window.OrinOpening=Object.freeze({open,setVolume,volume:()=>volume,noise,load,clip});
})();
