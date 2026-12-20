'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {ShelfService,buildItems,cropRect,cropName,wanted}=require('../src/shelf.cjs'),{ShelfWindow,KEYS}=require('../src/shelf-window.cjs'),{Hotkeys}=require('../src/hotkeys.cjs');
const choose=require('../src/renderer/shelf-select.js'),TEXT=require('../src/renderer/text.js');

function tempTree(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'orin-shelf-')),screens=path.join(root,'Screenshots'),downloads=path.join(root,'Downloads');
 fs.mkdirSync(screens);fs.mkdirSync(downloads);return{root,screens,downloads};
}
function put(dir,name,ageMs,now,content='x'){const f=path.join(dir,name);fs.writeFileSync(f,content);const t=(now-ageMs)/1000;fs.utimesSync(f,t,t);return f;}
// In-memory folders: {dir:{name:{size,ageMs,createdAgeMs}}}, so the creation time can differ from the change time.
function fakeFs(raw,now){const tree=Object.fromEntries(Object.entries(raw).map(([k,v])=>[path.normalize(k),v]));return{
 readdirSync(dir){dir=path.normalize(dir);if(!tree[dir])throw Object.assign(Error('ENOENT'),{code:'ENOENT'});return Object.keys(tree[dir]).map(name=>({name,isFile:()=>true}));},
 statSync(file){const f=tree[path.dirname(file)][path.basename(file)];return{size:f.size??1,mtimeMs:now-f.ageMs,birthtimeMs:now-(f.createdAgeMs??f.ageMs)};}
};}
function fakeImage(width,height,log){return{isEmpty:()=>false,getSize:()=>({width,height}),toDataURL:()=>'data:image/png;base64,AA==',crop(rect){log.push(rect);return{toPNG:()=>Buffer.from('PNG'+JSON.stringify(rect))};}};}

