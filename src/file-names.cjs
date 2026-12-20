'use strict';
const fs=require('node:fs'),path=require('node:path');
/** A title as a Windows file name: no reserved characters, no trailing dots, at most 120 characters. */
function safeName(text){return String(text??'').replace(/[<>:"/\\|?*\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,120).replace(/[. ]+$/,'');}
/** The same path, or "name 2", "name 3"… when it is taken: saved files are never overwritten. */
function uniquePath(file){
 const {dir,name,ext}=path.parse(file);let target=file;
 for(let n=2;fs.existsSync(target);n++)target=path.join(dir,`${name} ${n}${ext}`);
 return target;
}
/** Gives a finished temporary file its final name on the same disk. A name taken in the meantime is skipped, never replaced. */
function claimName(temp,file){
 for(;;){
  const target=uniquePath(file);
  try{
   try{fs.linkSync(temp,target);}catch(error){if(error.code==='EEXIST')throw error;fs.copyFileSync(temp,target,fs.constants.COPYFILE_EXCL);}
   fs.rmSync(temp,{force:true});return target;
  }catch(error){if(error.code!=='EEXIST')throw error;}
 }
}
module.exports={safeName,uniquePath,claimName};
