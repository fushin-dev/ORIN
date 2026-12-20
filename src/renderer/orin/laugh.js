'use strict';
// Now and then ORIN laughs to himself like a villain, notices it in the middle of a syllable, freezes, and acts as if nothing had happened.
// Only while this window is in front: never in the background, and leaving the window cuts the laugh off.
(()=>{
 const figure=window.OrinFigure,crush=window.OrinCrush,lights=window.OrinLights,finale=window.OrinFinale,sound=window.OrinOpening,orin=document.getElementById('orin');if(!figure||!crush||!lights||!finale)return;
 // the same beats as the recorded laugh: second, strength
 const BEATS=[[.05,.34],[.4,.42],[.75,.52],[1.32,.72],[1.63,.86],[1.94,1],[2.25,1],[2.56,.98],[2.87,.92],[3.18,.6]],ALOUD=1.3,CAUGHT=3.24,ASIDE=4.35,END=5.9;
 // the laugh after the end of the universe: out loud and to the last breath, nothing held back.
 const ROAR=[[.06,.5],[.5,.62],[1.02,.86],[1.32,.95],[1.62,1],[1.93,1],[2.24,1],[2.56,.96],[2.89,.88],[3.24,.74],[3.64,.56],[4.12,.36]];
 // a short low one before he speaks.
 const CHUCKLE=[[.05,.4],[.42,.5],[.8,.6],[1.26,.76],[1.57,.86],[1.89,.8],[2.25,.58]],LAUGHS={roar:{beats:ROAR,end:4.75,file:'roar.ogg',lean:2.6},chuckle:{beats:CHUCKLE,end:2.75,file:'chuckle.ogg',lean:1.2}};
 const FIRST=[45000,75000],EVERY=[110000,230000];
 let lite=()=>false,playing=false,stop=()=>{},next=0,turn=0;
 const rand=(a,b)=>a+Math.random()*(b-a);
 const inFront=()=>document.visibilityState==='visible'&&document.hasFocus();
 const free=()=>!finale.state().running&&!crush.state().busy&&!lights.busy()&&!(window.deckState?.().busy.length);
 const may=()=>inFront()&&free()&&!lite();
 function plan(range){next=performance.now()+rand(...range);}
 function settle(){playing=false;orin.style.transform='';plan(EVERY);}
 /** Something more important came, or the window went to the back. */
 function abort(){if(!playing)return;turn++;stop(.06);if(free()){figure.setMood('calm');figure.lookAt(null);}else if(figure.mood()==='laugh'||figure.mood()==='wide')figure.setMood('calm');settle();}
 async function play(){
  if(playing||!may())return false;playing=true;const mine=++turn;stop=await sound.clip('laugh.ogg');if(turn!==mine){stop(.02);return false;}
  const start=performance.now();let beat=0,hop=0,phase='';
  const enter=name=>{if(phase===name)return false;phase=name;return true;};
  const frame=now=>{
   if(turn!==mine)return;if(!inFront()||!free())return abort();const t=(now-start)/1000;
   while(beat<BEATS.length&&BEATS[beat][0]<=t){hop=BEATS[beat][1];if(t>=ALOUD&&t<CAUGHT)figure.flare();beat++;}
   if(t<CAUGHT){
    if(enter('laugh'))figure.setMood('laugh');
    // the stone shakes with every syllable and leans back a little as he gets louder
    hop*=.9;const since=t-(BEATS[beat-1]?.[0]??0),lift=hop*Math.sin(Math.min(1,since/.16)*Math.PI);orin.style.transform=`translateY(${(-lift*1.15).toFixed(2)}vh) rotate(${(-Math.min(1,t/2.2)*1.5).toFixed(2)}deg)`;
   }else if(t<ASIDE){if(enter('caught')){figure.setMood('wide',.3);orin.style.transform='';}}
   else if(t<END){if(enter('aside')){figure.setMood('calm');figure.lookAt({x:-.9,y:-.35});}}
   else{figure.lookAt(null);return settle();}
   OrinClock.frame(frame);
  };
  OrinClock.frame(frame);return true;
 }
 /** For a scene that already runs; off() tells that it was left. Away from the window he shakes without a sound. */
 async function roar(off=()=>false,kind='roar'){
  const {beats,end:LAST,file,lean}=LAUGHS[kind];
  let end=()=>{},gone=false;const leave=()=>{gone=true;end(.06);};if(inFront())end=await sound.clip(file);if(off()){end(.02);return;}
  addEventListener('blur',leave);figure.setMood('laugh',.12);const start=performance.now();let beat=0,hop=0;
  await new Promise(resolve=>{const frame=now=>{
   const t=(now-start)/1000;if(off()){if(!gone)end(.1);return resolve();}if(t>=LAST)return resolve();
   while(beat<beats.length&&beats[beat][0]<=t){hop=beats[beat][1];if(hop>.7&&!lite())figure.flare();beat++;}
   if(!lite()){hop*=.9;const since=t-(beats[beat-1]?.[0]??0),lift=hop*Math.sin(Math.min(1,since/.16)*Math.PI),back=Math.sin(Math.min(1,t/LAST)*Math.PI);orin.style.transform=`translateY(${(-lift*1.5).toFixed(2)}vh) rotate(${(-back*lean).toFixed(2)}deg)`;}
   OrinClock.frame(frame);
  };OrinClock.frame(frame);});
  removeEventListener('blur',leave);orin.style.transform='';
 }
 addEventListener('blur',abort);document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')abort();});
 // coming back to the window is not a reason to laugh at once
 addEventListener('focus',()=>{if(next-performance.now()<8000)next=performance.now()+rand(12000,30000);});
 setInterval(()=>{if(!playing&&performance.now()>next){if(may())void play();else next=performance.now()+rand(8000,20000);}},1000);plan(FIRST);
 document.getElementById('laugh')?.addEventListener('click',event=>{event.currentTarget.blur();void play();});
 window.OrinLaugh=Object.freeze({play,roar,may,setStill:test=>{lite=test;},state:()=>({playing,next:Math.round(next-performance.now())})});
})();