test('the shelf merges screenshots and downloads newest first and skips partial or hidden files',()=>{
 const now=Date.now(),S='/s',D='/d';
 const tree={[S]:{'Screenshot 1.png':{ageMs:60000}},[D]:{'report.pdf':{ageMs:1000},'film.mp4.crdownload':{ageMs:10},'desktop.ini':{ageMs:10},'.hidden':{ageMs:10},'empty.txt':{ageMs:10,size:0},'old.zip':{ageMs:20*86400000}}};
 const items=buildItems([{dir:S,kind:'screenshot'},{dir:D,kind:'download'}],{now,fsImpl:fakeFs(tree,now)});
 assert.deepEqual(items.map(i=>[i.name,i.kind,i.image]),[['report.pdf','download',false],['Screenshot 1.png','screenshot',true]]);assert.match(items[0].id,/^[a-f0-9]{16}$/);
});
test('a file copied in with an old change time counts from when it arrived',()=>{
 const {screens}=tempTree(),now=Date.now();put(screens,'copy.png',30*86400000,now);
 const items=buildItems([{dir:screens,kind:'screenshot'}],{now});assert.equal(items.length,1);assert.ok(items[0].mtime>now-60000);
});
test('missing folders give no items, the limit caps the line and a folder named twice adds nothing',()=>{
 const now=Date.now(),S='/s',tree={[S]:{}};for(let i=0;i<5;i++)tree[S]['s'+i+'.png']={ageMs:i*1000};
 assert.deepEqual(buildItems([{dir:'/none',kind:'download'},{dir:S,kind:'screenshot'}],{now,limit:3,fsImpl:fakeFs(tree,now)}).map(i=>i.name),['s0.png','s1.png','s2.png']);
 const {screens}=tempTree();put(screens,'a.png',1,now);assert.equal(buildItems([{dir:screens,kind:'screenshot'},{dir:screens,kind:'download'}],{now}).length,1);
});
test('crop rectangles are clamped to the picture; empty, whole or malformed ones are refused',()=>{
 const size={width:100,height:50};
 assert.deepEqual(cropRect({x:10.4,y:5,width:200,height:20},size),{x:10,y:5,width:90,height:20});
 for(const bad of [{x:0,y:0,width:1,height:30},{x:0,y:0,width:100,height:50},{x:'1',y:0,width:10,height:10},null])assert.equal(cropRect(bad,size),null);
 assert.deepEqual(cropRect({x:-5,y:-5,width:20,height:20},size),{x:0,y:0,width:20,height:20});
});
test('a crop keeps the name, speaks the language and does not stack its marks',()=>{
 const at=new Date(2026,11,12,10,11,12);
 assert.equal(cropName('Screenshot 1.png','cropped',at),'Screenshot 1 (cropped 101112).png');
 assert.equal(cropName('Screenshot 1 (kırpıldı 090000).png','kırpıldı',at),'Screenshot 1 (kırpıldı 101112).png');
 assert.equal(wanted('a.part'),false);assert.equal(wanted('Thumbs.db'),false);assert.equal(wanted('a.png'),true);
});
test('a crop is a new PNG beside the old picture, which stays as it was',()=>{
 const {screens}=tempTree(),now=Date.now(),log=[],changes=[],original=put(screens,'shot.png',5000,now,'original');
 const svc=new ShelfService({sources:[{dir:screens,kind:'screenshot'}],cropDir:screens,watch:false,now:()=>now,say:TEXT.speaker('en'),onChange:s=>changes.push(s),nativeImage:{createFromPath:()=>fakeImage(400,300,log)}}).start();
 const result=svc.saveCrop(svc.state().items[0].id,{x:10,y:20,width:100,height:50});
 assert.equal(result.ok,true);assert.match(result.name,/^shot \(cropped \d{6}\)\.png$/);assert.equal(result.message,'The cropped picture is saved.');
 assert.deepEqual(log,[{x:10,y:20,width:100,height:50}]);assert.equal(fs.readFileSync(original,'utf8'),'original');assert.ok(fs.readFileSync(path.join(screens,result.name),'utf8').startsWith('PNG'));
 assert.equal(svc.state().items.length,2);assert.ok(svc.get(result.id));assert.equal(changes.length,1);
});
test('crops and pictures refuse unknown ids, other files and bad rectangles, in the chosen language',()=>{
 const {screens,downloads}=tempTree(),now=Date.now();put(screens,'shot.png',10,now);put(downloads,'a.pdf',5,now);
 const svc=new ShelfService({sources:[{dir:screens,kind:'screenshot'},{dir:downloads,kind:'download'}],cropDir:screens,watch:false,say:TEXT.speaker('tr'),nativeImage:{createFromPath:()=>fakeImage(50,50,[])}}).start();
 const all=svc.state().items,pdf=all.find(i=>i.name==='a.pdf'),png=all.find(i=>i.name==='shot.png');
 assert.equal(svc.saveCrop('0000000000000000',{x:0,y:0,width:10,height:10}).message,'Kırpılacak görsel bulunamadı.');
 assert.equal(svc.saveCrop(pdf.id,{x:0,y:0,width:10,height:10}).ok,false);assert.equal(svc.saveCrop(png.id,{x:0,y:0,width:50,height:50}).ok,false);
 assert.equal(svc.imageData(pdf.id).ok,false);assert.deepEqual(svc.imageData(png.id),{ok:true,dataUrl:'data:image/png;base64,AA==',width:50,height:50});assert.equal(svc.get(42),null);
});
test('the page never sees a file path',()=>{
 const {screens}=tempTree(),now=Date.now();put(screens,'shot.png',10,now);
 const svc=new ShelfService({sources:[{dir:screens,kind:'screenshot'}],cropDir:screens,watch:false,nativeImage:{}}).start();
 assert.ok(!JSON.stringify(svc.state()).includes(screens));
});
test('the usual shelf keys skip a key another program holds and leave Ctrl+Alt+Space alone',()=>{
 const bound=[],keys=new Hotkeys({globalShortcut:{register:key=>key!==KEYS[0]&&!!bound.push(key),unregister(){}},actions:{shelf:{usual:KEYS,run(){}}}});
 keys.start();assert.deepEqual(bound,[KEYS[1]]);assert.ok(!KEYS.includes('Control+Alt+Space'));keys.dispose();
});

