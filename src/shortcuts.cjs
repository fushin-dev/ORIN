'use strict';
// Text shortcuts: a key pressed anywhere in Windows pastes a saved text into the field in front.
// The small helper (native/OrinHelper.cs) does the Windows part: it watches which window is in front, passes on copied
// texts for the shelf and pastes. It is started only after its SHA-256 matches the one written when it was built.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),readline=require('node:readline');
const store=require('./shortcut-store.cjs');
const ARM_TIMEOUT=250,WATCH_RETRY=3000,WATCH_RETRY_MAX=300000,REPEAT_MS=900,CAPTURE_MS=30000,MAX_LINE=1024*1024;
const echo=key=>key;
/** Codes of the helper and of this file, and the words for them. */
const EXPLAIN=Object.freeze({
 FOCUS_CHANGED:'short.err.focus',PASTE_RACE:'short.err.focus',MENU_OPEN:'short.err.focus',
 CLIPBOARD_BUSY:'short.err.clipboard',CLIPBOARD_MEMORY:'short.err.clipboard',CLIPBOARD_WRITE:'short.err.clipboard',
 INPUT_BLOCKED:'short.err.blocked',KEY_HELD:'short.err.held',BUSY:'short.err.busy',NO_HELPER:'short.err.noHelper',
 READ:'short.err.read',STALE:'short.err.stale',CAPTURE:'short.err.capture',TAKEN:'short.err.taken',SAVE:'short.err.save',
 KEY:'short.err.key',NO_KEY:'short.err.noKey',EMPTY:'short.err.empty',TWICE:'short.err.twice'
});
const explain=code=>EXPLAIN[code]||(['SHAPE','VALUE','ID','LIMIT'].includes(code)?'short.err.value':'short.err.helper');

class NativeHelper{
 /** dir holds OrinHelper.exe and helper.json. */
 constructor({dir}){this.dir=dir;this.waiters=new Map();this.armId=0;this.watchDelay=WATCH_RETRY;this.disposed=false;this.focus='0';this.watcher=null;this.active=false;this.onClipboardText=()=>{};}
 /** The helper file, or null when it is not there or not the one that was built. */
 executable(){
  try{
   const manifest=JSON.parse(fs.readFileSync(path.join(this.dir,'helper.json'),'utf8'));if(manifest.helper_file!=='OrinHelper.exe')return null;
   const file=path.join(this.dir,manifest.helper_file);return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')===manifest.exe_sha256?file:null;
  }catch{return null;}
 }
 available(){if(this.known===undefined)this.known=!!this.executable();return this.known;}
 watch(){
  if(this.watcher||this.disposed)return;const file=this.executable();if(!file)return;
  try{
   const child=spawn(file,['--watch-focus',String(process.pid)],{windowsHide:true,stdio:['pipe','pipe','ignore'],shell:false});this.watcher=child;
   const lines=readline.createInterface({input:child.stdout});lines.on('line',line=>{if(line.length>MAX_LINE)return;try{this.heard(JSON.parse(line));}catch{}});child.stdin.on('error',()=>{});
   child.on('error',()=>{});child.on('close',()=>{this.focus='0';if(this.watcher===child)this.watcher=null;lines.close();this.settleAll();this.retryWatch();});
  }catch{this.watcher=null;}
 }
 heard(d){
  if(d.event==='focus'&&/^\d+$/.test(d.handle)){this.focus=d.handle;this.watchDelay=WATCH_RETRY;}
  else if(d.event==='armed')this.settle(d.id,/^[1-9]\d*$/.test(d.handle)?d.handle:null);
  else if(d.event==='clipboard'&&typeof d.text==='string')this.onClipboardText(d.text);
 }
 // Without the watcher every paste would be refused, so a lost one is started again, a little later each time.
 retryWatch(){if(this.disposed)return;clearTimeout(this.watchTimer);this.watchTimer=setTimeout(()=>this.watch(),this.watchDelay);this.watchTimer.unref?.();this.watchDelay=Math.min(WATCH_RETRY_MAX,this.watchDelay*2);}
 // Answers carry the number of their request, so a late one is never taken for the next key's window.
 settle(id,handle){const waiter=this.waiters.get(id);if(!waiter)return;this.waiters.delete(id);clearTimeout(waiter.timer);waiter.resolve(handle);}
 settleAll(){for(const id of [...this.waiters.keys()])this.settle(id,null);}
 /** Asks the watcher, the moment a key fired, which window is in front; null when there is no answer. */
 arm(){
  if(!this.watcher?.stdin.writable){this.watch();return Promise.resolve(null);}
  const id=++this.armId;
  return new Promise(resolve=>{this.waiters.set(id,{resolve,timer:setTimeout(()=>this.settle(id,null),ARM_TIMEOUT)});this.watcher.stdin.write('arm '+id+'\n');});
 }
 /** One request to a new helper process; resolves to its answer {ok,code?,data?}. */
 call(request){
  const file=this.executable();if(!file)return Promise.resolve({ok:false,code:'NO_HELPER'});
  if(this.active)return Promise.resolve({ok:false,code:'BUSY'});
  return new Promise(resolve=>{
   let child;try{child=spawn(file,[],{windowsHide:true,stdio:['pipe','pipe','ignore'],shell:false});}catch{resolve({ok:false,code:'NATIVE_START'});return;}
   this.active=true;let final=null,done=false;const lines=readline.createInterface({input:child.stdout});child.stdin.on('error',()=>{});
   const finish=value=>{if(done)return;done=true;lines.close();this.active=false;resolve(value);};
   lines.on('line',line=>{if(line.length>MAX_LINE)return;try{const d=JSON.parse(line);if(d.event==='result')final={ok:d.ok===true,code:typeof d.code==='string'?d.code:undefined,data:d.data};}catch{}});
   child.once('error',()=>finish({ok:false,code:'NATIVE_START'}));child.once('close',()=>finish(final||{ok:false,code:'NATIVE_EXIT'}));
   child.stdin.end(JSON.stringify(request)+'\n');
  });
 }
 dispose(){this.disposed=true;clearTimeout(this.watchTimer);this.settleAll();try{this.watcher?.stdin.end();}catch{}}
}

