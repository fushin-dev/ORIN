'use strict';
// Runs the real program with its own data folder and checks the shelf, the download window with its editor, and the
// text shortcuts dialog in real windows: npm run test:desk. No network is used. The editor part needs FFmpeg and is
// skipped without it. The clipboard is put back as it was at the end.
const {app,BrowserWindow,ClipboardItem,clipboard,nativeImage}=require('electron'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {findTools}=require('../src/media-download.cjs');
const data=fs.mkdtempSync(path.join(os.tmpdir(),'orin-tools-')),results=[],wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
process.argv.push('--check=1','--data='+data);app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion');
fs.writeFileSync(path.join(data,'settings.json'),'{"lang":"en"}');
// What the shelf finds: a report that arrived first, then a screenshot.
const screens=path.join(data,'screenshots'),downloads=path.join(data,'downloads');fs.mkdirSync(screens);fs.mkdirSync(downloads);
fs.writeFileSync(path.join(downloads,'report.pdf'),'%PDF-1.4 test');const old=(Date.now()-60000)/1000;fs.utimesSync(path.join(downloads,'report.pdf'),old,old);
fs.copyFileSync(path.join(__dirname,'..','assets','icon.png'),path.join(screens,'Screenshot test.png'));
const tools=findTools({dir:path.join(data,'tools')}),ffmpeg=tools.ffmpeg&&tools.ffprobe?tools.ffmpeg:null;
if(ffmpeg)execFileSync(ffmpeg,['-v','error','-f','lavfi','-i','testsrc2=s=640x360:r=30:d=8','-f','lavfi','-i','sine=d=8','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',path.join(downloads,'Trial video [abcdefghijk].mp4')]);
const {ShelfService}=require('../src/shelf.cjs'),realStart=ShelfService.prototype.start;let shelfService=null;
ShelfService.prototype.start=function(){shelfService=this;return realStart.call(this);};
require('../src/main.cjs');
const check=(name,ok,detail='')=>{results.push(!!ok);process.stdout.write((ok?'ok   ':'FAIL ')+name+(ok?'':' '+JSON.stringify(detail))+'\n');};
const skip=name=>process.stdout.write('skip '+name+'\n');
async function until(run,ms=15000){const end=Date.now()+ms;for(;;){let value;try{value=await run();}catch{value=null;}if(value||Date.now()>end)return value;await wait(100);}}
const snap=async(w,name)=>{const dir=process.env.ORIN_SHOTS;if(!dir||!w||w.isDestroyed())return;fs.mkdirSync(dir,{recursive:true});await wait(400);fs.writeFileSync(path.join(dir,name+'.png'),(await w.webContents.capturePage()).toPNG());};
const find=page=>BrowserWindow.getAllWindows().find(w=>!w.isDestroyed()&&new URL(w.webContents.getURL()||'about:blank').pathname==='/'+page);
const errors=[],watch=win=>win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});

