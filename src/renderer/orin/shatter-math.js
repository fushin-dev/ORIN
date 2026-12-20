'use strict';
// How a card breaks and where its pieces fly, without any DOM.
(()=>{
 const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=t=>t*t*(3-2*t);
 /** Small repeatable random source, so the cracks drawn first are exactly the edges it breaks along. */
 function seeded(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
 const area=poly=>Math.abs(poly.reduce((sum,[x,y],i)=>{const [nx,ny]=poly[(i+1)%poly.length];return sum+x*ny-nx*y;},0))/2;
 const middle=poly=>[poly.reduce((s,p)=>s+p[0],0)/poly.length,poly.reduce((s,p)=>s+p[1],0)/poly.length];
 /** Keeps the part of a polygon that is nearer to a than to b. */
 function nearer(poly,a,b){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=b[0]-a[0],ny=b[1]-a[1],side=p=>(p[0]-mx)*nx+(p[1]-my)*ny,out=[];
  poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],sp=side(p),sq=side(q);if(sp<=0)out.push(p);if((sp<0&&sq>0)||(sp>0&&sq<0)){const t=sp/(sp-sq);out.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)]);}});
  return out;
 }
 /** Splits a w x h card into angular pieces that fill it without gaps. */
 function shards(w,h,seed,columns=4,rows=6){
  const random=seeded(seed),points=[];
  for(let r=0;r<rows;r++)for(let c=0;c<columns;c++)points.push([(c+.5+(random()-.5)*.95)*w/columns,(r+.5+(random()-.5)*.95)*h/rows]);
  const card=[[0,0],[w,0],[w,h],[0,h]];
  return points.map(point=>points.reduce((poly,other)=>other===point||!poly.length?poly:nearer(poly,point,other),card)).filter(poly=>poly.length>2)
   .map(poly=>({poly,centre:middle(poly),turn:(random()-.5)*2,delay:random(),bend:(random()-.5)*2,far:random()}));
 }
 /** Offset of a piece from its place in the card while the card bursts; t 0..1. */
 function burst(piece,t,{w,h}){
  const dx=piece.centre[0]-w/2,dy=piece.centre[1]-h/2,k=1-Math.pow(1-clamp(t,0,1),3);
  return{x:dx*.55*k,y:dy*.42*k,angle:piece.turn*34*k,scale:1};
 }
 /** Flight from one pose to the crack in ORIN's head; t 0..1 over the whole flight, pieces leave one after another. */
 function flow(piece,t,from,to){
  const own=clamp((t-piece.delay*.35)/.65,0,1),k=own*own*(3-2*own)*.35+own*own*own*.65;// slow start, pulled in at the end
  const cx=(from.x+to.x)/2+(to.y-from.y)*piece.bend*.45,cy=(from.y+to.y)/2+(from.x-to.x)*piece.bend*.45+30*piece.bend;
  const a=(1-k)*(1-k),b=2*(1-k)*k,c=k*k;
  return{x:a*from.x+b*cx+c*to.x,y:a*from.y+b*cy+c*to.y,angle:from.angle+piece.turn*300*k,scale:lerp(from.scale,.08,k),opacity:own>.97?0:1};
 }
 /** Pieces circle ORIN while a project is still starting; seconds since they began. */
 function orbit(piece,seconds,around){
  const at=piece.delay*Math.PI*2+seconds*(.95+piece.far*.35),near=Math.sin(at),rx=around.rx*(.82+piece.far*.36),ry=around.ry*(.82+piece.far*.36);
  return{x:around.x+Math.cos(at)*rx,y:around.y+near*ry,angle:piece.turn*40*seconds,scale:.5+.2*near,light:.78+.3*near,behind:near<0};
 }
 const mix=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),angle:lerp(a.angle,b.angle,t),scale:lerp(a.scale,b.scale,t)});
 const api=Object.freeze({shards,burst,flow,orbit,mix,area,smooth,clamp,lerp});
 if(typeof module==='object'&&module.exports)module.exports=api;else window.ShatterMath=api;
})();
