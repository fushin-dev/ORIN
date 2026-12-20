'use strict';
// The small download window in the lower right corner. It grows into the video editor and shrinks back; the desk stays as it is.
const fs=require('node:fs'),path=require('node:path');
const PAGE='/download.html',MARGIN=14,MINI={width:400,height:330,minHeight:180,maxHeight:620},EDITOR={width:980,height:720,minWidth:760,minHeight:560};
const MAX_URL=2048,TASKBAR=48,ON_TOP_TRIES=10,ON_TOP_WAIT_MS=150,KEYS=Object.freeze(['Alt+Shift+D','Control+Alt+Shift+D']);
// Only these fixed, official pages are ever opened from the window.
const TOOL_PAGES=Object.freeze({'yt-dlp':'https://github.com/yt-dlp/yt-dlp','ffmpeg':'https://ffmpeg.org'});
const echo=key=>key;

/** Keeps the lower right corner where it is and the whole window on the screen. */
function anchored(current,{width,height},area){
 const w=Math.min(width,area.width),h=Math.min(height,area.height);
 const x=current.x+current.width-w,y=current.y+current.height-h;
 return{x:Math.round(Math.max(area.x,Math.min(x,area.x+area.width-w))),y:Math.round(Math.max(area.y,Math.min(y,area.y+area.height-h))),width:Math.round(w),height:Math.round(h)};
}
/** A taskbar that floats over the windows reserves no room, so the strip it covers is left free here. */
function usableArea({bounds,workArea}){return workArea.y+workArea.height===bounds.y+bounds.height?{...workArea,height:workArea.height-TASKBAR}:workArea;}

