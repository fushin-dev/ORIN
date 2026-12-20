'use strict';
// Geometry of the ORIN card row, without any DOM.
// `p` is a card's place in the row: 0 is the raised centre card, -1 its left neighbour. The row is endless: p wraps at ±N/2.
(()=>{
 const LEVELS=Object.freeze({
  // row: share of a leaning card that shows above the screen edge; centre: the same for the raised card
  active:{row:.62,centre:1.02},
  rest:{row:.34,centre:.52},
  deep:{row:.2,centre:.33}
 });
 const CENTRE_REACH=1.35;// how many places from the centre a card starts rising

 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const smooth=v=>v*v*(3-2*v);
 /** Nearest equivalent of v in [-n/2, n/2). */
 function wrap(v,n){if(n<=0)return 0;const m=((v+n/2)%n+n)%n;return m-n/2;}
 /** 1 for the centre card, about .17 for its neighbours, 0 for the rest. */
 const raise=p=>smooth(clamp(1-Math.abs(p)/CENTRE_REACH,0,1));
 /**
  * Place of one card. The middle of its bottom edge touches a hidden oval and the card stands square to the oval there,
  * so cards on the left lean left, cards on the right lean right and the centre one is upright.
  * Returns the card's centre: x from the middle of the screen, y above its bottom edge.
  * o: {n, spacing, height, curve (height of the oval's half), lift (0..1.5), level:{row,centre}}
  */
 function place(p,o){
  const half=o.n/2*o.spacing,inside=smooth(clamp((o.n/2-Math.abs(p))*2,0,1)),up=raise(p)*inside;// 0 where the row wraps
  const spread=Math.sign(p)*smooth(clamp(Math.abs(p),0,1))*smooth(clamp(o.n/2-Math.abs(p),0,1))*o.spacing*.18;// a little air around the raised card
  const footX=p*o.spacing+spread,t=clamp(footX/half,-.9995,.9995),arc=Math.sqrt(1-t*t);
  const angle=Math.atan2(o.curve*t,half*arc);// direction of the oval's normal, clockwise
  const top=o.level.row*o.height-o.height,rise=(o.level.centre-o.level.row)*o.height*o.lift*up,scale=1+.1*up;
  const footY=top-o.curve*(1-arc)-(1-inside)*o.height*.6+rise,reach=o.height/2;
  return{x:footX+Math.sin(angle)*reach,y:footY+Math.cos(angle)*reach,footX,footY,angle:angle*180/Math.PI,scale,up};
 }
 /** Where a card let go of at horizontal offset x would enter a row of `count` cards that is scrolled to `scroll`. */
 function slotAt(x,{scroll,spacing,count}){return clamp(Math.round(x/spacing+scroll+.5),0,count);}
 /** Scroll value that brings slot i to the centre by the shorter way round. */
 const nearest=(i,scroll,n)=>scroll+wrap(i-scroll,n);
 const api=Object.freeze({LEVELS,wrap,raise,place,slotAt,nearest,clamp});
 if(typeof module==='object'&&module.exports)module.exports=api;else window.DeckMath=api;
})();
