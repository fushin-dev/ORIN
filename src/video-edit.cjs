'use strict';
// Local video editing with ffmpeg for downloaded files: cut list, splitting, rotation and still frames.
// The source is only read; every result is a new file next to it.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn,execFile}=require('node:child_process');
const {uniquePath,claimName,safeName}=require('./file-names.cjs'),{joined,isChanged,MIN}=require('./renderer/edit-model.js'),{killTree}=require('./media-download.cjs');
const VIDEO=/\.(mp4|m4v|mov|webm|mkv)$/i,MAX_PARTS=100,MAX_LISTED=12,MAX_FRAME_BYTES=80*1024*1024,WORK_DIR='.edit-work';
const PNG=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
const TURN={0:'',90:'transpose=1,',180:'hflip,vflip,',270:'transpose=2,'};
const fileId=file=>crypto.createHash('sha1').update(file.toLowerCase()).digest('hex').slice(0,16),echo=key=>key;
const refuse=key=>Object.assign(new Error(key),{key});

/** Checks a plan from the page against the real duration; throws with a text key. */
function cleanPlan(plan,duration){
 const bad=()=>{throw refuse('vid.err.plan');};
 if(!plan||typeof plan!=='object'||!Object.hasOwn(TURN,plan.rotation)||!Array.isArray(plan.parts)||!plan.parts.length||plan.parts.length>MAX_PARTS)bad();
 let last=0;
 const parts=plan.parts.map(part=>{
  const start=part?.start,end=Math.min(part?.end,duration);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<last-0.001||end-start<MIN/2)bad();
  last=end;return{start,end};
 });
 return{duration,rotation:Number(plan.rotation),parts};
}
/** One ffmpeg run: each part is opened at its own place, turned and joined, so a long video is not read from the beginning. */
function exportArgs({source,parts,rotation,hasAudio,target}){
 const inputs=parts.flatMap(p=>['-ss',p.start.toFixed(3),'-t',(p.end-p.start).toFixed(3),'-i',source]);
 const video=parts.map((_,i)=>`[${i}:v:0]${TURN[rotation]}scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`);
 const audio=hasAudio?parts.map((_,i)=>`[${i}:a:0]aresample=async=1:first_pts=0,asetpts=PTS-STARTPTS[a${i}]`):[];
 const join=parts.map((_,i)=>`[v${i}]`+(hasAudio?`[a${i}]`:'')).join('')+`concat=n=${parts.length}:v=1:a=${hasAudio?1:0}[v]`+(hasAudio?'[a]':'');
 return['-hide_banner','-loglevel','error','-nostdin','-progress','pipe:1',...inputs,'-filter_complex',[...video,...audio,join].join(';'),
  '-map','[v]',...(hasAudio?['-map','[a]','-c:a','aac','-b:a','192k']:[]),'-c:v','libx264','-preset','veryfast','-crf','18','-movflags','+faststart','-y',target];
}
function readProbe(json){
 const data=JSON.parse(json),video=data.streams?.find(s=>s.codec_type==='video'),duration=Number(data.format?.duration);
 if(!video||!(duration>0))throw new Error('no video');
 return{duration,hasAudio:data.streams.some(s=>s.codec_type==='audio')};
}
const stamp=t=>{const s=Math.floor(t),two=n=>String(n).padStart(2,'0');return`${two(Math.floor(s/60))}.${two(s%60)}.${two(Math.floor((t-s)*100))}`;};