class DownloadWindow{
 constructor({electron,home,root,icon,title='',lang=()=>'en',say=echo,getDownloads,getEditor,linkFrom,toolsDir,notify=()=>{},testing=false}){
  Object.assign(this,{electron,home,root,icon,title,lang,say,getDownloads,getEditor,linkFrom,toolsDir,notify,testing});this.win=null;this.mode='mini';this.miniHeight=MINI.height;this.seen={};this.closing=false;
 }
 alive(){return!!this.win&&!this.win.isDestroyed();}
 corner(){const {screen}=this.electron,a=usableArea(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));return{x:a.x+a.width-MARGIN,y:a.y+a.height-MARGIN,width:0,height:0};}
 create(){
  const {BrowserWindow}=this.electron;
  const win=new BrowserWindow({width:MINI.width,height:MINI.height,show:false,frame:false,resizable:false,minimizable:false,maximizable:false,fullscreenable:false,skipTaskbar:true,alwaysOnTop:true,backgroundColor:'#17151c',title:this.title,icon:this.icon,autoHideMenuBar:true,
   webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,preload:path.join(this.root,'download-preload.cjs')}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
  for(const name of ['show','focus','blur'])win.on(name,()=>this.keepOnTop());
  win.on('close',event=>{if(!this.closing){event.preventDefault();win.hide();}});win.on('closed',()=>{if(this.win===win){this.win=null;this.mode='mini';}});
  this.ready=win.loadURL(this.home+PAGE.slice(1)+'?lang='+this.lang()).catch(()=>{});this.win=win;return win;
 }
 place(current){
  const {screen}=this.electron,area=usableArea(screen.getDisplayNearestPoint({x:Math.round(current.x+current.width/2),y:Math.round(current.y+current.height/2)}));
  this.win.setBounds(anchored(current,this.mode==='editor'?EDITOR:{width:MINI.width,height:this.miniHeight},area));
 }
 /** Opens ready to paste. A link given by the desk, or one already on the clipboard, is filled in. */
 async show(link=null){
  const win=this.alive()?this.win:this.create(),wasVisible=win.isVisible();
  if(!wasVisible&&this.mode==='mini')this.place(this.corner());
  win.show();win.focus();await this.ready;
  if(link===null)try{link=String(await this.electron.clipboard.readText());}catch{link='';}
  if(this.alive())win.webContents.send('orin:download-opened',this.linkFrom(link));
 }
 hide(){if(this.alive())this.win.hide();}
 toggle(){if(this.alive()&&this.win.isVisible()&&this.win.isFocused())this.hide();else void this.show();}
 setMode(mode){
  if(!['mini','editor'].includes(mode)||!this.alive())return{ok:false};
  this.mode=mode;const win=this.win,current=win.getBounds(),big=mode==='editor';
  // The editor is a work window: others may cover it and it has its own taskbar button. The small one stays on top for pasting.
  win.setResizable(big);win.setMinimumSize(...(big?[EDITOR.minWidth,EDITOR.minHeight]:[MINI.width,MINI.minHeight]));win.setSkipTaskbar(!big);
  this.place(current);if(!big&&win.isVisible())win.focus();this.keepOnTop();return{ok:true};
 }
 /** Windows refuses the flag to a window it does not count as being in front, so a refused request is repeated for a moment. */
 keepOnTop(tries=ON_TOP_TRIES){
  clearTimeout(this.onTopTimer);const wanted=this.mode==='mini';if(!this.alive()||this.win.isAlwaysOnTop()===wanted)return;
  this.win.setAlwaysOnTop(wanted);if(this.win.isAlwaysOnTop()!==wanted&&tries>1)this.onTopTimer=setTimeout(()=>this.keepOnTop(tries-1),ON_TOP_WAIT_MS);
 }
 setHeight(value){
  if(!Number.isFinite(value)||!this.alive())return{ok:false};
  this.miniHeight=Math.round(Math.max(MINI.minHeight,Math.min(value,MINI.maxHeight)));if(this.mode==='mini')this.place(this.win.getBounds());return{ok:true};
 }
 state(){
  const downloads=this.getDownloads().state(),editor=this.getEditor(),strip=({file,...job})=>({...job,videoId:editor.idOf(file)});
  return{tools:downloads.tools,job:downloads.job&&strip(downloads.job),videos:editor.videos(),edit:editor.state()};
 }
 changed(){
  const state=this.state();if(this.alive())this.win.webContents.send('orin:download-changed',state);
  // A finished job is told with the small notice only when the window is not there to show it.
  for(const [name,job]of [['download',state.job],['edit',state.edit.job]]){
   const before=this.seen[name];this.seen={...this.seen,[name]:job?.status};
   if(before!=='running'||!['done','failed'].includes(job?.status)||(this.alive()&&this.win.isVisible()))continue;
   this.notify({title:this.say(name==='download'?(job.status==='done'?'dl.notice.done':'dl.notice.failed'):(job.status==='done'?'vid.notice.done':'vid.notice.failed')),body:job.message,error:job.status==='failed'});
  }
 }
 checkSender(event){
  let url;try{url=new URL(event.senderFrame?.url);}catch{}
  if(!this.alive()||event.sender!==this.win.webContents||event.senderFrame!==this.win.webContents.mainFrame||url?.protocol!=='orin:'||url.hostname!=='desk'||url.pathname!==PAGE)throw new Error('Not allowed');
 }
 async openFolder(dir,key){try{fs.mkdirSync(dir,{recursive:true});}catch{return{ok:false,message:this.say('dl.err.folder')};}const error=await this.electron.shell.openPath(dir);return{ok:!error,message:this.say(error?'dl.err.folder':key)};}
 registerIpc(ipcMain){
  const {shell}=this.electron,id=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v)?v:null,bad=()=>({ok:false,message:this.say('dl.err.request')});
  const reveal=file=>{if(!file)return{ok:false,message:this.say('dl.err.noShow')};shell.showItemInFolder(file);return{ok:true,message:this.say('dl.shown')};};
  const ops={
   'state':{args:0,run:()=>this.state()},
   'start':{args:1,run:r=>r&&typeof r==='object'&&typeof r.url==='string'&&r.url.length<=MAX_URL&&typeof r.kind==='string'?this.getDownloads().start({url:r.url,kind:r.kind}):bad()},
   'cancel':{args:0,run:()=>this.getDownloads().cancel()},
   'open-folder':{args:0,run:()=>this.openFolder(this.getDownloads().outputDir,'dl.folderOpened')},
   'open-tools':{args:0,run:()=>this.openFolder(this.toolsDir,'dl.toolsOpened')},
   'tool-page':{args:1,run:async name=>{if(typeof name!=='string'||!Object.hasOwn(TOOL_PAGES,name))return bad();await shell.openExternal(TOOL_PAGES[name]);return{ok:true};}},
   'show-file':{args:0,run:()=>reveal(this.getDownloads().state().job?.file)},
   'edit-open':{args:1,run:v=>this.getEditor().open(id(v))},
   'edit-frame':{args:1,run:r=>r&&typeof r==='object'?this.getEditor().saveFrame({time:r.time,png:r.png}):bad()},
   'edit-export':{args:1,run:r=>r&&typeof r==='object'?this.getEditor().export({plan:r.plan,mode:r.mode}):bad()},
   'edit-cancel':{args:0,run:()=>this.getEditor().cancel()},
   'edit-show-file':{args:0,run:()=>reveal(this.getEditor().lastFile)},
   'mode':{args:1,run:v=>this.setMode(v)},
   'height':{args:1,run:v=>this.setHeight(v)},
   'hide':{args:0,run:()=>{this.hide();return{ok:true};}}
  };
  for(const [name,op]of Object.entries(ops))ipcMain.handle('orin:download-'+name,(event,...args)=>{
   this.checkSender(event);if(args.length!==op.args)throw new TypeError('Wrong request');return op.run(...args);
  });
 }
 /** A new language: the page is loaded again the next time it is shown. */
 reset(){clearTimeout(this.onTopTimer);if(this.alive()){this.closing=true;this.win.destroy();this.closing=false;}this.win=null;this.mode='mini';}
 dispose(){this.closing=true;clearTimeout(this.onTopTimer);if(this.alive())this.win.destroy();}
}
module.exports={DownloadWindow,anchored,usableArea,PAGE,KEYS,TOOL_PAGES};