class ShortcutService{
 /** isTaken(key): true when the desk itself uses the key. */
 constructor({file,globalShortcut,helper,isTaken=()=>false,say=echo,onChange=()=>{},onNotice=()=>{},storage=store,now=()=>Date.now()}){
  Object.assign(this,{file,keys:globalShortcut,helper,isTaken,say,onChange,onNotice,storage,now});
  this.registered=new Set();this.errors={};this.config=store.empty();this.loadError=null;this.busy=false;this.capture=false;this.lastFire=new Map();this.captureTimer=null;
 }
 init(){try{this.config=this.storage.read(this.file);}catch(error){this.loadError=error.code||'READ';}this.registerAll();this.helper.watch();return this.state();}
 problem(code,rowId){return{ok:false,code,message:this.say(explain(code)),...(rowId?{rowId}:{})};}
 state(){
  return{config:this.config,available:this.helper.available(),busy:this.busy,capture:this.capture,loadError:this.loadError&&this.say(explain(this.loadError)),
   registrations:this.config.shortcuts.map(row=>({id:row.id,registered:row.enabled&&this.registered.has(row.key),message:this.errors[row.id]||''}))};
 }
 changed(){this.onChange(this.state());}
 bind(key){
  if(this.isTaken(key))return false;
  try{if(this.keys.register(key,()=>{const row=this.config.shortcuts.find(r=>r.enabled&&r.key===key);if(row)void this.fire(row.id,this.helper.arm());})===true){this.registered.add(key);return true;}}catch{}
  return false;
 }
 release(key){try{this.keys.unregister(key);}catch{}this.registered.delete(key);}
 registerAll(){
  this.errors={};if(this.capture||this.loadError||!this.helper.available())return;
  for(const row of this.config.shortcuts)if(row.enabled&&!this.registered.has(row.key)&&!this.bind(row.key))this.errors={...this.errors,[row.id]:this.say('short.err.taken')};
 }
 /** Saves the whole list. A new key is taken from Windows first; when that or the disk fails, the old list stays as it was. */
 save(input){
  const added=[];
  try{
   if(this.loadError)throw new store.ShortcutError('READ');
   const next=store.validate(input);
   if(next.revision!==this.config.revision)throw new store.ShortcutError('STALE');
   if(this.busy)throw new store.ShortcutError('BUSY');
   if(this.capture)throw new store.ShortcutError('CAPTURE');
   const wanted=new Set(next.shortcuts.filter(r=>r.enabled).map(r=>r.key));
   if(this.helper.available())for(const row of next.shortcuts.filter(r=>r.enabled))if(!this.registered.has(row.key)){if(!this.bind(row.key))throw new store.ShortcutError('TAKEN',row.id);added.push(row.key);}
   const saved={...next,revision:next.revision+1};
   try{this.storage.write(this.file,saved);}catch{throw new store.ShortcutError('SAVE');}
   this.config=saved;for(const key of [...this.registered])if(!wanted.has(key))this.release(key);this.errors={};this.changed();
   return{ok:true,message:this.say('short.saved'),state:this.state()};
  }catch(error){for(const key of added)this.release(key);return this.problem(error.code||'VALUE',error.rowId);}
 }
 /** While a key is being picked anywhere on the desk, these keys rest too. */
 setCapture(on){
  if(typeof on!=='boolean')return;clearTimeout(this.captureTimer);this.capture=on;
  if(on){for(const key of [...this.registered])this.release(key);this.captureTimer=setTimeout(()=>this.setCapture(false),CAPTURE_MS);this.captureTimer.unref?.();}
  else this.registerAll();
  this.changed();
 }
 /** Runs when its key is pressed; armed resolves to the window that was in front at that moment. */
 async fire(id,armed=null){
  const row=this.config.shortcuts.find(r=>r.id===id);if(!row||!row.enabled||this.capture)return this.problem('BUSY');
  if(this.busy||this.now()-(this.lastFire.get(id)||0)<REPEAT_MS)return this.problem('BUSY');
  this.lastFire.set(id,this.now());this.busy=true;this.changed();
  try{
   const target=armed?await armed:null;
   const result=await this.helper.call({operation:'paste',text:row.text,expectedWindow:target||this.helper.focus,accelerator:row.key});
   // The text itself is never shown in a notice: it may be a password.
   if(!result.ok)this.onNotice({title:this.say('short.failed',{name:row.label}),body:this.say(explain(result.code)),error:true});
   else if(result.data?.targetElevated)this.onNotice({title:this.say('short.maybe',{name:row.label}),body:this.say('short.elevated'),error:true});
   else this.onNotice({title:row.label,body:this.say('short.pasted')});
   return result;
  }finally{this.busy=false;this.changed();}
 }
 dispose(){clearTimeout(this.captureTimer);for(const key of [...this.registered])this.release(key);this.helper.dispose();}
}
module.exports={ShortcutService,NativeHelper,explain,EXPLAIN};
