'use strict';
// The shelf: recent screenshots, downloads and copied texts on one line. Pure file logic; Electron pieces are given in.
// Messages are text keys turned into words by say(key,values), so the main process speaks the chosen language.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const LIMIT=40,MAX_AGE_DAYS=14,MAX_IMAGE_BYTES=60*1024*1024,DEBOUNCE_MS=300,TEXT_LIMIT=30,TEXT_MAX_CHARS=100000,PREVIEW_CHARS=600;
const PARTIAL=/\.(crdownload|part|partial|tmp|download|ytdl|opdownload)$/i,SKIP_NAMES=new Set(['desktop.ini','thumbs.db']),IMAGE=/\.(png|jpe?g|gif|webp|bmp)$/i;
const echo=key=>key;

function isImage(name){return IMAGE.test(name);}
function wanted(name){return !name.startsWith('.')&&!SKIP_NAMES.has(name.toLowerCase())&&!PARTIAL.test(name);}

/** Lists the files of one source folder that belong on the shelf. Missing folders give no items. */
function scanSource({dir,kind},{minTime,fsImpl=fs}){
 let entries;try{entries=fsImpl.readdirSync(dir,{withFileTypes:true});}catch{return[];}
 const out=[];
 for(const entry of entries){
  if(!entry.isFile()||!wanted(entry.name))continue;
  const file=path.join(dir,entry.name);let stat;try{stat=fsImpl.statSync(file);}catch{continue;}
  // A file copied into the folder keeps its old mtime; its creation time says when it arrived.
  const arrived=Math.max(stat.mtimeMs,stat.birthtimeMs||0);
  if(!stat.size||arrived<minTime)continue;
  out.push({path:file,name:entry.name,kind,size:stat.size,mtime:arrived,image:isImage(entry.name)});
 }
 return out;
}
function itemId(item){return crypto.createHash('sha1').update(item.path+'\0'+item.mtime).digest('hex').slice(0,16);}

/** Merges sources newest first; a file found twice keeps its first source. */
function buildItems(sources,{now=Date.now(),limit=LIMIT,maxAgeDays=MAX_AGE_DAYS,fsImpl=fs}={}){
 const minTime=now-maxAgeDays*86400000,seen=new Set(),all=[];
 for(const source of sources)for(const item of scanSource(source,{minTime,fsImpl})){
  const key=item.path.toLowerCase();if(seen.has(key))continue;seen.add(key);all.push(item);
 }
 return all.sort((a,b)=>b.mtime-a.mtime).slice(0,limit).map(item=>({...item,id:itemId(item)}));
}

/** Checks a crop rectangle in image pixels; returns a clamped whole-number rectangle or null. */
function cropRect(rect,size){
 if(!rect||typeof rect!=='object'||!size)return null;
 if(!['x','y','width','height'].every(k=>Number.isFinite(rect[k])))return null;
 const x=Math.max(0,Math.round(rect.x)),y=Math.max(0,Math.round(rect.y));
 const width=Math.min(size.width-x,Math.round(rect.width)),height=Math.min(size.height-y,Math.round(rect.height));
 if(width<2||height<2||(width===size.width&&height===size.height))return null;
 return{x,y,width,height};
}
/** "name (cropped 101112).png"; an earlier crop mark is replaced, not stacked. */
function cropName(original,word='cropped',now=new Date()){
 const base=path.parse(original).name.replace(/ \([^()]* \d{6}\)$/,'');
 const two=n=>String(n).padStart(2,'0'),stamp=two(now.getHours())+two(now.getMinutes())+two(now.getSeconds());
 return `${base} (${word} ${stamp}).png`;
}
function publicItem(item){return{id:item.id,name:item.name,kind:item.kind,size:item.size,mtime:item.mtime,image:item.image,...(item.kind==='text'?{text:item.text.slice(0,PREVIEW_CHARS)}:{})};}
/** One copied text as a shelf item. The same text always gets the same id, so copying it again only moves it forward. */
function textItem(text,now){
 const name=text.trim().split(/\r?\n/)[0].slice(0,80);
 return{id:crypto.createHash('sha1').update('text\0'+text).digest('hex').slice(0,16),name,kind:'text',size:text.length,mtime:now,image:false,text};
}

