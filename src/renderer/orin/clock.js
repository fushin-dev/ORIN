'use strict';
// One heartbeat for the whole desk. Every moving part asks here for its next frame, so that the desk draws
// no more than it must: fully while it is being used, calmer when left alone, slowly when another window is in front.
// A hidden or minimised window gets no frames at all; the browser itself stops them.
(()=>{
 const HANDS_ON=1000/121,IN_USE=1000/61,LEFT_ALONE=1000/31,BEHIND=1000/21,RECENT_MS=1200,ALONE_MS=15000;
 let waiting=[],asked=0,last=0,touched=performance.now(),busy=0;
 const pace=now=>{
  if(busy)return IN_USE;if(!document.hasFocus())return BEHIND;const idle=now-touched;
  return idle<RECENT_MS?HANDS_ON:idle<ALONE_MS?IN_USE:LEFT_ALONE;
 };
 function beat(now){
  asked=0;if(now-last<pace(now)-1.5){asked=requestAnimationFrame(beat);return;}
  last=now;const due=waiting;waiting=[];
  for(const step of due)try{step(now);}catch(error){reportError(error);}// one broken part must not stop the others
  if(waiting.length&&!asked)asked=requestAnimationFrame(beat);
 }
 const touch=()=>{touched=performance.now();};
 for(const name of ['pointermove','pointerdown','keydown','wheel'])addEventListener(name,touch,{passive:true,capture:true});
 window.OrinClock=Object.freeze({
  /** Like requestAnimationFrame. */
  frame(step){waiting.push(step);if(!asked)asked=requestAnimationFrame(beat);},
  /** Scenes keep the full pace even when nobody touches anything. */
  hold(on){busy=Math.max(0,busy+(on?1:-1));},touch});
})();
