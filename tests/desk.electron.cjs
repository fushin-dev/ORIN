'use strict';
// Runs the real program in a hidden window with its own data folder: npm run test:desk
// Pictures of the desk are left in the folder named by ORIN_SHOTS, when it is set.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const data=fs.mkdtempSync(path.join(os.tmpdir(),'orin-desk-')),shots=process.env.ORIN_SHOTS,results=[],wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
process.argv.push('--check=1','--data='+data);app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion');
fs.writeFileSync(path.join(data,'settings.json'),'{"lang":"en"}');
require('../src/main.cjs');
const check=(name,ok,detail='')=>{results.push(!!ok);process.stdout.write((ok?'ok   ':'FAIL ')+name+(ok?'':' '+JSON.stringify(detail))+'\n');};
async function until(run,ms=15000){const end=Date.now()+ms;for(;;){const value=await run();if(value||Date.now()>end)return value;await wait(120);}}
async function main(){
 await app.whenReady();const win=await until(()=>BrowserWindow.getAllWindows()[0]),page=win.webContents,errors=[];page.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 win.setPosition(-4000,0);win.showInactive();win.setSize(1600,900);
 const js=code=>page.executeJavaScript(code),loaded=()=>until(()=>js('!!window.deckState&&deckState().cards.length>0').catch(()=>false));
 const shoot=async name=>{if(shots){fs.mkdirSync(shots,{recursive:true});fs.writeFileSync(path.join(shots,name+'.png'),(await page.capturePage()).toPNG());}};
 check('the desk shows the first cards',await loaded());await wait(1500);await shoot('desk');
 check('in English',await js("document.documentElement.lang==='en'&&document.getElementById('addButton').title==='Add a card'"));
 const before=await js('deckState().cards.length');
 await js("document.getElementById('addButton').click()");check('the card dialog opens',await js("!document.getElementById('cardOverlay').hidden&&document.activeElement.id==='cardName'"));
 await js("document.getElementById('cardDialog').requestSubmit()");check('an empty card is refused with a reason',await until(()=>js("document.getElementById('cardNote').textContent.length>0")));await shoot('card');
 await js("cardName.value='Trial';cardKind.value='link';cardKind.dispatchEvent(new Event('change'));cardTarget.value='https://example.com/';document.getElementById('cardDialog').requestSubmit()");
 check('the new card joins the row',await until(()=>js(`deckState().cards.length===${before+1}`)),await js('deckState().cards.length'));
 await js("[...document.querySelectorAll('.card')].find(el=>el.querySelector('.name').textContent==='Trial').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))");
 check('a right-click opens it for changing',await js("cardName.value==='Trial'&&!cardRemove.hidden"));await js('cardRemove.click();cardRemove.click()');check('and it can be removed',await until(()=>js(`deckState().cards.length===${before}`)));
 const handed=require('../scripts/add-card.cjs').main(['--name','From outside','--target','https://example.org/','--data',data]);
 check('a card handed in by scripts/add-card.cjs reaches the desk without a restart',handed.ok&&await until(()=>js(`deckState().cards.length===${before+1}`),25000),handed);
 check('and its inbox file is gone',!fs.existsSync(handed.inbox));
 await js("document.getElementById('settingsButton').click()");await wait(200);await shoot('settings');check('settings show the version and the updates',await js("document.getElementById('updateLine').textContent.includes('0.')"));
 await js("document.getElementById('set-muted').click()");check('silence reaches the desk',await until(()=>js("document.body.classList.contains('is-muted')")));
 const shown=await js('deckState().cards.length');await js("document.querySelector('[id^=show-]').click()");
 check('a card can be hidden from the settings',await until(()=>js(`deckState().cards.length===${shown-1}&&!!document.querySelector('[id^=show-]:not(:checked)')`)),await js('deckState().cards.length'));await shoot('settings-cards');
 await js("[...document.querySelectorAll('#settingsList .button')].find(b=>/Show all/.test(b.textContent)).click()");
 check('and shown again',await until(()=>js(`deckState().cards.length===${shown}`)));
 await js("const s=document.getElementById('set-language');s.value='tr';s.dispatchEvent(new Event('change'))").catch(()=>{});
 check('the language changes at once',await until(()=>js("document.documentElement.lang==='tr'&&document.getElementById('addButton').title==='Kart ekle'").catch(()=>false)));await loaded();await wait(800);await shoot('desk-tr');
 check('the choice is remembered',JSON.parse(fs.readFileSync(path.join(data,'settings.json'),'utf8')).lang==='tr');
 const id=await js('deckState().centre');page.focus();page.sendInputEvent({type:'keyDown',keyCode:'Tab'});page.sendInputEvent({type:'keyUp',keyCode:'Tab'});await wait(900);
 check('Tab leaves the desk where it is',await js("document.getElementById('stage').scrollLeft===0&&document.getElementById('world').scrollLeft===0"),id);
 check('no errors in the window',!errors.length,errors);
 check('the page cannot reach other files',await js("Promise.all(['orin://desk/%2e%2e%5cmain.cjs','orin://desk/%2e%2e%2fmain.cjs','orin://desk/%5c..%5cmain.cjs','orin://other/index.html','orin://desk/media/0123456789abcdef','orin://desk/media/%2e%2e%5cmain.cjs'].map(u=>fetch(u).then(r=>r.status>=400,()=>true))).then(all=>all.every(Boolean))"));
 const failed=results.filter(ok=>!ok).length;process.stdout.write(failed?`${failed} of ${results.length} failed\n`:`all ${results.length} passed\n`);
 app.exit(failed?1:0);
}
main().catch(error=>{process.stderr.write(String(error?.stack||error)+'\n');app.exit(1);});
