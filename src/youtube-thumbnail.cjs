'use strict';
// Saves the largest thumbnail YouTube has for a video. Only fixed YouTube addresses are asked, built from the checked video id.
const fs=require('node:fs'),path=require('node:path');
const {uniquePath,safeName}=require('./file-names.cjs');
const SIZES=['maxresdefault','sddefault','hqdefault'],TIMEOUT_MS=15000,MAX_BYTES=10*1024*1024;
/** An error whose key names the words shown to the person. */
const refuse=key=>Object.assign(new Error(key),{key});

async function ask(fetchImpl,url,signal){return fetchImpl(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(TIMEOUT_MS)]),credentials:'omit'});}
/** The title only makes the file name nicer, so a missing one is not an error. */
async function readTitle(fetchImpl,id,signal){
 try{
  const response=await ask(fetchImpl,'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id),signal);
  return response.ok?safeName((await response.json()).title):'';
 }catch{return'';}
}
/** word: what the picture is called in the file name, in the language of the person. */
async function fetchThumbnail({id,outputDir,signal,word='thumbnail',fetchImpl=fetch}){
 for(const size of SIZES){
  let response;try{response=await ask(fetchImpl,`https://i.ytimg.com/vi/${id}/${size}.jpg`,signal);}catch(error){if(signal.aborted)throw error;throw refuse('dl.err.network');}
  if(response.status===404)continue;
  if(!response.ok)throw refuse('dl.err.thumbRefused');
  let bytes;try{bytes=Buffer.from(await response.arrayBuffer());}catch(error){if(signal.aborted)throw error;throw refuse('dl.err.network');}
  if(bytes.length>MAX_BYTES||bytes[0]!==0xff||bytes[1]!==0xd8)throw refuse('dl.err.notPicture');
  const title=await readTitle(fetchImpl,id,signal);signal.throwIfAborted();
  const file=uniquePath(path.join(outputDir,`${title||'YouTube'} [${id}] ${safeName(word)||'thumbnail'}.jpg`));
  try{fs.writeFileSync(file,bytes,{flag:'wx'});}catch{throw refuse('dl.err.thumbWrite');}
  return file;
 }
 throw refuse('dl.err.noThumb');
}
module.exports={fetchThumbnail};
