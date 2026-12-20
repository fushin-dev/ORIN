'use strict';
// The cut list of the video editor, free of the DOM: parts of the source in order, times in seconds. Every change returns a new plan.
(root=>{
 const MIN=0.1,round=t=>Math.round(t*1000)/1000;
 const create=duration=>({duration,rotation:0,parts:[{start:0,end:duration}]});
 const indexAt=(plan,t)=>plan.parts.findIndex(p=>t>=p.start&&t<p.end);
 function split(plan,t){
  const i=indexAt(plan,t),part=plan.parts[i];if(!part||t-part.start<MIN||part.end-t<MIN)return plan;
  const at=round(t);return{...plan,parts:plan.parts.toSpliced(i,1,{start:part.start,end:at},{start:at,end:part.end})};
 }
 /** Drags one edge of a part. It stops at the neighbouring part, at the ends of the video and before the part gets too short. */
 function trim(plan,i,edge,t){
  const part=plan.parts[i];if(!part)return plan;
  const next=edge==='start'
   ?{...part,start:round(Math.min(part.end-MIN,Math.max(plan.parts[i-1]?.end??0,t)))}
   :{...part,end:round(Math.max(part.start+MIN,Math.min(plan.parts[i+1]?.start??plan.duration,t)))};
  return{...plan,parts:plan.parts.with(i,next)};
 }
 const remove=(plan,i)=>plan.parts.length<2||!plan.parts[i]?plan:{...plan,parts:plan.parts.toSpliced(i,1)};
 const rotate=plan=>({...plan,rotation:(plan.rotation+90)%360});
 const length=plan=>plan.parts.reduce((sum,p)=>sum+p.end-p.start,0);
 /** Where playing goes on: the same time inside a part, the start of the next part in a gap, null after the last one. */
 const playFrom=(plan,t)=>indexAt(plan,t)>=0?t:plan.parts.find(p=>p.start>=t)?.start??null;
 /** Parts that touch are one piece when everything is saved as a single video. */
 const joined=parts=>parts.reduce((out,p)=>out.length&&Math.abs(out.at(-1).end-p.start)<0.001?out.with(-1,{start:out.at(-1).start,end:p.end}):[...out,{...p}],[]);
 const isChanged=plan=>{const parts=joined(plan.parts);return plan.rotation!==0||parts.length!==1||parts[0].start>0.001||parts[0].end<plan.duration-0.001;};
 const api=Object.freeze({MIN,create,indexAt,split,trim,remove,rotate,length,playFrom,joined,isChanged});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.editModel=api;
})(globalThis);