class ShelfService{
 constructor({sources,cropDir,onChange=()=>{},nativeImage,say=echo,limit=LIMIT,maxAgeDays=MAX_AGE_DAYS,now=()=>Date.now(),fsImpl=fs,watch=true}){
  Object.assign(this,{sources,cropDir,onChange,nativeImage,say,limit,maxAgeDays,now,fs:fsImpl,useWatch:watch});
  this.files=[];this.texts=[];this.items=[];this.byId=new Map();this.watchers=[];this.timer=null;this.thumbs=new Map();
 }
 start(){this.rescan();if(this.useWatch)this.watch();return this;}
 rescan(){this.files=buildItems(this.sources,{now:this.now(),limit:this.limit,maxAgeDays:this.maxAgeDays,fsImpl:this.fs});return this.merge();}
 merge(){
  this.items=[...this.files,...this.texts].sort((a,b)=>b.mtime-a.mtime);this.byId=new Map(this.items.map(item=>[item.id,item]));
  for(const id of this.thumbs.keys())if(!this.byId.has(id))this.thumbs.delete(id);
  return this.state();
 }
 state(){return{items:this.items.map(publicItem)};}
 // Copied texts live in memory only and are gone when the app closes: they can contain anything that was copied.
 addText(text){
  if(typeof text!=='string'||!text.trim()||text.length>TEXT_MAX_CHARS)return false;
  const item=textItem(text,this.now());this.texts=[item,...this.texts.filter(row=>row.id!==item.id)].slice(0,TEXT_LIMIT);
  this.onChange(this.merge());return true;
 }
 removeText(id){
  const kept=this.texts.filter(row=>row.id!==id);if(kept.length===this.texts.length)return{ok:false,message:this.say('shelf.cannotRemove')};
  this.texts=kept;this.onChange(this.merge());return{ok:true,message:this.say('shelf.textRemoved')};
 }
 clearTexts(){this.texts=[];this.onChange(this.merge());return{ok:true,message:this.say('shelf.textsCleared')};}
 get(id){return typeof id==='string'?this.byId.get(id)||null:null;}
 watch(){for(const {dir}of this.sources){try{const w=this.fs.watch(dir,{persistent:false},()=>this.schedule());w.on('error',()=>{});this.watchers.push(w);}catch{}}}
 schedule(){clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=null;this.onChange(this.rescan());},DEBOUNCE_MS);this.timer.unref?.();}
 loadImage(id){
  const item=this.get(id);if(!item||!item.image||item.size>MAX_IMAGE_BYTES)return null;
  const img=this.nativeImage.createFromPath(item.path);return img.isEmpty()?null:img;
 }
 imageData(id){const img=this.loadImage(id);if(!img)return{ok:false,message:this.say('shelf.imageBad')};const size=img.getSize();return{ok:true,dataUrl:img.toDataURL(),width:size.width,height:size.height};}
 saveCrop(id,rect){
  const item=this.get(id),img=this.loadImage(id);if(!item||!img)return{ok:false,message:this.say('shelf.cropMissing')};
  const clean=cropRect(rect,img.getSize());if(!clean)return{ok:false,message:this.say('shelf.cropBad')};
  const target=path.join(this.cropDir,cropName(item.name,this.say('shelf.croppedWord'),new Date(this.now())));
  try{this.fs.mkdirSync(this.cropDir,{recursive:true});this.fs.writeFileSync(target,img.crop(clean).toPNG(),{flag:'wx'});}catch{return{ok:false,message:this.say('shelf.cropNotSaved')};}
  this.rescan();const saved=this.items.find(row=>row.kind!=='text'&&row.path.toLowerCase()===target.toLowerCase());this.onChange(this.state());
  return saved?{ok:true,id:saved.id,name:saved.name,message:this.say('shelf.cropSaved')}:{ok:true,id:null,name:path.basename(target),message:this.say('shelf.cropOutside')};
 }
 dispose(){clearTimeout(this.timer);for(const w of this.watchers)try{w.close();}catch{}this.watchers=[];}
}
module.exports={ShelfService,buildItems,scanSource,cropRect,cropName,isImage,wanted,LIMIT,MAX_AGE_DAYS};