class VideoEditService{
 constructor({tools,dir,onChange=()=>{},say=echo,spawnImpl=spawn,execImpl=execFile,kill=killTree}){
  Object.assign(this,{tools,dir,onChange,say,spawnImpl,execImpl,kill});this.opened=null;this.job=null;this.child=null;this.lastFile=null;
  // Half-finished files of a save that was cut off when the app closed.
  try{fs.rmSync(path.join(dir,WORK_DIR),{recursive:true,force:true});}catch{}
 }
 state(){const tools=this.tools();return{available:!!tools.ffmpeg&&!!tools.ffprobe,job:this.job?{...this.job}:null};}
 /** Videos in the download folder, newest first. Pages get ids, never paths. */
 list(){
  let names;try{names=fs.readdirSync(this.dir);}catch{return[];}
  return names.filter(name=>VIDEO.test(name)).flatMap(name=>{const file=path.join(this.dir,name);try{const stat=fs.statSync(file);return stat.isFile()&&stat.size?[{id:fileId(file),name,file,mtime:stat.mtimeMs}]:[];}catch{return[];}})
   .sort((a,b)=>b.mtime-a.mtime).slice(0,MAX_LISTED);
 }
 videos(){return this.list().map(({id,name,mtime})=>({id,name,mtime}));}
 idOf(file){return file&&VIDEO.test(file)?fileId(file):null;}
 async open(id){
  const video=this.list().find(v=>v.id===id);if(!video)return{ok:false,message:this.say('vid.err.gone')};
  const {ffmpeg,ffprobe}=this.tools();if(!ffmpeg||!ffprobe)return{ok:false,message:this.say('vid.err.noFfmpeg')};
  let info;try{info=readProbe(await this.probe(ffprobe,video.file));}catch{return{ok:false,message:this.say('vid.err.unreadable')};}
  const key=crypto.randomBytes(16).toString('hex');this.opened={key,file:video.file,...info};
  return{ok:true,name:video.name,src:'media/'+key,...info};
 }
 probe(ffprobe,file){return new Promise((resolve,reject)=>this.execImpl(ffprobe,['-v','error','-show_entries','format=duration:stream=codec_type','-of','json',file],{windowsHide:true,timeout:20000,encoding:'utf8'},(error,out)=>error?reject(error):resolve(out)));}
 /** The file behind media/<key>; only the video open in the editor is served. */
 mediaFile(key){return this.opened&&key===this.opened.key?this.opened.file:null;}
 saveFrame({time,png}){
  if(!this.opened)return{ok:false,message:this.say('vid.err.none')};
  if(!Number.isFinite(time)||time<0||!(png instanceof Uint8Array)||png.length>MAX_FRAME_BYTES||!Buffer.from(png.subarray(0,8)).equals(PNG))return{ok:false,message:this.say('vid.err.frame')};
  const {dir,name}=path.parse(this.opened.file),file=uniquePath(path.join(dir,`${name} (${safeName(this.say('vid.word.frame',{time:stamp(time)}))}).png`));
  try{fs.writeFileSync(file,png,{flag:'wx'});}catch{return{ok:false,message:this.say('vid.err.frameSave')};}
  this.lastFile=file;return{ok:true,message:this.say('vid.frameSaved',{name:path.basename(file)})};
 }
 /** mode 'join' saves one video, 'parts' saves every part as its own file. Returns at once; progress comes with onChange. */
 export({plan,mode}){
  if(this.child)return{ok:false,message:this.say('vid.err.running')};
  if(!this.opened)return{ok:false,message:this.say('vid.err.none')};
  const {ffmpeg}=this.tools();if(!ffmpeg)return{ok:false,message:this.say('vid.err.noFfmpeg')};
  let clean;try{if(!['join','parts'].includes(mode))throw refuse('vid.err.mode');clean=cleanPlan(plan,this.opened.duration);}catch(error){return{ok:false,message:this.say(error.key||'vid.err.plan')};}
  if(mode==='join'&&!isChanged(clean))return{ok:false,message:this.say('vid.err.unchanged')};
  const {file:source,hasAudio}=this.opened,{dir,name}=path.parse(source);
  const runs=mode==='join'?[{parts:joined(clean.parts),label:this.say('vid.word.edited')}]:clean.parts.map((part,i)=>({parts:[part],label:this.say('vid.word.part',{n:i+1})}));
  this.job={status:'running',progress:0,message:this.say('vid.saving'),files:0};
  void this.runAll({ffmpeg,source,hasAudio,rotation:clean.rotation,dir,name,runs});
  this.onChange(this.state());return{ok:true,message:this.say('vid.saving')};
 }
 async runAll({ffmpeg,source,hasAudio,rotation,dir,name,runs}){
  const work=path.join(dir,WORK_DIR),span=run=>run.parts.reduce((sum,p)=>sum+p.end-p.start,0),total=runs.reduce((sum,run)=>sum+span(run),0),made=[];let done=0;
  try{
   fs.mkdirSync(work,{recursive:true});
   for(const [i,run]of runs.entries()){
    const temp=path.join(work,`${process.pid}-${i}.mp4`);made.push({temp,target:path.join(dir,`${name} (${safeName(run.label)}).mp4`)});
    await this.run(ffmpeg,exportArgs({source,parts:run.parts,rotation,hasAudio,target:temp}),seconds=>{
     const progress=Math.min(0.99,(done+Math.min(seconds,span(run)))/total);this.job={...this.job,progress};this.onChange(this.state());
    });
    done+=span(run);
   }
   // Files get their names only when all of them are ready, so a cancelled save leaves nothing behind.
   const saved=[];try{for(const {temp,target}of made)saved.push(claimName(temp,target));}catch(error){for(const file of saved)fs.rmSync(file,{force:true});throw error;}
   this.lastFile=saved[0];
   this.finish('done',saved.length===1?this.say('vid.saved',{name:path.basename(saved[0])}):this.say('vid.savedParts',{count:saved.length}),saved.length);
  }catch(error){
   if(this.job.status==='cancelling')this.finish('cancelled',this.say('vid.cancelled'));
   else this.finish('failed',this.say(error.code==='ENOSPC'||/No space left/i.test(error.message)?'vid.err.disk':'vid.err.save'));
  }finally{try{fs.rmSync(work,{recursive:true,force:true});}catch{}}
 }
 run(ffmpeg,args,onSeconds){
  return new Promise((resolve,reject)=>{
   if(this.job.status==='cancelling'){reject(new Error('cancelled'));return;}
   const child=this.spawnImpl(ffmpeg,args,{shell:false,windowsHide:true});this.child=child;let errors='',rest='';
   child.stdout.setEncoding?.('utf8');child.stderr.setEncoding?.('utf8');
   child.stdout.on('data',chunk=>{const lines=(rest+chunk).split(/\r?\n/);rest=lines.pop();for(const line of lines){const us=Number(/^out_time_us=(\d+)$/.exec(line)?.[1]);if(us&&this.job.status==='running')onSeconds(us/1e6);}});
   child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-4000);});
   child.on('error',reject);child.on('close',code=>code===0&&this.job.status==='running'?resolve():reject(new Error(errors||'ffmpeg '+code)));
  });
 }
 finish(status,message,files=0){this.child=null;this.job={status,message,files,progress:status==='done'?1:this.job.progress};this.onChange(this.state());}
 cancel(){
  // Asking again while it is being cancelled is allowed: the first stop may not have reached the program.
  if(!this.child||!['running','cancelling'].includes(this.job?.status))return{ok:false,message:this.say('vid.err.nothing')};
  this.job={...this.job,status:'cancelling',message:this.say('vid.cancelling')};this.onChange(this.state());this.kill(this.child);return{ok:true,message:this.say('vid.cancelling')};
 }
 dispose(){if(this.child){this.job={...this.job,status:'cancelling'};this.kill(this.child);}}
}
module.exports={VideoEditService,cleanPlan,exportArgs,readProbe,fileId};
