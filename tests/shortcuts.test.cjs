'use strict';
// Text shortcuts: the stored list, taking and giving back keys, and the paste through the Windows helper.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const store=require('../src/shortcut-store.cjs'),{ShortcutService,NativeHelper}=require('../src/shortcuts.cjs'),TEXT=require('../src/renderer/text.js'),{compiler}=require('../scripts/build-helper.cjs');
const en=TEXT.speaker('en'),tempDir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'orin-shortcuts-'));
const row=(id='one',key='Alt+F5',more={})=>({id,label:'Greeting',enabled:true,key,text:'İstanbul, ığüşöç\nSecond line 🙂',...more});
const list=(rows,revision=0)=>({version:store.VERSION,revision,shortcuts:rows});

function fixture(rows=[],{available=true,taken=[]}={}){
 const callbacks=new Map(),foreign=new Set(),calls=[],notices=[];let stored=list(rows),writes=0;
 const keys={register(k,run){if(foreign.has(k)||callbacks.has(k))return false;callbacks.set(k,run);return true;},unregister:k=>callbacks.delete(k)};
 const storage={read:()=>structuredClone(stored),write:(_f,v)=>{stored=structuredClone(v);writes++;}};
 const helper={focus:'123',available:()=>available,watch(){},arm:async()=>'777',call:async request=>{calls.push(request);return{ok:true,data:{}};},dispose(){}};
 const service=new ShortcutService({file:'x',globalShortcut:keys,helper,storage,say:en,isTaken:key=>taken.includes(key),onNotice:n=>notices.push(n),now:()=>100000});service.init();
 return{service,callbacks,foreign,calls,notices,storage,helper,get stored(){return stored;},get writes(){return writes;}};
}

