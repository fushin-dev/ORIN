'use strict';
// Windows-style multi selection for the shelf, kept free of the DOM so it can be unit tested.
// A selection is {picked:[ids in line order], anchor:id|null}; Shift ranges start at the anchor.
(root=>{
 const EMPTY=Object.freeze({picked:Object.freeze([]),anchor:null});
 function pick(ids,selection,index,{ctrl=false,shift=false}={}){
  const id=ids[index];if(id===undefined)return selection;
  const picked=new Set(selection.picked),from=ids.indexOf(selection.anchor);
  if(shift&&from>=0){
   const range=new Set(ids.slice(Math.min(from,index),Math.max(from,index)+1));
   return{picked:ids.filter(row=>range.has(row)||(ctrl&&picked.has(row))),anchor:selection.anchor};
  }
  if(ctrl)return{picked:ids.filter(row=>row===id?!picked.has(row):picked.has(row)),anchor:id};
  return{picked:[id],anchor:id};
 }
 function all(ids,selection){return{picked:[...ids],anchor:ids.includes(selection.anchor)?selection.anchor:ids[0]??null};}
 /** Keeps what is still on the line after files arrive or disappear. */
 function keep(ids,selection){return{picked:ids.filter(id=>selection.picked.includes(id)),anchor:ids.includes(selection.anchor)?selection.anchor:null};}
 const api=Object.freeze({EMPTY,pick,all,keep});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.shelfSelect=api;
})(globalThis);
