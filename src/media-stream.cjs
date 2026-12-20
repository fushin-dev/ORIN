'use strict';
// Serves one local video to the editor page with byte ranges; without them the player cannot jump in the timeline.
const fs=require('node:fs'),path=require('node:path'),{Readable}=require('node:stream');
const TYPES={'.mp4':'video/mp4','.m4v':'video/mp4','.mov':'video/mp4','.webm':'video/webm','.mkv':'video/x-matroska'};
/** null: no usable range, send everything; false: the range lies outside the file. */
function parseRange(header,size){
 const m=/^bytes=(\d*)-(\d*)$/.exec(header||'');if(!m||(!m[1]&&!m[2]))return null;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 return start<=end&&start<size?{start,end}:false;
}
function mediaResponse(file,request){
 let size;try{size=fs.statSync(file).size;}catch{size=0;}
 if(!size)return new Response('',{status:404});
 const range=parseRange(request.headers.get('range'),size),type=TYPES[path.extname(file).toLowerCase()]||'application/octet-stream';
 if(range===false)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+size}});
 const {start,end}=range||{start:0,end:size-1};
 const stream=fs.createReadStream(file,{start,end});stream.on('error',()=>{});
 return new Response(Readable.toWeb(stream),{status:range?206:200,headers:{'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store','Content-Length':String(end-start+1),...(range?{'Content-Range':`bytes ${start}-${end}/${size}`}:{})}});
}
module.exports={mediaResponse,parseRange};