async function shelfChecks(desk){
 await desk(`document.getElementById('shelfButton').click()`);
 const win=await until(()=>find('shelf.html'));check('the shelf button opens the shelf',!!win);if(!win)return;watch(win);
 const js=code=>win.webContents.executeJavaScript(code),key=(keyCode,modifiers=[])=>{for(const type of ['keyDown','char','keyUp'])win.webContents.sendInputEvent({type,keyCode,modifiers});};
 check('the shelf hangs the screenshot first, then the report',await until(()=>js(`(()=>{const names=[...document.querySelectorAll('.shelf-name')].map(e=>e.textContent),a=names.indexOf('Screenshot test.png'),b=names.indexOf('report.pdf');return names.length===${ffmpeg?3:2}&&a>=0&&b>a;})()`)));
 check('the shelf speaks the chosen language',await js(`document.title.endsWith('Shelf')&&document.querySelector('[data-filter=download]').textContent==='Downloads'`));
 await js(`document.querySelector('[data-filter="download"]').click()`);check('the filters work',await js(`document.querySelectorAll('.shelf-card').length===${ffmpeg?2:1}`));
 await snap(win,'shelf');
 await js(`document.querySelector('[data-filter="all"]').click()`);await until(()=>js(`document.querySelectorAll('.shelf-card img').length>=2`),5000);
 win.focus();await js(`[...document.querySelectorAll('.shelf-card')].find(c=>c.querySelector('.shelf-name').textContent==='Screenshot test.png').click()`);key('Enter');
 check('Enter opens the picture in the preview',await until(()=>js(`!document.getElementById('previewView').hidden&&!!document.getElementById('previewCanvas').dataset.ready`)));
 await snap(win,'shelf-preview');
 key('C');await until(()=>js(`document.getElementById('previewView').classList.contains('cropping')`),3000);
 const r=await js(`(()=>{const b=document.getElementById('previewCanvas').getBoundingClientRect();return{x:b.left,y:b.top,w:b.width,h:b.height};})()`),at=(fx,fy)=>({x:Math.round(r.x+r.w*fx),y:Math.round(r.y+r.h*fy)});
 win.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...at(.25,.25)});win.webContents.sendInputEvent({type:'mouseMove',button:'left',...at(.5,.4)});
 win.webContents.sendInputEvent({type:'mouseMove',button:'left',...at(.75,.6)});win.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...at(.75,.6)});await wait(150);key('Enter');
 await until(()=>js(`document.getElementById('previewStatus').textContent.startsWith('Saved:')`));
 const cropped=fs.readdirSync(screens).filter(f=>f.includes('(cropped '));
 const size=cropped.length===1&&nativeImage.createFromPath(path.join(screens,cropped[0])).getSize(),whole=nativeImage.createFromPath(path.join(screens,'Screenshot test.png')).getSize();
 check('C crops and Enter saves a new, smaller picture beside the old one',size&&size.width<whole.width&&size.width>whole.width*.4,{cropped,size,whole});
 key('Enter');check('Enter again copies the picture',await until(()=>js(`document.getElementById('previewStatus').textContent.startsWith('The picture is on the clipboard.')`)));
 key('Escape');await until(()=>js(`!document.getElementById('shelfView').hidden`));
 shelfService.addText('Meeting note\nRoom 2, at half past two.');
 check('a copied text hangs on the line as a note',await until(()=>js(`document.querySelectorAll('.shelf-thumb.note').length===1`)));
 await snap(win,'shelf-note');
 await js(`document.querySelector('[data-filter="text"]').click()`);await js(`document.querySelector('.shelf-card').click()`);key('Enter');
 check('Enter puts the copied text back on the clipboard',await until(async()=>String(await clipboard.readText()).startsWith('Meeting note')));
 key('Escape');check('Esc puts the shelf away',await until(()=>!win.isVisible(),3000));
}

async function downloadChecks(desk){
 await desk(`(()=>{const d=new DataTransfer();d.setData('text/plain','https://youtu.be/jNQXAC9IVRw?si=x');document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}));})()`);
 const win=await until(()=>find('download.html'));check('a video link pasted on the desk opens the download window',!!win);if(!win)return;watch(win);
 const js=code=>win.webContents.executeJavaScript(code);
 check('with the link made plain',await until(()=>js(`document.getElementById('url').value==='https://www.youtube.com/watch?v=jNQXAC9IVRw'`)));
 check('the window sits on top in the lower right corner',win.isAlwaysOnTop()&&win.getBounds().width===400);
 const missing=!tools.ytDlp||!tools.ffmpeg;
 check('missing tools are named, with where to get them',await until(()=>js(`document.getElementById('needs').hidden===${!missing}&&(${!missing}||/yt-dlp|FFmpeg/.test(document.getElementById('needsText').textContent))`)),await js(`document.getElementById('needsText').textContent`));
 check('the rights note is shown',await js(`/right to download/.test(document.querySelector('.rights').textContent)`));
 await snap(win,'download');
 for(const [url,kind,said]of [['https://example.com/v','video','Only YouTube and Instagram'],['https://www.instagram.com/reel/C9abc_D-12/','thumbnail','only from YouTube']]){
  await js(`document.getElementById('url').value='${url}';document.querySelector('[name=kind][value=${kind}]').click();document.getElementById('start').click()`);
  check('refused without starting anything: '+kind,await until(()=>js(`document.getElementById('message').textContent.includes('${said}')`)));
 }
 if(!ffmpeg){skip('the video editor (FFmpeg is not installed)');}else{
  await until(()=>js(`document.querySelectorAll('#videos button').length===1`));
  await js(`document.querySelector('#videos button').click()`);
  check('a downloaded video opens in the editor, playable',await until(()=>js(`!document.getElementById('editor').hidden&&document.getElementById('video').readyState>=2`)));
  check('the editor is a bigger work window',win.getBounds().width>700&&!win.isAlwaysOnTop());
  await snap(win,'editor');
  await js(`(()=>{const v=document.getElementById('video');v.currentTime=3;})()`);await until(()=>js(`Math.abs(document.getElementById('video').currentTime-3)<.1&&!document.getElementById('video').seeking`));
  win.focus();for(const type of ['keyDown','keyUp'])win.webContents.sendInputEvent({type,keyCode:'S'});
  check('S splits at the line',await until(()=>js(`document.querySelectorAll('.part').length===2`)));
  for(const type of ['keyDown','keyUp'])win.webContents.sendInputEvent({type,keyCode:'R'});
  await js(`document.getElementById('save').click()`);
  check('the turned video is saved as a new file',await until(()=>fs.existsSync(path.join(downloads,'Trial video [abcdefghijk] (edited).mp4'))&&js(`/^Saved:/.test(document.getElementById('editMessage').textContent)`),40000));
  await js(`document.getElementById('back').click()`);check('and the window shrinks back',await until(()=>js(`!document.getElementById('mini').hidden`))&&await until(()=>win.getBounds().width===400,3000));
 }
 await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);check('Esc hides the download window',await until(()=>!win.isVisible(),3000));
}

