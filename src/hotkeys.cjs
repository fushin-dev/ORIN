'use strict';
// Keys that work everywhere in Windows. Each action has usual keys; the first one Windows grants is used until the person picks another.
const CAPTURE_MS=30000,MODS=Object.freeze(['Control','Alt','Shift','Super']);
const KEY=/^([A-Z0-9]|F([1-9]|1\d|2[0-4])|Space|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right|Pause)$/;
/** Puts a combination into one order; '' stays '' (off); null when it cannot be used. */
function canonical(value){
 if(value==='')return'';if(typeof value!=='string'||value.length>60)return null;
 const parts=value.split('+'),mods=parts.filter(p=>MODS.includes(p)),keys=parts.filter(p=>!MODS.includes(p));
 if(keys.length!==1||!KEY.test(keys[0])||new Set(mods).size!==mods.length)return null;
 if(!/^F\d+$/.test(keys[0])&&!mods.some(m=>m!=='Shift'))return null;
 if((mods.includes('Super')&&keys[0]==='L')||(mods.includes('Alt')&&keys[0]==='F4'))return null;// Windows keeps these
 return[...MODS.filter(m=>mods.includes(m)),keys[0]].join('+');
}
class Hotkeys{
 /** actions: {id:{usual:[combination],run}}; chosen: what the person picked before, {id:combination}; save(chosen) keeps it. */
 constructor({globalShortcut,actions,chosen={},save=()=>{},onChange=()=>{},onLog=()=>{}}){
  Object.assign(this,{keys:globalShortcut,actions,save,onChange,onLog});this.active={};this.capturing=false;this.timer=null;
  this.chosen=Object.fromEntries(Object.entries(chosen).filter(([id,key])=>Object.hasOwn(actions,id)&&canonical(key)!==null).map(([id,key])=>[id,canonical(key)]));
 }
 bind(id,key){try{return this.keys.register(key,()=>this.actions[id].run())===true;}catch{return false;}}
 release(id){const key=this.active[id];if(key)try{this.keys.unregister(key);}catch{}this.active={...this.active,[id]:null};}
 start(){
  for(const [id,action]of Object.entries(this.actions)){
   if(this.active[id])continue;const wanted=Object.hasOwn(this.chosen,id)?[this.chosen[id]].filter(Boolean):action.usual;
   const granted=wanted.find(key=>this.bind(id,key))||null;this.active={...this.active,[id]:granted};
   if(granted!==(wanted[0]||null))this.onLog('Key '+wanted[0]+' for '+id+' is taken; '+(granted?'using '+granted:'none is set'));
  }
  return this.state();
 }
 state(){return{capturing:this.capturing,keys:Object.keys(this.actions).map(id=>({id,key:this.active[id]||this.chosen[id]||'',active:!!this.active[id]}))};}
 /** Returns {ok,message}: message is a text key. The old key stays until the new one is granted. */
 set(id,value){
  if(!Object.hasOwn(this.actions,id))return{ok:false,message:'key.bad'};const key=canonical(value);if(key===null)return{ok:false,message:'key.bad'};
  const old=this.active[id];if(key&&key!==old&&!this.bind(id,key))return{ok:false,message:'key.taken'};
  if(old&&old!==key)this.release(id);this.chosen={...this.chosen,[id]:key};this.active={...this.active,[id]:key||null};this.save(this.chosen);this.onChange(this.state());
  return{ok:true,message:key?'key.saved':'key.cleared',state:this.state()};
 }
 /** While a key is being picked the present ones rest, so that pressing one does nothing else. */
 capture(on){
  clearTimeout(this.timer);this.capturing=on;
  if(on){for(const id of Object.keys(this.actions))this.release(id);this.timer=setTimeout(()=>this.capture(false),CAPTURE_MS);this.timer.unref?.();}else{this.start();this.onChange(this.state());}
 }
 dispose(){clearTimeout(this.timer);for(const id of Object.keys(this.actions))this.release(id);}
}
module.exports={Hotkeys,canonical};
