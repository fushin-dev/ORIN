'use strict';
// Text shortcuts in one file of the profile: a name, a key and the text it pastes. Stored as plain text on this computer.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {canonical}=require('./hotkeys.cjs');
const VERSION=1,LIMIT=2*1024*1024,MAX_ROWS=200,MAX_TEXT=100000;
class ShortcutError extends Error{constructor(code,rowId){super(code);this.code=code;this.rowId=rowId;}}
const fail=(code,id)=>{throw new ShortcutError(code,id);};
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const string=(v,max,id)=>typeof v==='string'&&v.length<=max&&!v.includes('\0')?v:fail('VALUE',id);

/** Checks everything that comes from the page or the disk; throws ShortcutError with a code. */
function validate(input){
 if(!plain(input)||Object.keys(input).some(k=>!['version','revision','shortcuts'].includes(k)))fail('SHAPE');
 if(input.version!==VERSION||!Number.isSafeInteger(input.revision)||input.revision<0||!Array.isArray(input.shortcuts)||input.shortcuts.length>MAX_ROWS)fail('SHAPE');
 const ids=new Set(),keys=new Set();
 const shortcuts=input.shortcuts.map(row=>{
  if(!plain(row)||Object.keys(row).some(k=>!['id','label','enabled','key','text'].includes(k)))fail('SHAPE',row?.id);
  const id=string(row.id,80);if(!/^[a-zA-Z0-9-]+$/.test(id)||ids.has(id))fail('ID',id);ids.add(id);
  const label=string(row.label,80,id),text=string(row.text,MAX_TEXT,id);
  if(typeof row.enabled!=='boolean')fail('VALUE',id);
  if(text.toWellFormed()!==text)fail('VALUE',id);
  const key=canonical(row.key);if(key===null)fail('KEY',id);
  if(row.enabled&&(!key||!text))fail(key?'EMPTY':'NO_KEY',id);
  if(row.enabled&&keys.has(key))fail('TWICE',id);if(row.enabled)keys.add(key);
  return{id,label,enabled:row.enabled,key,text};
 });
 const result={version:VERSION,revision:input.revision,shortcuts};
 if(Buffer.byteLength(JSON.stringify(result),'utf8')>LIMIT)fail('LIMIT');
 return result;
}
const empty=()=>({version:VERSION,revision:0,shortcuts:[]});
/** A missing file is an empty list; a damaged one is never written over (READ). */
function read(file){
 let text;try{text=fs.readFileSync(file,'utf8');}catch(error){if(error.code==='ENOENT')return empty();fail('READ');}
 if(Buffer.byteLength(text)>LIMIT)fail('READ');
 try{return validate(JSON.parse(text.replace(/^\uFEFF/,'')));}catch{fail('READ');}
}
/** Written to a new file first and then put in place, readable only by this Windows user where the system allows it. */
function write(file,config){
 const temp=file+'.'+crypto.randomUUID()+'.tmp';fs.mkdirSync(path.dirname(file),{recursive:true});let fd;
 try{fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(config,null,1)+'\n','utf8');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,file);}
 finally{if(fd!==undefined)fs.closeSync(fd);fs.rmSync(temp,{force:true});}
}
module.exports={VERSION,ShortcutError,validate,read,write,empty};