async function shortcutChecks(desk,page){
 await desk(`document.getElementById('shortcutsButton').click()`);
 check('the text shortcuts dialog opens with its plain-text note',await until(()=>desk(`!document.getElementById('shortcutOverlay').hidden&&/plain text/.test(document.querySelector('#shortcutDialog .is-plain').textContent)`)));
 await desk(`document.getElementById('shortcutAdd').click()`);
 await desk(`(()=>{const row=document.querySelector('.shortcut-row');const name=row.querySelector('input[type=text]');name.value='Greeting';name.dispatchEvent(new Event('input'));const text=row.querySelector('textarea');text.value='Hello there';text.dispatchEvent(new Event('input'));row.querySelector('[data-key]').click();})()`);
 await until(()=>desk(`document.querySelector('.shortcut-row [data-key]').classList.contains('capturing')`),3000);
 page.focus();for(const type of ['keyDown','keyUp'])page.sendInputEvent({type,keyCode:'F8',modifiers:['alt']});
 check('a key is picked by pressing it',await until(()=>desk(`document.querySelector('.shortcut-row [data-key]').textContent==='Alt + F8'`),4000),await desk(`document.querySelector('.shortcut-row [data-key]').textContent`));
 await snap(BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('index.html')||/index\.html\?/.test(w.webContents.getURL())),'shortcuts');
 await desk(`document.getElementById('shortcutSave').click()`);
 const file=path.join(data,'shortcuts.json'),saved=await until(()=>fs.existsSync(file)&&JSON.parse(fs.readFileSync(file,'utf8')));
 check('the shortcut is saved in the profile',saved&&saved.shortcuts.length===1&&saved.shortcuts[0].key==='Alt+F8'&&saved.shortcuts[0].text==='Hello there'&&saved.shortcuts[0].enabled===true,saved);
 check('and the dialog says so',await until(()=>desk(`document.getElementById('shortcutNote').textContent==='Saved. The keys are ready.'`)));
 await desk(`document.querySelector('#shortcutDialog .dialog-close').click()`);
 await desk(`document.getElementById('settingsButton').click()`);await wait(200);
 check('the shelf and download keys can be chosen in Settings',await desk(`['shelf','downloads'].every(id=>!!document.querySelector('[data-key="'+id+'"]'))&&/Open the shelf/.test(document.getElementById('settingsList').textContent)`));
 check('Settings lead to the text shortcuts',await desk(`/Text shortcuts/.test(document.getElementById('settingsList').textContent)`));
}

async function main(){
 await app.whenReady();const before=await clipboard.read().catch(()=>[]);
 const win=await until(()=>BrowserWindow.getAllWindows()[0]),page=win.webContents;watch(win);win.setPosition(-4000,0);win.showInactive();
 const desk=code=>page.executeJavaScript(code);await until(()=>desk('!!window.deckState&&deckState().cards.length>0'));
 try{await shelfChecks(desk);await downloadChecks(desk);await shortcutChecks(desk,page);}
 catch(error){check('no unexpected error',false,String(error?.stack||error));}
 finally{try{if(before.length)await clipboard.write(await Promise.all(before.map(async item=>new ClipboardItem(Object.fromEntries(await Promise.all(item.types.map(async type=>[type,await item.getType(type)])))))));else clipboard.clear();}catch(error){process.stdout.write('note the clipboard could not be put back: '+error.message+'\n');}}
 check('no errors in any window',!errors.length,errors);
 const failed=results.filter(ok=>!ok).length;process.stdout.write(failed?`${failed} of ${results.length} failed\n`:`all ${results.length} passed\n`);
 app.exit(failed?1:0);
}
main().catch(error=>{process.stderr.write(String(error?.stack||error)+'\n');app.exit(1);});
