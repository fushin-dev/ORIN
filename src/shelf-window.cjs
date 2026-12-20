'use strict';
// The shelf window: a frameless strip across the top of the screen, opened by a key or from the desk, with narrow checked requests.
const path=require('node:path');
// Ctrl+Alt+Space is left alone: other programs often use it for their quick boxes.
const KEYS=Object.freeze(['Alt+Shift+Space','Control+Shift+Space','Control+Alt+B']),SHELF_HEIGHT=250,PAGE='/shelf.html',MAX_DRAG=100;
const echo=key=>key;

// Electron 45 replaced clipboard.writeImage with the async ClipboardItem API; both are supported.
async function writeImage({clipboard,ClipboardItem},img){
 if(typeof clipboard.writeImage==='function'){clipboard.writeImage(img);return;}
 await clipboard.write([new ClipboardItem({'image/png':new Blob([img.toPNG()],{type:'image/png'})})]);
}

class ShelfWindow{
 /** home: 'orin://desk/'; lang() names the language of the page; icon: a picture used when dragging a file without a thumbnail. */
 constructor({electron,service,home,root,icon,title='',lang=()=>'en',say=echo,testing=false}){
  Object.assign(this,{electron,service,home,root,icon,title,lang,say,testing});this.win=null;this.mode='shelf';this.dragging=false;
 }
 bounds(mode){
  const {screen}=this.electron,area=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  if(mode==='preview'){const width=Math.round(area.width*0.78),height=Math.round(area.height*0.84);return{x:Math.round(area.x+(area.width-width)/2),y:Math.round(area.y+(area.height-height)/2),width,height};}
  // The line hangs across the whole top edge of the screen, like a clothesline.
  return{x:area.x,y:area.y,width:area.width,height:SHELF_HEIGHT};
 }
 create(){
  const {BrowserWindow}=this.electron;
  const win=new BrowserWindow({...this.bounds('shelf'),show:false,frame:false,resizable:false,movable:false,minimizable:false,maximizable:false,fullscreenable:false,skipTaskbar:true,alwaysOnTop:true,transparent:true,hasShadow:false,backgroundColor:'#00000000',title:this.title,autoHideMenuBar:true,
   webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,preload:path.join(this.root,'shelf-preload.cjs')}});
  win.setAlwaysOnTop(true,'pop-up-menu');
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
  win.on('blur',()=>{if(!this.dragging&&!this.testing)this.hide();});win.on('closed',()=>{this.win=null;});
  this.ready=win.loadURL(this.home+PAGE.slice(1)+'?lang='+this.lang()).catch(()=>{});this.win=win;return win;
 }
 alive(){return!!this.win&&!this.win.isDestroyed();}
 async show(){
  const win=this.alive()?this.win:this.create();this.setMode('shelf');this.service.rescan();await this.ready;if(!this.alive())return;
  win.webContents.send('orin:shelf-opened',this.service.state());win.show();win.focus();
 }
 hide(){if(this.alive()&&this.win.isVisible())this.win.hide();}
 toggle(){if(this.alive()&&this.win.isVisible()&&this.win.isFocused())this.hide();else void this.show();}
 setMode(mode){
  if(mode!=='shelf'&&mode!=='preview')return{ok:false};
  this.mode=mode;if(this.alive())this.win.setBounds(this.bounds(mode));return{ok:true};
 }
 onChange(state){if(this.alive())this.win.webContents.send('orin:shelf-changed',state);}
 checkSender(event){
  let url;try{url=new URL(event.senderFrame?.url);}catch{}
  const win=this.win;
  if(!this.alive()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||url?.protocol!=='orin:'||url.hostname!=='desk'||url.pathname!==PAGE)throw new Error('Not allowed');
 }
 async thumbnail(id){
  const item=this.service.get(id);if(!item||item.kind==='text')return null;
  const cached=this.service.thumbs.get(id);if(cached)return cached.toDataURL();
  const {nativeImage,app}=this.electron;let img=null;
  try{img=await nativeImage.createThumbnailFromPath(item.path,{width:320,height:200});}catch{img=null;}
  if(!img||img.isEmpty()){try{img=await app.getFileIcon(item.path,{size:'large'});}catch{img=null;}}
  if(!img||img.isEmpty())return null;
  this.service.thumbs.set(id,img);return img.toDataURL();
 }
 async copy(id){
  const {clipboard}=this.electron,item=this.service.get(id);if(!item)return{ok:false,message:this.say('shelf.missing')};
  if(item.kind==='text'){await clipboard.writeText(item.text);return{ok:true,message:this.say('shelf.copiedText')};}
  if(item.image){const img=this.service.loadImage(id);if(!img)return{ok:false,message:this.say('shelf.imageBad')};await writeImage(this.electron,img);return{ok:true,message:this.say('shelf.copiedImage')};}
  await clipboard.writeText(item.path);return{ok:true,message:this.say('shelf.copiedPath')};
 }
 async open(id){const item=this.service.get(id);if(!item||item.kind==='text')return{ok:false,message:this.say('shelf.missing')};const error=await this.electron.shell.openPath(item.path);return{ok:!error,message:this.say(error?'shelf.notOpened':'shelf.opened')};}
 reveal(id){const item=this.service.get(id);if(!item||item.kind==='text')return{ok:false,message:this.say('shelf.missing')};this.electron.shell.showItemInFolder(item.path);return{ok:true,message:this.say('shelf.shown')};}
 drag(event,ids){
  const items=ids.map(id=>this.service.get(id)).filter(item=>item&&item.kind!=='text');if(!items.length)return;
  const files=items.map(item=>item.path);let icon=this.service.thumbs.get(items[0].id);
  icon=!icon||icon.isEmpty()?this.electron.nativeImage.createFromPath(this.icon):icon.resize({width:96});
  this.dragging=true;
  try{event.sender.startDrag({file:files[0],files,icon});}finally{setTimeout(()=>{this.dragging=false;},400);}
 }
 registerIpc(ipcMain){
  const id=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v)?v:null;
  const ops={
   'state':{args:0,run:()=>this.service.state()},
   'thumb':{args:1,run:v=>this.thumbnail(id(v))},
   'image':{args:1,run:v=>this.service.imageData(id(v))},
   'crop':{args:2,run:(v,rect)=>this.service.saveCrop(id(v),rect)},
   'copy':{args:1,run:v=>this.copy(id(v))},
   'open':{args:1,run:v=>this.open(id(v))},
   'reveal':{args:1,run:v=>this.reveal(id(v))},
   'text':{args:1,run:v=>{const item=this.service.get(id(v));return item?.kind==='text'?{ok:true,text:item.text}:{ok:false,message:this.say('shelf.missing')};}},
   'remove-text':{args:1,run:v=>this.service.removeText(id(v))},
   'clear-texts':{args:0,run:()=>this.service.clearTexts()},
   'mode':{args:1,run:v=>this.setMode(v)},
   'hide':{args:0,run:()=>{this.hide();return{ok:true};}}
  };
  for(const [name,op]of Object.entries(ops))ipcMain.handle('orin:shelf-'+name,(event,...args)=>{
   this.checkSender(event);if(args.length!==op.args)throw new TypeError('Wrong request');return op.run(...args);
  });
  ipcMain.on('orin:shelf-drag',(event,value)=>{try{this.checkSender(event);}catch{return;}if(!Array.isArray(value)||value.length>MAX_DRAG)return;this.drag(event,value.map(id));});
 }
 /** A new language: the page is loaded again the next time it is shown. */
 reset(){if(this.alive())this.win.destroy();this.win=null;}
 dispose(){this.reset();}
}
module.exports={ShelfWindow,KEYS,writeImage,PAGE};