test('Unicode, several lines and emoji survive a real save and a new read',()=>{
 const file=path.join(tempDir(),'shortcuts.json'),saved=store.validate(list([row()]));store.write(file,saved);assert.deepEqual(store.read(file),saved);assert.equal(store.read(file).shortcuts[0].text,row().text);
 assert.deepEqual(store.read(path.join(tempDir(),'none.json')),store.empty());
});
test('wrong rows are refused with a code: keys, doubles, empty text, extra fields, broken Unicode',()=>{
 const code=rows=>{try{store.validate(list(rows));return'ok';}catch(error){return error.code;}};
 assert.equal(code([row('a','Shift+Alt+A')]),'ok');assert.equal(store.validate(list([row('a','Shift+Alt+A')])).shortcuts[0].key,'Alt+Shift+A');
 for(const key of ['A','Shift+A','Alt+F4','Super+L'])assert.equal(code([row('a',key)]),'KEY',key);
 assert.equal(code([row('a','Control+F5'),row('b','Control+F5')]),'TWICE');assert.equal(code([row('a','',{})]),'NO_KEY');assert.equal(code([row('a','F7',{text:''})]),'EMPTY');
 assert.equal(code([row('a','F7',{enabled:false,text:''})]),'ok');assert.equal(code([{...row(),shell:'x'}]),'SHAPE');assert.equal(code([row('a','F7',{text:'\ud800'})]),'VALUE');assert.equal(code([row('a b')]),'ID');
 const file=path.join(tempDir(),'shortcuts.json');fs.writeFileSync(file,'{oops');assert.throws(()=>store.read(file),{code:'READ'});assert.equal(fs.readFileSync(file,'utf8'),'{oops');
});
test('a key another program holds keeps the saved list, the old key and the file as they were',()=>{
 const f=fixture([row()]);f.foreign.add('Alt+F6');const result=f.service.save(list([row('one','Alt+F6')]));
 assert.equal(result.ok,false);assert.equal(result.rowId,'one');assert.equal(result.message,en('short.err.taken'));assert.equal(f.writes,0);assert.ok(f.callbacks.has('Alt+F5'));assert.equal(f.stored.shortcuts[0].key,'Alt+F5');
});
test('a key of the desk itself is not taken twice',()=>{const f=fixture([],{taken:['Alt+Shift+D']});const result=f.service.save(list([row('one','Alt+Shift+D')]));assert.equal(result.ok,false);assert.equal(f.callbacks.size,0);});
test('a failed write gives back the new key and keeps the old one',()=>{
 const f=fixture([row()]);f.storage.write=()=>{throw new Error('disk full');};const result=f.service.save(list([row('one','Alt+F6')]));
 assert.equal(result.code,'SAVE');assert.deepEqual([...f.callbacks.keys()],['Alt+F5']);assert.equal(f.service.config.revision,0);
});
test('a save lasts, and an older copy of the list cannot replace a newer one',()=>{
 const f=fixture([row()]);assert.equal(f.service.save(list([row('one','Alt+F7')])).ok,true);assert.equal(f.stored.revision,1);assert.deepEqual([...f.callbacks.keys()],['Alt+F7']);
 assert.equal(f.service.save(list([row()])).code,'STALE');assert.equal(f.writes,1);
});
test('while a key is picked only these keys rest, saving waits, and the saved keys come back',()=>{
 const f=fixture([row()]);f.callbacks.set('foreign',()=>{});f.service.setCapture(true);assert.ok(f.callbacks.has('foreign'));assert.ok(!f.callbacks.has('Alt+F5'));
 assert.equal(f.service.save(list([row()])).code,'CAPTURE');f.service.setCapture(false);assert.ok(f.callbacks.has('Alt+F5'));f.service.dispose();assert.ok(!f.callbacks.has('Alt+F5'));
});
test('switched-off rows take no key; an unreadable file is never written over; without the helper no key is taken',()=>{
 assert.equal(fixture([row('one','Alt+F5',{enabled:false})]).callbacks.size,0);
 const broken=fixture();broken.storage.read=()=>{throw new store.ShortcutError('READ');};broken.service.init();assert.ok(broken.service.state().loadError);assert.equal(broken.service.save(list([row()])).code,'READ');assert.equal(broken.writes,0);
 const off=fixture([row()],{available:false});assert.equal(off.callbacks.size,0);assert.equal(off.service.state().available,false);assert.equal(off.service.save(list([row()])).ok,true);assert.equal(off.callbacks.size,0);
});
test('a key pastes into the window that was in front, once at a time; the notice never shows the text',async()=>{
 const f=fixture([row()]);let finish;f.helper.call=request=>{f.calls.push(request);return new Promise(resolve=>{finish=resolve;});};
 const first=f.service.fire('one',Promise.resolve('777'));await new Promise(r=>setImmediate(r));
 assert.equal((await f.service.fire('one')).code,'BUSY');assert.equal(f.calls.length,1);assert.deepEqual(f.calls[0],{operation:'paste',text:row().text,expectedWindow:'777',accelerator:'Alt+F5'});
 finish({ok:true,data:{targetElevated:false}});await first;assert.deepEqual(f.notices,[{title:'Greeting',body:en('short.pasted')}]);
 f.helper.call=async()=>({ok:false,code:'FOCUS_CHANGED'});f.service.now=()=>200000;await f.service.fire('one');
 assert.equal(f.notices[1].body,en('short.err.focus'));assert.equal(f.notices[1].error,true);assert.ok(!JSON.stringify(f.notices).includes('İstanbul'));
 const fired=fixture([row()]);fired.callbacks.get('Alt+F5')();await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));assert.equal(fired.calls[0].expectedWindow,'777');
});
test('a helper that is missing or not the one that was built is never started',async()=>{
 const dir=tempDir(),helper=new NativeHelper({dir});assert.equal(helper.executable(),null);assert.deepEqual(await helper.call({operation:'paste'}),{ok:false,code:'NO_HELPER'});
 fs.writeFileSync(path.join(dir,'OrinHelper.exe'),'not this one');fs.writeFileSync(path.join(dir,'helper.json'),JSON.stringify({helper_file:'OrinHelper.exe',exe_sha256:'0'.repeat(64)}));assert.equal(helper.executable(),null);
 fs.writeFileSync(path.join(dir,'helper.json'),JSON.stringify({helper_file:'..\\other.exe',exe_sha256:'0'.repeat(64)}));assert.equal(helper.executable(),null);
});
test('the Windows helper builds from its source and refuses what it does not know',{skip:!compiler()&&'no C# compiler of .NET Framework 4'},async()=>{
 const dir=tempDir(),out=path.join(dir,'build'),argv=process.argv;process.argv=[...argv,'--out',out];
 try{delete require.cache[require.resolve('../scripts/build-helper.cjs')];require('../scripts/build-helper.cjs').build();}finally{process.argv=argv;}
 const helper=new NativeHelper({dir:out});assert.ok(helper.executable());
 assert.deepEqual(await helper.call({operation:'run',command:'x'}),{ok:false,code:'SHAPE',data:undefined});
 assert.equal((await helper.call({operation:'paste',text:'x',expectedWindow:'1',accelerator:'Alt+F5'})).code,'FOCUS_CHANGED');
});
