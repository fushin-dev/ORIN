'use strict';
// How the four torn sheets lie on the desk. Each sheet is a whole page, wider and taller than the window: at rest it leans in a
// lower corner and only a piece of it is seen; raised, it stands straight and its picture covers the window as far up as asked.
// No document is needed here, so the checks can load it alone.
(root=>{
 // the pictures are 3 to 2; TEAR: where the torn line runs, PRINTED: from where on the picture is whole (shares of the sheet's height)
 const RATIO=1.5,TEAR=.034,PRINTED=.102,WIDER=1.1,TALLER=1.2;
 /** A sheet that covers the window alone, without its torn edge and with room for swinging and leaning. */
 const size=(W,H)=>{const w=Math.max(W*WIDER,H*TALLER*RATIO);return{w,h:w/RATIO};};
 /** Resting place: the torn line starts at height `from` on the window's side and meets its lower edge at `to`; `skip` of the sheet is beyond the side. */
 function rest({right,from,to,skip},W,H){
  const {w}=size(W,H),angle=Math.atan2((1-from)*H,to*W),along=w*(.5-skip),x=Math.cos(angle)*along,y=from*H+Math.sin(angle)*along;
  return right?{x:W-x,y,angle:-angle}:{x,y,angle};
 }
 /** Standing straight: the whole picture, not only the paper, covers `share` of the window from below. */
 const raised=(share,W,H)=>({x:W/2,y:H*(1-share)-size(W,H).h*(PRINTED-TEAR),angle:0});
 const mix=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,angle:a.angle+(b.angle-a.angle)*k});
 /** A place of the window in shares of the sheet: u across, v down. */
 function inside(seat,x,y,W,H){const {w,h}=size(W,H),dx=x-seat.x,dy=y-seat.y,c=Math.cos(seat.angle),s=Math.sin(seat.angle);return{u:(dx*c+dy*s)/w+.5,v:(dy*c-dx*s)/h+TEAR};}
 const api=Object.freeze({RATIO,TEAR,PRINTED,size,rest,raised,mix,inside});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.OrinPaperMath=api;
})(globalThis);
