'use strict';
// Cards handed in from outside, for example by scripts/add-card.cjs or an AI agent using it: one small JSON file each in <profile>\card-inbox.
// ORIN takes them in through Cards.save, so they meet the same rules as a card made with +. A taken card's file is deleted;
// a refused one is renamed to .refused and its reason logged, so it is never tried again and never lost.
const fs=require('node:fs'),path=require('node:path');
const MAX_FILES=50,MAX_BYTES=8*1024,SETTLE_MS=1500,DIR='card-inbox';// a file younger than SETTLE_MS may still be being written by hand
const inboxOf=profile=>path.join(profile,DIR);
/** Takes every waiting card into cards. Returns {taken:[ids],refused:[{file,why}]}. */
function takeInbox(dir,cards,onLog=()=>{},{settleMs=SETTLE_MS,now=Date.now}={}){
 const taken=[],refused=[];let files;
 try{files=fs.readdirSync(dir).filter(name=>/^[a-z0-9-]{1,80}\.json$/i.test(name)).sort().slice(0,MAX_FILES);}catch(error){if(error.code!=='ENOENT')onLog('The card inbox could not be read: '+error.message);return{taken,refused};}
 for(const name of files){
  const file=path.join(dir,name),refuse=why=>{refused.push({file:name,why});onLog('A card from the inbox was refused ('+name+'): '+why);try{fs.renameSync(file,file.replace(/\.json$/i,'.refused'));}catch{}};
  let card;
  try{const stat=fs.statSync(file);if(now()-stat.mtimeMs<settleMs)continue;if(stat.size>MAX_BYTES){refuse('too large');continue;}card=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}catch{refuse('not readable JSON');continue;}
  const result=cards.save(card);
  if(!result.ok){refuse(result.why);continue;}
  try{fs.unlinkSync(file);}catch{}taken.push(result.id);
 }
 return{taken,refused};
}
module.exports={takeInbox,inboxOf,MAX_FILES,MAX_BYTES,SETTLE_MS};
