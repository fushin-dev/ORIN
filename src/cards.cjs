'use strict';
// The cards of the desk: {id,name,subtitle,icon,color,kind,target,hidden?}. A hidden card stays saved but is not on the desk. kind "file" opens a program, file or folder,
// kind "link" opens a web address in the usual browser. Nothing else can be started from a card.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),{randomUUID}=require('node:crypto');
const {readJson,writeJson}=require('./store.cjs'),{names,COLOUR}=require('./renderer/icons.js');
const KINDS=Object.freeze(['file','link']),FIELDS=Object.freeze(['id','name','subtitle','icon','color','kind','target','hidden']),MAX_CARDS=200,PROBE_MS=600;
const LOCAL=new Set(['localhost','127.0.0.1','[::1]']);
const text=(value,min,max)=>typeof value==='string'&&value.trim().length>=min&&value.length<=max&&!/[\u0000-\u001f]/.test(value);
function webAddress(value){try{const url=new URL(value);return['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url:null;}catch{return null;}}
/** Returns the text key of the first problem, or null. */
function problem(card){
 if(!card||typeof card!=='object'||Array.isArray(card)||Object.keys(card).some(key=>!FIELDS.includes(key)))return'error.card';
 if('hidden' in card&&typeof card.hidden!=='boolean')return'error.card';
 if(!text(card.name,1,24))return'error.name';
 if(typeof card.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(card.id)||!text(card.subtitle,0,40)||!names.includes(card.icon)||!COLOUR.test(card.color)||!KINDS.includes(card.kind))return'error.card';
 if(card.kind==='link')return text(card.target,1,2000)&&webAddress(card.target)?null:'error.link';
 return text(card.target,3,1000)&&/^[a-z]:[\\/]/i.test(card.target)?null:'error.target';// a drive letter: no network names, which Windows would sign in to by itself
}
/** A local address is "running" when something answers on its port. */
function answers(address){
 const url=webAddress(address);if(!url||!LOCAL.has(url.hostname))return Promise.resolve(null);
 return new Promise(resolve=>{
  const socket=net.connect({host:url.hostname.replace(/[[\]]/g,''),port:Number(url.port)||(url.protocol==='https:'?443:80)}),end=open=>{socket.destroy();resolve(open);};
  socket.setTimeout(PROBE_MS,()=>end(false));socket.once('connect',()=>end(true));socket.once('error',()=>end(false));
 });
}
/** Is the file there? A sleeping drive must not hold anything up, so it counts as there until it answers. */
function there(target){
 return new Promise(resolve=>{const timer=setTimeout(()=>resolve(true),PROBE_MS);fs.promises.access(target).then(()=>true,()=>false).then(found=>{clearTimeout(timer);resolve(found);});});
}
class Cards{
 constructor({file,starters=()=>[],onLog=()=>{}}){
  Object.assign(this,{file,onLog,locked:false});const saved=readJson(file,(error,aside)=>{this.locked=!aside;onLog('Cards could not be read: '+error.message+(aside?' Kept as '+aside:''));});
  this.rows=Array.isArray(saved?.cards)?saved.cards.filter(card=>{const why=problem(card);if(why)onLog('A card was left out: '+why);return!why;}):starters();
 }
 list(){return this.rows.map(card=>({...card}));}
 find(id){return this.rows.find(card=>card.id===id)||null;}
 write(rows){if(this.locked)throw new Error('the file could not be opened at the start');writeJson(this.file,{version:1,cards:rows});this.rows=rows;}
 /** Adds a card, or changes the one with the same id. Returns {ok,id} or {ok:false,why}. */
 save(given){
  const old=given?.id?this.find(given.id):null;// the editor does not know about hiding: an edit keeps it
  const card={...(old&&old.hidden&&!('hidden' in (given||{}))?{hidden:true}:{}),...given,id:given?.id||randomUUID(),name:typeof given?.name==='string'?given.name.trim():given?.name,subtitle:typeof given?.subtitle==='string'?given.subtitle.trim():given?.subtitle};
  const why=problem(card);if(why)return{ok:false,why};
  if(card.kind==='file'&&!fs.existsSync(card.target))return{ok:false,why:'error.target'};
  const known=this.rows.some(row=>row.id===card.id);if(!known&&this.rows.length>=MAX_CARDS)return{ok:false,why:'error.card'};
  try{this.write(known?this.rows.map(row=>row.id===card.id?card:row):[...this.rows,card]);}catch(error){this.onLog('Cards could not be saved: '+error.message);return{ok:false,why:'error.card'};}
  return{ok:true,id:card.id};
 }
 /** Takes a card off the desk or puts it back; it stays saved either way. */
 setHidden(id,hidden){const card=this.find(id);if(!card||typeof hidden!=='boolean')return{ok:false,why:'error.card'};const {hidden:_old,...rest}=card;try{this.write(this.rows.map(row=>row.id===id?(hidden?{...rest,hidden:true}:rest):row));return{ok:true};}catch(error){this.onLog('Cards could not be saved: '+error.message);return{ok:false,why:'error.card'};}}
 remove(id){if(!this.find(id))return{ok:false,why:'error.card'};try{this.write(this.rows.filter(card=>card.id!==id));return{ok:true};}catch(error){this.onLog('Cards could not be saved: '+error.message);return{ok:false,why:'error.card'};}}
 /** The cards with their present state: ready, running, stopped or broken. */
 async state(){
  return Promise.all(this.rows.map(async card=>{
   if(card.kind==='file')return{...card,state:await there(card.target)?'ready':'broken'};
   const open=await answers(card.target);return{...card,state:open===null?'ready':open?'running':'stopped'};
  }));
 }
}
/** Opens what a card stands for. shell is Electron's. Returns {ok} or {ok:false,why}. */
async function openCard(card,shell){
 if(problem(card))return{ok:false,why:'error.card'};
 try{
  if(card.kind==='link'){await shell.openExternal(card.target);return{ok:true};}
  if(!fs.existsSync(card.target))return{ok:false,why:'error.gone'};
  return await shell.openPath(card.target)?{ok:false,why:'error.open'}:{ok:true};
 }catch{return{ok:false,why:'error.open'};}
}
/** What a new desk begins with: the person's own folders and two small programs that every Windows has. */
function starters({folder,t,systemRoot=process.env.SystemRoot||'C:\\Windows'}){
 const card=(id,icon,color,target,subtitle='starter.folder')=>({id:'starter-'+id,name:t('starter.'+id),subtitle:t(subtitle),icon,color,kind:'file',target}),at=name=>{try{return folder(name);}catch{return'';}};
 return[card('documents','book','#7fb4e8',at('documents')),card('pictures','camera','#e89ac0',at('pictures')),card('music','music','#9be0a4',at('music')),card('downloads','folder','#e8b34c',at('downloads')),
  card('notes','leaf','#8fd6c2',path.win32.join(systemRoot,'System32','notepad.exe'),'starter.windows'),card('calculator','sums','#c3a3f0',path.win32.join(systemRoot,'System32','calc.exe'),'starter.windows')].filter(row=>row.target&&!problem(row)&&fs.existsSync(row.target));
}
module.exports={Cards,openCard,starters,problem,answers,KINDS};
