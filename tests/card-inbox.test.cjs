'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {Cards}=require('../src/cards.cjs'),{takeInbox,inboxOf}=require('../src/card-inbox.cjs'),add=require('../scripts/add-card.cjs');
const NOW={settleMs:0};
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'orin-inbox-'));
const SCRIPT=path.join(__dirname,'..','scripts','add-card.cjs');
const run=args=>{try{return JSON.parse(execFileSync(process.execPath,[SCRIPT,...args],{encoding:'utf8'}));}catch(error){return JSON.parse(error.stdout);}};

test('the script leaves a checked card in the inbox and ORIN takes it in, keeping the cards it had',()=>{
 const profile=temp(),folder=temp();
 const cards=new Cards({file:path.join(profile,'cards.json'),starters:()=>[{id:'starter-notes',name:'Notes',subtitle:'',icon:'leaf',color:'#8fd6c2',kind:'file',target:folder}]});
 const out=run(['--name','Çalışma klasörü','--target',folder,'--subtitle','Projeler','--data',profile]);
 assert.equal(out.ok,true);assert.match(out.id,/^calisma-klasoru-[0-9a-f]{6}$/);assert.equal(out.card.icon,'folder');
 assert.ok(fs.existsSync(path.join(inboxOf(profile),out.id+'.json')));
 const result=takeInbox(inboxOf(profile),cards,undefined,NOW);
 assert.deepEqual(result,{taken:[out.id],refused:[]});
 assert.deepEqual(cards.list().map(card=>card.id),['starter-notes',out.id]);
 assert.equal(fs.readdirSync(inboxOf(profile)).length,0);
 assert.equal(run(['--list','--data',profile]).cards.length,2);
});

test('a web address becomes a link card with a globe',()=>{
 const card=add.build({name:'Docs',target:'https://example.com/docs'});
 assert.equal(card.kind,'link');assert.equal(card.icon,'globe');
});

test('the script refuses a bad card and writes nothing',()=>{
 const profile=temp();
 for(const args of [['--name','x'.repeat(25),'--target','C:\\'],['--name','Bad','--target','ftp://example.com'],['--name','Gone','--target','C:\\no\\such\\place\\here'],['--name','Odd','--target','C:\\','--icon','dragon'],['--name','Odd','--target','C:\\','--color','red'],['--target','C:\\']]){
  const out=run([...args,'--data',profile]);assert.equal(out.ok,false,args.join(' '));assert.ok(out.error);
 }
 assert.equal(fs.existsSync(inboxOf(profile)),false);
});

test('ORIN refuses a broken or unsafe inbox file, renames it and keeps going',()=>{
 const profile=temp(),inbox=inboxOf(profile),folder=temp();fs.mkdirSync(inbox,{recursive:true});
 const cards=new Cards({file:path.join(profile,'cards.json'),starters:()=>[]});
 fs.writeFileSync(path.join(inbox,'a-broken.json'),'{not json');
 fs.writeFileSync(path.join(inbox,'b-network.json'),JSON.stringify({id:'net',name:'Net',subtitle:'',icon:'folder',color:'#8fd6c2',kind:'file',target:'\\\\server\\share'}));
 fs.writeFileSync(path.join(inbox,'c-extra.json'),JSON.stringify({id:'extra',name:'X',subtitle:'',icon:'folder',color:'#8fd6c2',kind:'file',target:folder,run:'calc.exe'}));
 fs.writeFileSync(path.join(inbox,'d-big.json'),JSON.stringify({id:'big',name:'Big',subtitle:'x'.repeat(9000)}));
 fs.writeFileSync(path.join(inbox,'e-good.json'),JSON.stringify({id:'good',name:'Good',subtitle:'',icon:'folder',color:'#8fd6c2',kind:'file',target:folder}));
 const result=takeInbox(inbox,cards,undefined,NOW);
 assert.deepEqual(result.taken,['good']);assert.equal(result.refused.length,4);
 assert.deepEqual(fs.readdirSync(inbox).sort(),['a-broken.refused','b-network.refused','c-extra.refused','d-big.refused']);
 assert.equal(takeInbox(inbox,cards,undefined,NOW).taken.length,0);
});

test('an inbox card with a known id changes that card and keeps it hidden if it was',()=>{
 const profile=temp(),folder=temp(),cards=new Cards({file:path.join(profile,'cards.json'),starters:()=>[]});
 cards.save({id:'work',name:'Work',subtitle:'',icon:'folder',color:'#8fd6c2',kind:'file',target:folder});cards.setHidden('work',true);
 assert.equal(run(['--id','work','--name','Work 2','--target',folder,'--data',profile]).ok,true);
 takeInbox(inboxOf(profile),cards,undefined,NOW);
 assert.equal(cards.find('work').name,'Work 2');assert.equal(cards.find('work').hidden,true);
});

test('no inbox folder is fine',()=>{
 assert.deepEqual(takeInbox(path.join(temp(),'card-inbox'),new Cards({file:path.join(temp(),'c.json'),starters:()=>[]})),{taken:[],refused:[]});
});

test('a file that is still being written is left for the next look',()=>{
 const profile=temp(),inbox=inboxOf(profile),folder=temp();fs.mkdirSync(inbox,{recursive:true});
 const cards=new Cards({file:path.join(profile,'cards.json'),starters:()=>[]});
 fs.writeFileSync(path.join(inbox,'half.json'),'{"id":"half","na');
 assert.deepEqual(takeInbox(inbox,cards),{taken:[],refused:[]});
 assert.ok(fs.existsSync(path.join(inbox,'half.json')));
});
