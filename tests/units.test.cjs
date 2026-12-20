'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{EventEmitter}=require('node:events');
const {Cards,openCard,problem,starters,answers}=require('../src/cards.cjs'),{Hotkeys,canonical}=require('../src/hotkeys.cjs'),{Settings}=require('../src/settings.cjs'),{Updates,usable}=require('../src/updates.cjs'),TEXT=require('../src/renderer/text.js'),ICONS=require('../src/renderer/icons.js');
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'orin-test-'));
const link=(more={})=>({name:'Garden',subtitle:'',icon:'leaf',color:'#b8dc6a',kind:'link',target:'https://example.com/',...more});

test('every language has the same texts with the same gaps',()=>{
 const gaps=text=>(text.match(/\{\w+\}/g)||[]).sort().join();
 for(const lang of Object.keys(TEXT.LANGS)){assert.deepEqual(Object.keys(TEXT.words[lang]).sort(),Object.keys(TEXT.words.en).sort());for(const key of Object.keys(TEXT.words.en))assert.equal(gaps(TEXT.words[lang][key]),gaps(TEXT.words.en[key]),lang+' '+key);}
});
test('every text the window asks for exists',()=>{
 const dir=path.join(__dirname,'..','src','renderer'),files=[...fs.readdirSync(dir),...fs.readdirSync(path.join(dir,'orin')).map(name=>'orin/'+name)].filter(name=>/\.(js|html)$/.test(name)&&name!=='text.js');
 for(const name of files)for(const [,key]of fs.readFileSync(path.join(dir,name),'utf8').matchAll(/(?:\b[tT]\(|data-t(?:-label)?=)['"]([a-zA-Z.]+)['"](?![+])/g))assert.ok(Object.hasOwn(TEXT.words.en,key),name+': '+key);
});
test('every text the shelf, the downloads and the shortcuts name exists',()=>{
 const src=path.join(__dirname,'..','src'),files=[...fs.readdirSync(src).map(name=>path.join(src,name)),...fs.readdirSync(path.join(src,'renderer')).map(name=>path.join(src,'renderer',name))].filter(file=>/\.(cjs|js|html)$/.test(file)&&!file.endsWith('text.js'));
 let seen=0;for(const file of files)for(const [,key]of fs.readFileSync(file,'utf8').matchAll(/['"]((?:shelf|dl|vid|short|key|set|bar|tray)\.[a-zA-Z.]+)['"]/g)){if(/\.(c?js|css|html)$/.test(key))continue;seen++;assert.ok(Object.hasOwn(TEXT.words.en,key),path.basename(file)+': '+key);}
 assert.ok(seen>150,String(seen));
 const {EXPLAIN}=require('../src/shortcuts.cjs');for(const key of Object.values(EXPLAIN))assert.ok(Object.hasOwn(TEXT.words.en,key),key);
});
test('an unknown language falls back to English',()=>{assert.equal(TEXT.speaker('xx')('say.silence'),'Silence.');});

test('a card is saved, changed, read again and removed',()=>{
 const file=path.join(folder(),'cards.json'),cards=new Cards({file}),made=cards.save(link());assert.equal(made.ok,true);
 assert.equal(cards.save(link({id:made.id,name:'Forest'})).ok,true);const again=new Cards({file});assert.deepEqual(again.list().map(card=>card.name),['Forest']);
 assert.equal(again.remove(made.id).ok,true);assert.equal(new Cards({file}).list().length,0);
});
test('a hidden card stays saved, keeps its hiding when edited and comes back',()=>{
 const file=path.join(folder(),'cards.json'),cards=new Cards({file}),made=cards.save(link());
 assert.equal(cards.setHidden(made.id,true).ok,true);assert.equal(new Cards({file}).find(made.id).hidden,true);
 assert.equal(cards.save(link({id:made.id,name:'Forest'})).ok,true);assert.equal(cards.find(made.id).hidden,true);
 assert.equal(cards.setHidden(made.id,false).ok,true);assert.equal('hidden' in new Cards({file}).find(made.id),false);
 assert.equal(cards.setHidden('nobody',true).ok,false);assert.equal(cards.setHidden(made.id,'yes').ok,false);
 assert.equal(problem({...link(),id:'a',hidden:'yes'}),'error.card');assert.equal(problem({...link(),id:'a',hidden:true}),null);
});
test('removing every card does not bring the first ones back',()=>{
 const file=path.join(folder(),'cards.json'),first=()=>[{...link(),id:'a'}],cards=new Cards({file,starters:first});cards.remove('a');assert.equal(new Cards({file,starters:first}).list().length,0);
});
test('a card cannot start anything but files and web addresses',()=>{
 for(const target of ['javascript:alert(1)','file:///C:/Windows/notepad.exe','ms-settings:','https://user:secret@example.com/'])assert.equal(problem({...link({target}),id:'a'}),'error.link');
 for(const target of ['notepad.exe','..\\x.exe','\\\\?\\C:\\x','\\\\server\\share\\x.exe','//server/share/x.exe'])assert.equal(problem({...link({kind:'file',target}),id:'a'}),'error.target');
 assert.equal(problem({...link(),id:'a',command:'x'}),'error.card');assert.equal(problem({...link({name:' '}),id:'a'}),'error.name');
});
test('a file that is not there is refused, and a card without its file is shown as broken',async()=>{
 const dir=folder(),target=path.join(dir,'x.txt'),cards=new Cards({file:path.join(dir,'cards.json')}),card=link({kind:'file',target});assert.deepEqual(cards.save(card),{ok:false,why:'error.target'});
 fs.writeFileSync(target,'x');assert.equal(cards.save(card).ok,true);assert.equal((await cards.state())[0].state,'ready');fs.rmSync(target);assert.equal((await cards.state())[0].state,'broken');
});
test('a cards file that cannot be read is kept aside',()=>{const dir=folder(),file=path.join(dir,'cards.json');fs.writeFileSync(file,'{oops');const notes=[];assert.equal(new Cards({file,onLog:text=>notes.push(text)}).list().length,0);assert.equal(fs.readdirSync(dir).some(name=>name.includes('.broken-')),true);assert.equal(notes.length,1);});
test('a file that cannot be opened right now is never written over',()=>{
 const dir=folder(),file=path.join(dir,'cards.json');fs.mkdirSync(file);// a folder in its place: it exists, but cannot be read
 const cards=new Cards({file,starters:()=>[{...link(),id:'a'}]});assert.equal(cards.list().length,1);assert.deepEqual(cards.save(link()),{ok:false,why:'error.card'});assert.equal(fs.statSync(file).isDirectory(),true);
 const other=path.join(dir,'settings.json');fs.mkdirSync(other);const settings=new Settings({file:other});settings.set('muted',true);assert.equal(settings.get('muted'),true);assert.equal(fs.statSync(other).isDirectory(),true);
});
test('updates come only from a filled in and safe address',()=>{
 const github=(owner,repo)=>`provider: github\nowner: ${owner}\nrepo: ${repo}\n`,generic=url=>`provider: generic\nurl: ${url}\n`;
 assert.equal(usable(github('OWNER','REPO')),false);assert.equal(usable(github('OWNER-x','desk')),true);assert.equal(usable(generic('http://example.com/')),false);assert.equal(usable(generic('https://example.com/')),true);assert.equal(usable(generic("'http://127.0.0.1:8000/'")),true);assert.equal(usable(''),false);
});
test('a local address is running only while something answers',async()=>{
 const server=http.createServer().listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));const url='http://127.0.0.1:'+server.address().port+'/';assert.equal(await answers(url),true);
 await new Promise(resolve=>server.close(resolve));assert.equal(await answers(url),false);assert.equal(await answers('https://example.com/'),null);
});
test('opening reports what Windows says',async()=>{
 const opened=[],shell={openExternal:async url=>{opened.push(url);},openPath:async()=>'no program'};assert.deepEqual(await openCard({...link(),id:'a'},shell),{ok:true});assert.deepEqual(opened,['https://example.com/']);
 assert.deepEqual(await openCard({...link({kind:'file',target:process.execPath}),id:'a'},shell),{ok:false,why:'error.open'});
});
test('the first cards are valid in every language',()=>{const dir=folder();for(const lang of Object.keys(TEXT.LANGS)){const rows=starters({folder:()=>dir,t:TEXT.speaker(lang)});assert.ok(rows.length>=4);for(const card of rows)assert.equal(problem(card),null);}});
test('the demo cards are valid and use known symbols',()=>{const demo=require('../demo/cards.json');for(const rows of Object.values(demo))for(const card of rows){assert.equal(problem(card),null);assert.ok(ICONS.names.includes(card.icon));}assert.deepEqual(demo.en.map(card=>card.id),demo.tr.map(card=>card.id));});

test('settings survive, and wrong values fall back',()=>{
 const file=path.join(folder(),'settings.json'),settings=new Settings({file});settings.set('muted',true);assert.equal(new Settings({file}).get('muted'),true);assert.throws(()=>settings.set('muted','yes'));assert.throws(()=>settings.set('other',true));
 fs.writeFileSync(file,'{"muted":"yes","lang":"tr"}');const read=new Settings({file});assert.equal(read.get('muted'),false);assert.equal(read.get('lang'),'tr');
});

test('keys: order, limits and reserved ones',()=>{
 assert.equal(canonical('Super+Alt+S'),'Alt+Super+S');assert.equal(canonical(''),'');assert.equal(canonical('F9'),'F9');for(const bad of ['S','Shift+S','Super+L','Alt+F4','Alt+Alt+S','Alt+S+D',5])assert.equal(canonical(bad),null);
});
function desk({taken=[],chosen={}}={}){
 const bound=new Map(),saved=[],keys=new Hotkeys({globalShortcut:{register:(key,run)=>{if(taken.includes(key)||bound.has(key))return false;bound.set(key,run);return true;},unregister:key=>bound.delete(key)},actions:{mute:{usual:['Alt+Super+O','Control+Alt+O'],run:()=>{}}},chosen,save:value=>saved.push(value)});return{keys,bound,saved};
}
test('keys: the next usual key is used when the first is taken',()=>{const {keys,bound}=desk({taken:['Alt+Super+O']});keys.start();assert.deepEqual([...bound.keys()],['Control+Alt+O']);});
test('keys: the old key stays when the new one is taken',()=>{const {keys,bound,saved}=desk({taken:['Alt+F9']});keys.start();assert.deepEqual(keys.set('mute','Alt+F9').message,'key.taken');assert.deepEqual([...bound.keys()],['Alt+Super+O']);assert.equal(saved.length,0);});
test('keys: a key can be switched off and rests while picking',()=>{const {keys,bound}=desk();keys.start();keys.capture(true);assert.equal(bound.size,0);keys.capture(false);assert.equal(bound.size,1);keys.set('mute','');assert.equal(bound.size,0);keys.start();assert.equal(bound.size,0);});

class Updater extends EventEmitter{
 constructor(version,fail){super();Object.assign(this,{version,fail,downloads:0,installed:0});}
 async checkForUpdates(){if(this.fail)throw new Error('no network');this.emit(this.version?'update-available':'update-not-available',{version:this.version});}
 async downloadUpdate(){this.downloads++;this.emit('download-progress',{percent:40.4});this.emit('update-downloaded',{version:this.version});}
 quitAndInstall(){this.installed++;}
}
test('a new version is found, downloaded and installed only when ready',async()=>{
 const updater=new Updater('0.2.0'),seen=[],updates=new Updates({updater,automatic:()=>true,onChange:state=>seen.push(state.phase)});assert.equal(updates.install(),false);await updates.check();
 assert.deepEqual(seen,['checking','available','found','progress','ready']);assert.equal(updates.state().version,'0.2.0');await updates.check();assert.equal(updater.downloads,1);assert.equal(updates.install(),true);assert.equal(updater.installed,1);
});
test('no new version, no network and no installed app are told apart',async()=>{
 const phase=async updater=>{const updates=new Updates({updater,automatic:()=>true});await updates.check();return updates.state().phase;};assert.equal(await phase(new Updater(null)),'none');assert.equal(await phase(new Updater('1',true)),'error');assert.equal(await phase(null),'off');
});
