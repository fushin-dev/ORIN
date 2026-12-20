'use strict';
// Small JSON files that are never left half written. What cannot be understood is set aside; what cannot be opened right now is never written over.
const fs=require('node:fs'),path=require('node:path');
/** The content, or null when there is none. onBroken(error,aside): aside is the new place of a damaged file, or undefined when the file could not be opened at all. */
function readJson(file,onBroken=()=>{}){
 let text;try{text=fs.readFileSync(file,'utf8');}catch(error){if(error.code!=='ENOENT')onBroken(error);return null;}
 try{return JSON.parse(text.replace(/^\uFEFF/,''));}
 catch(error){const aside=file+'.broken-'+Date.now();try{fs.renameSync(file,aside);}catch{}onBroken(error,aside);return null;}
}
function writeJson(file,value){
 const temp=file+'.'+process.pid+'.tmp';fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(temp,JSON.stringify(value,null,1)+'\n','utf8');fs.renameSync(temp,file);
}
module.exports={readJson,writeJson};
