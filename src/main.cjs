'use strict';
const {app,BrowserWindow,Menu,Tray,dialog,globalShortcut,ipcMain,nativeImage,net,protocol,screen,session,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {Settings}=require('./settings.cjs'),{Cards,openCard,starters}=require('./cards.cjs'),{Hotkeys}=require('./hotkeys.cjs'),{Updates,usable}=require('./updates.cjs'),{Notice}=require('./notice.cjs');
const TEXT=require('./renderer/text.js'),BRAND=require('./renderer/brand.js');
const option=name=>process.argv.find(arg=>arg.startsWith('--'+name+'='))?.slice(name.length+3);
const DEMO=process.argv.includes('--demo'),HIDDEN=process.argv.includes('--hidden'),HOME='orin://desk/',RENDERER=path.join(__dirname,'renderer'),ICON=path.join(__dirname,'..','assets','icon.ico'),LOG_LIMIT=200000;
protocol.registerSchemesAsPrivileged([{scheme:'orin',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
// The demo never touches the real cards and settings.
const data=option('data')||(DEMO?path.join(app.getPath('temp'),'orin-demo'):null);if(data)app.setPath('userData',path.resolve(data));
app.setAppUserModelId('orin.desk');
if(!app.requestSingleInstanceLock()){app.quit();}else{
 let win=null,tray=null,settings,cards,keys,updates,notice,quitting=false;
 const lang=()=>TEXT.pick(settings.get('lang')==='auto'?app.getLocale().split('-')[0]:settings.get('lang')),t=(key,values)=>TEXT.speaker(lang())(key,values);
 function log(message){const file=path.join(app.getPath('userData'),'orin.log');try{if(fs.existsSync(file)&&fs.statSync(file).size>LOG_LIMIT)fs.renameSync(file,file+'.old');fs.appendFileSync(file,new Date().toISOString()+' '+message+'\n');}catch{}}
 const send=(name,value)=>{if(win&&!win.isDestroyed())win.webContents.send('orin:'+name,value);};
 const shown=()=>({fullscreen:!!win?.isFullScreen(),trayOnly:settings.get('trayOnly'),muted:settings.get('muted'),autoUpdate:settings.get('autoUpdate'),lang:Object.hasOwn(TEXT.LANGS,settings.get('lang'))?settings.get('lang'):'auto',startup:startsWithWindows(),canStartup:app.isPackaged&&!DEMO,version:app.getVersion(),keys:keys.state()});
 const changed=()=>{send('settings-changed',shown());refreshTray();};
 const LOGIN={args:['--hidden']},startsWithWindows=()=>app.isPackaged&&app.getLoginItemSettings(LOGIN).openAtLogin;
 function show(){if(!win||win.isDestroyed())return;if(win.isMinimized())win.restore();win.show();win.focus();}
 const toggle=()=>win?.isVisible()&&win.isFocused()?win.hide():show();
 function mute(on){settings.set('muted',on);changed();}
 function toggleMute(){mute(!settings.get('muted'));notice.show(t(settings.get('muted')?'mute.on':'mute.off',{app:BRAND.app}),t('key.mute.note'));}
 function refreshTray(){tray?.setContextMenu(Menu.buildFromTemplate([{label:t('tray.open'),click:show},{label:t('tray.mute'),type:'checkbox',checked:settings.get('muted'),click:item=>mute(item.checked)},{type:'separator'},{label:t('tray.quit'),click:()=>app.quit()}]));}
 const home=()=>HOME+'index.html?lang='+lang();

 const change={
  fullscreen:on=>{win.setFullScreen(on);settings.set('fullscreen',on);},trayOnly:on=>{settings.set('trayOnly',on);win.setSkipTaskbar(on);},muted:on=>settings.set('muted',on),autoUpdate:on=>settings.set('autoUpdate',on),
  startup:on=>{if(app.isPackaged&&!DEMO)app.setLoginItemSettings({...LOGIN,openAtLogin:on});},
  lang:value=>{if(value!=='auto'&&!Object.hasOwn(TEXT.LANGS,value))throw new TypeError('Unknown language');settings.set('lang',value);if(keys.capturing)keys.capture(false);win.loadURL(home()).catch(error=>log('Language: '+error.message));}
 };
 /** Only the desk itself may ask, and only with the expected kinds of values. */
 function answer(name,kinds,run){
  ipcMain.handle('orin:'+name,(event,...args)=>{
   if(!win||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||!event.senderFrame.url.startsWith(HOME))throw new Error('Not allowed');
   if(args.length!==kinds.length||args.some((arg,i)=>kinds[i]!=='any'&&typeof arg!==kinds[i]))throw new TypeError('Wrong request');return run(...args);
  });
 }
 const told=result=>result.why?{...result,message:t(result.why)}:result;
 function listen(){
  answer('cards',[],()=>cards.state());
  answer('card-save',['object'],card=>told(cards.save(card)));
  answer('card-remove',['string'],id=>told(cards.remove(id)));
  answer('card-hide',['string','boolean'],(id,hidden)=>told(cards.setHidden(id,hidden)));
  answer('card-open',['string'],async id=>{const card=cards.find(id);if(!card)return told({ok:false,why:'error.card'});if(DEMO){await new Promise(resolve=>setTimeout(resolve,900));return{ok:true};}return told(await openCard(card,shell));});
  answer('pick-target',['boolean'],async folder=>{const picked=await dialog.showOpenDialog(win,{title:t(folder?'edit.pickFolder':'edit.pickFile'),properties:[folder?'openDirectory':'openFile','dontAddToRecent']});return picked.canceled?null:picked.filePaths[0];});
  answer('settings',[],shown);
  answer('setting-set',['string','any'],(name,value)=>{if(!Object.hasOwn(change,name)||typeof value!==(name==='lang'?'string':'boolean'))throw new TypeError('Unknown setting');change[name](value);changed();return shown();});
  answer('key-set',['string','string'],(id,value)=>{const result=keys.set(id,value);return{ok:result.ok,message:t(result.message)};});
  answer('key-capture',['boolean'],on=>keys.capture(on));
  answer('update',[],()=>updates.state());answer('update-check',[],()=>updates.check());
  answer('update-install',[],()=>{quitting=true;try{const going=updates.install();if(!going)quitting=false;return going;}catch(error){quitting=false;log('Update: '+error.message);return false;}});
  answer('window',['string'],action=>{if(action==='minimize')settings.get('trayOnly')?win.hide():win.minimize();if(action==='close')win.close();if(action==='fullscreen'){change.fullscreen(!win.isFullScreen());changed();}});
 }
 /** Serves only the files of the renderer folder. */
 async function serve(request){
  const url=new URL(request.url);let name;try{name=decodeURIComponent(url.pathname).replace(/^\/+/,'')||'index.html';}catch{return new Response('',{status:400});}
  const file=path.resolve(RENDERER,name);if(url.hostname!=='desk'||!file.startsWith(RENDERER+path.sep))return new Response('',{status:403});
  try{return await net.fetch(pathToFileURL(file).href);}catch{return new Response('',{status:404});}
 }
 function openWindow(){
  const away=HIDDEN||option('check')!==undefined;
  win=new BrowserWindow({width:1440,height:900,minWidth:1000,minHeight:700,title:BRAND.app,icon:ICON,frame:false,show:!away,fullscreen:!away&&settings.get('fullscreen'),skipTaskbar:settings.get('trayOnly'),backgroundColor:'#05081c',autoHideMenuBar:true,
   webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(HOME))event.preventDefault();});
  for(const name of ['enter-full-screen','leave-full-screen'])win.on(name,()=>changed());
  win.on('show',()=>win.setSkipTaskbar(settings.get('trayOnly')));// Windows gives the button back when a window is shown
  win.on('blur',()=>{if(keys.capturing)keys.capture(false);});
  win.on('close',event=>{if(!quitting){event.preventDefault();win.hide();}});win.on('query-session-end',()=>{quitting=true;});
  return win.loadURL(home());
 }
 function updater(){
  if(!app.isPackaged||DEMO)return null;
  try{if(!usable(fs.readFileSync(path.join(process.resourcesPath,'app-update.yml'),'utf8')))return null;}catch{return null;}
  return require('electron-updater').autoUpdater;
 }
 app.on('second-instance',(_event,argv)=>{if(argv.includes('--quit'))app.quit();else if(!argv.includes('--hidden'))show();});
 app.on('before-quit',()=>{quitting=true;keys?.dispose();updates?.dispose();notice?.dispose();});app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(async()=>{
  settings=new Settings({file:path.join(app.getPath('userData'),'settings.json'),onLog:log});
  const demo=()=>{const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'..','demo','cards.json'),'utf8'));return rows[lang()]||rows.en;},noKeys={register:()=>true,unregister(){}};
  cards=new Cards({file:path.join(app.getPath('userData'),DEMO?'demo-cards.json':'cards.json'),starters:()=>DEMO?demo():starters({folder:name=>app.getPath(name),t}),onLog:log});
  if(DEMO)cards.state=async()=>cards.list().map(card=>({...card,state:'ready'}));
  keys=new Hotkeys({globalShortcut:DEMO||option('check')!==undefined?noKeys:globalShortcut,chosen:settings.get('keys'),save:chosen=>settings.set('keys',chosen),onChange:()=>changed(),onLog:log,
   actions:{show:{usual:['Alt+Super+Home'],run:toggle},mute:{usual:['Alt+Super+O','Control+Alt+Shift+O'],run:toggleMute},icons:{usual:['Alt+Super+S','Control+Alt+Shift+Y'],run:()=>send('reset-icons')}}});
  notice=new Notice({BrowserWindow,screen,home:HOME});
  updates=new Updates({updater:updater(),automatic:()=>settings.get('autoUpdate'),onChange:state=>send('update-changed',state),onLog:log});
  session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));session.defaultSession.setPermissionCheckHandler(()=>false);
  protocol.handle('orin',serve);listen();
  if(option('check')!==undefined){await openWindow();return;}
  if(!DEMO)keys.start();await openWindow();
  tray=new Tray(nativeImage.createFromPath(ICON));tray.setToolTip(BRAND.app);tray.on('click',show);refreshTray();updates.start();
 }).catch(error=>{log('Start failed: '+(error?.stack||error));app.exit(1);});
}