const textShelf=()=>{let now=1000;const changes=[];const service=new ShelfService({sources:[],cropDir:'.',now:()=>now++,watch:false,onChange:state=>changes.push(state)});service.start();return{service,changes};};
test('copied texts hang newest first and copying one again only moves it forward',()=>{
 const {service,changes}=textShelf();service.addText('first');service.addText('second\nline');service.addText('first');
 assert.deepEqual(service.state().items.map(i=>[i.name,i.kind]),[['first','text'],['second','text']]);assert.equal(changes.length,3);
});
test('blank, oversized and other copies are ignored and old texts fall off the end',()=>{
 const {service}=textShelf();for(const value of ['','  \n',null,{},'x'.repeat(100001)])assert.equal(service.addText(value),false);
 for(let i=0;i<40;i++)service.addText('text '+i);assert.equal(service.state().items.length,30);assert.equal(service.state().items[0].name,'text 39');
});
test('a long text is shortened on its card but copied whole; texts can be removed one by one or all together',()=>{
 const {service}=textShelf(),long='a'.repeat(5000);service.addText(long);const [card]=service.state().items;assert.equal(card.text.length,600);assert.equal(service.get(card.id).text,long);
 service.addText('b1');assert.equal(service.removeText(service.state().items[0].id).ok,true);assert.equal(service.removeText('0000000000000000').ok,false);assert.equal(service.state().items.length,1);service.clearTexts();assert.equal(service.state().items.length,0);
});
test('copying a text card writes the whole text; file actions refuse it',async()=>{
 const {service}=textShelf();service.addText('hello');let written=null;const id=service.state().items[0].id;
 const window=new ShelfWindow({electron:{clipboard:{writeText:value=>{written=value;}}},service,root:'.'});
 assert.equal((await window.copy(id)).ok,true);assert.equal(written,'hello');assert.equal((await window.open(id)).ok,false);assert.equal(window.reveal(id).ok,false);assert.equal(await window.thumbnail(id),null);
});
test('Shift picks a range, Ctrl toggles single cards and Ctrl+Shift adds a range',()=>{
 const {pick,all,keep,EMPTY}=choose,ids=['a','b','c','d','e'];
 const one=pick(ids,EMPTY,1);assert.deepEqual(one,{picked:['b'],anchor:'b'});
 const right=pick(ids,one,3,{shift:true});assert.deepEqual(right.picked,['b','c','d']);assert.deepEqual(pick(ids,right,0,{shift:true}).picked,['a','b']);
 const toggled=pick(ids,right,2,{ctrl:true});assert.deepEqual(toggled,{picked:['b','d'],anchor:'c'});assert.deepEqual(pick(ids,toggled,4,{ctrl:true,shift:true}).picked,['b','c','d','e']);
 assert.deepEqual(pick(ids,EMPTY,2,{shift:true}).picked,['c']);assert.deepEqual(all(ids,one),{picked:ids,anchor:'b'});assert.deepEqual(keep(['new','b','d'],right),{picked:['b','d'],anchor:'b'});
});
test('a drag carries every picked file and leaves texts and unknown ids out',()=>{
 const {screens}=tempTree(),now=Date.now(),sent=[],icon={isEmpty:()=>false},files=[put(screens,'a.png',20,now),put(screens,'b.png',10,now)];
 const service=new ShelfService({sources:[{dir:screens,kind:'screenshot'}],cropDir:screens,watch:false,nativeImage:{}}).start();service.addText('not');
 const window=new ShelfWindow({electron:{nativeImage:{createFromPath:()=>icon}},service,root:'.',icon:'x.png'}),event={sender:{startDrag:item=>sent.push(item)}};
 window.drag(event,[...service.state().items.map(i=>i.id),null]);window.drag(event,[null]);
 assert.equal(sent.length,1);assert.deepEqual([...sent[0].files].sort(),files.sort());assert.equal(sent[0].file,sent[0].files[0]);
});
test('only the shelf page itself may ask the shelf for anything',()=>{
 const handlers=new Map(),frame={url:'orin://desk/shelf.html?lang=en'},webContents={mainFrame:frame},win={webContents,isDestroyed:()=>false};
 const window=new ShelfWindow({electron:{},service:{state:()=>({items:[]})},root:'.'});window.win=win;window.registerIpc({handle:(name,run)=>handlers.set(name,run),on(){}});
 const get=handlers.get('orin:shelf-state');assert.deepEqual(get({sender:webContents,senderFrame:frame}),{items:[]});
 for(const event of [{sender:{},senderFrame:frame},{sender:webContents,senderFrame:{url:frame.url}},{sender:webContents,senderFrame:Object.assign(Object.create(null),{url:'orin://desk/index.html'})}])assert.throws(()=>get(event));
 const other={url:'orin://desk/index.html'},desk={mainFrame:other};window.win={webContents:desk,isDestroyed:()=>false};assert.throws(()=>get({sender:desk,senderFrame:other}));
 window.win=win;assert.throws(()=>get({sender:webContents,senderFrame:frame},'extra'));
});
