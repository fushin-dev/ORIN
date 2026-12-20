'use strict';
// A short notice at the lower right that takes no focus and leaves by itself, for what happens while the desk is hidden.
const SHOWN_MS=2000,ERROR_MS=4500,WIDTH=390,HEIGHT=106,EDGE=16;
class Notice{
 constructor({BrowserWindow,screen,home}){Object.assign(this,{BrowserWindow,screen,home});this.win=null;this.timer=null;}
 /** error: a red mark and a little more time to read. */
 show(title,body='',{error=false}={}){
  this.dispose();const area=this.screen.getPrimaryDisplay().workArea;
  const win=new this.BrowserWindow({width:WIDTH,height:HEIGHT,x:area.x+area.width-WIDTH-EDGE,y:area.y+area.height-HEIGHT-EDGE,show:false,frame:false,transparent:true,resizable:false,movable:false,skipTaskbar:true,focusable:false,alwaysOnTop:true,hasShadow:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  this.win=win;win.setIgnoreMouseEvents(true);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
  win.loadURL(this.home+'notice.html?'+new URLSearchParams({title:String(title).slice(0,120),body:String(body).slice(0,500),...(error?{error:'1'}:{})})).then(()=>{if(this.win!==win||win.isDestroyed())return;win.showInactive();this.timer=setTimeout(()=>this.dispose(),error?ERROR_MS:SHOWN_MS);}).catch(()=>{if(this.win===win)this.dispose();});
 }
 dispose(){clearTimeout(this.timer);const win=this.win;this.win=null;if(win&&!win.isDestroyed())win.destroy();}
}
module.exports={Notice};
