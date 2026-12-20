'use strict';
// Downloads a YouTube or Instagram video, its sound, or a YouTube thumbnail.
// yt-dlp (and deno, ffmpeg when present) are found in the tools folder of the profile or on PATH; none of them ship with the app.
const fs=require('node:fs'),path=require('node:path'),{spawn,execFile}=require('node:child_process');
const {fetchThumbnail}=require('./youtube-thumbnail.cjs');

const MAX_URL=2048,MAX_HEIGHT=1080,MAX_HISTORY=5,KINDS=Object.freeze(['video','audio','thumbnail']),WORK_DIR='.download-work';
const YOUTUBE_HOSTS=new Set(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be']);
const INSTAGRAM_HOSTS=new Set(['instagram.com','www.instagram.com']);
const YOUTUBE_ID=/^[A-Za-z0-9_-]{11}$/,INSTAGRAM_CODE=/^[A-Za-z0-9_-]{5,64}$/;
const echo=key=>key;
/** An error whose message is a text key. */
class Refused extends Error{constructor(key){super(key);this.key=key;}}

function youtubeId(url){
 if(url.hostname==='youtu.be')return url.pathname.split('/')[1]||'';
 if(url.pathname==='/watch')return url.searchParams.get('v')||'';
 const [,section,id]=url.pathname.split('/');
 return ['shorts','live','embed'].includes(section)?id||'':'';
}
/** Reduces a link to one plain address of the video; throws Refused with a text key. */
function classify(input){
 if(typeof input!=='string'||input.length>MAX_URL)throw new Refused('dl.err.link');
 let url;try{url=new URL(input.trim());}catch{throw new Refused('dl.err.link');}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Refused('dl.err.link');
 const host=url.hostname.toLowerCase();
 if(YOUTUBE_HOSTS.has(host)){
  const id=youtubeId(url);if(!YOUTUBE_ID.test(id))throw new Refused('dl.err.noYoutubeVideo');
  return{site:'youtube',url:'https://www.youtube.com/watch?v='+id};
 }
 if(INSTAGRAM_HOSTS.has(host)){
  const [,section,code]=url.pathname.split('/');const kind={reel:'reel',reels:'reel',p:'p',tv:'tv'}[section];
  if(!kind||!INSTAGRAM_CODE.test(code||''))throw new Refused('dl.err.noInstagramPost');
  return{site:'instagram',url:`https://www.instagram.com/${kind}/${code}/`};
 }
 throw new Refused('dl.err.site');
}

function buildArgs({url,kind,tools,outputDir,tempDir}){
 if(!['video','audio'].includes(kind))throw new Refused('dl.err.kind');
 const args=['--ignore-config','--no-playlist','--no-overwrites','--no-cache-dir','--no-mtime','--windows-filenames','--encoding','utf-8',
  '--newline','--progress','--progress-template','download:PROGRESS:%(progress.downloaded_bytes)s:%(progress.total_bytes,progress.total_bytes_estimate)s',
  '--print','after_move:filepath','-P','home:'+outputDir,'-P','temp:'+tempDir,'-o','%(title).120B [%(id)s].%(ext)s'];
 if(tools.deno)args.push('--js-runtimes','deno:'+tools.deno);
 if(tools.ffmpeg)args.push('--ffmpeg-location',path.dirname(tools.ffmpeg));
 if(kind==='audio')args.push(...(tools.ffmpeg?['-f','ba/b','-x','--audio-format','mp3']:['-f','ba[ext=m4a]/ba']));
 else if(tools.ffmpeg)args.push('-f',`bv*[height<=${MAX_HEIGHT}]+ba/b[height<=${MAX_HEIGHT}]/bv*+ba/b`,'-S','vcodec:h264,acodec:m4a','--merge-output-format','mp4');
 else args.push('-f',`b[height<=${MAX_HEIGHT}]/b`);
 args.push('--',url);return args;
}
function parseProgress(line){
 const parts=String(line).split(':');if(parts.length!==3||parts[0]!=='PROGRESS')return null;
 const done=Number(parts[1]),total=Number(parts[2]);
 if(!Number.isFinite(done)||!Number.isFinite(total)||total<=0)return null;
 return Math.min(Math.max(done/total,0),0.98);
}
const ERRORS=[
 [/no video|no formats|There is no video/i,'dl.err.noVideo'],
 [/login required|sign in|private|\bage\b|confirm your age|members-only/i,'dl.err.private'],
 [/unavailable|removed|does not exist|not available/i,'dl.err.gone'],
 [/rate.?limit|429|too many requests/i,'dl.err.busy'],
 [/getaddrinfo|network|timed out|connection/i,'dl.err.network']
];
/** The text key for the last error line of yt-dlp. */
function explainError(stderr){
 const line=String(stderr||'').split(/\r?\n/).filter(l=>l.startsWith('ERROR:')).pop()||'';
 return (ERRORS.find(([re])=>re.test(line))||[,'dl.err.failed'])[1];
}

function findOnPath(name,env=process.env){
 for(const dir of String(env.PATH||env.Path||'').split(path.delimiter).filter(Boolean)){
  const file=path.join(dir,name);try{if(fs.statSync(file).isFile())return file;}catch{}
 }
 return null;
}
/** The tools folder first, then PATH. ffprobe is taken from beside ffmpeg. */
function findTools({dir,env=process.env}={}){
 const find=name=>{if(dir){const file=path.join(dir,name);try{if(fs.statSync(file).isFile())return file;}catch{}}return findOnPath(name,env);};
 const ffmpeg=find('ffmpeg.exe'),probe=ffmpeg&&path.join(path.dirname(ffmpeg),'ffprobe.exe');
 return{ytDlp:find('yt-dlp.exe'),deno:find('deno.exe'),ffmpeg,ffprobe:probe&&fs.existsSync(probe)?probe:null};
}
// Stops only the program this app started (and what it started itself); never touches other processes.
function killTree(child){
 if(process.platform==='win32'&&child.pid)execFile('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true},()=>{});
 else child.kill();
}

class MediaDownloadService{
 constructor({tools,outputDir,onChange=()=>{},say=echo,spawnImpl=spawn,thumbnail=fetchThumbnail,killTree:kill=killTree,throttleMs=200,now=()=>new Date().toISOString()}){
  Object.assign(this,{tools,outputDir,onChange,say,spawnImpl,thumbnail,kill,throttleMs,now});
  this.job=null;this.child=null;this.history=[];this.seq=0;this.lastEmit=0;this.timer=null;
 }
 state(){
  const t=this.tools();
  return{tools:{ytDlp:!!t.ytDlp&&fs.existsSync(t.ytDlp),deno:!!t.deno,ffmpeg:!!t.ffmpeg},outputDir:this.outputDir,job:this.job?{...this.job}:null,history:this.history.map(h=>({...h}))};
 }
 emit(force=false){
  clearTimeout(this.timer);const wait=this.throttleMs-(Date.now()-this.lastEmit);
  if(force||wait<=0){this.lastEmit=Date.now();this.onChange(this.state());return;}
  this.timer=setTimeout(()=>this.emit(true),wait);
 }
 async start(request){
  if(this.child)return{ok:false,message:this.say('dl.err.running')};
  let target;
  try{
   if(!request||typeof request!=='object'||!KINDS.includes(request.kind))throw new Refused('dl.err.kind');
   target=classify(request.url);
   if(request.kind==='thumbnail'&&target.site!=='youtube')throw new Refused('dl.err.thumbYoutube');
  }catch(error){return{ok:false,message:this.say(error.key||'dl.err.link')};}
  if(request.kind==='thumbnail')return this.startThumbnail(target);
  const tools=this.tools();
  if(!tools.ytDlp||!fs.existsSync(tools.ytDlp))return{ok:false,message:this.say('dl.err.noYtDlp')};
  const id=++this.seq,tempDir=path.join(this.outputDir,WORK_DIR,String(id)+'-'+process.pid);
  try{fs.mkdirSync(tempDir,{recursive:true});}catch{return{ok:false,message:this.say('dl.err.folder')};}
  const args=buildArgs({url:target.url,kind:request.kind,tools,outputDir:this.outputDir,tempDir});
  this.job={id,site:target.site,kind:request.kind,url:target.url,status:'running',progress:null,message:this.say('dl.reading'),file:null,fileName:null,startedAt:this.now()};
  let child;
  try{child=this.spawnImpl(tools.ytDlp,args,{shell:false,windowsHide:true,cwd:this.outputDir,env:{...process.env,PYTHONUTF8:'1',PYTHONIOENCODING:'utf-8'}});}
  catch{this.finish(id,tempDir,'failed',this.say('dl.err.start'));return{ok:false,message:this.say('dl.err.start')};}
  this.child=child;this.attach(child,id,tempDir);this.emit(true);
  return{ok:true,message:this.say(target.site==='youtube'?'dl.started.youtube':'dl.started.instagram')};
 }
 /** No program is needed for the picture; an AbortController stands where the child process would be. */
 startThumbnail(target){
  try{fs.mkdirSync(this.outputDir,{recursive:true});}catch{return{ok:false,message:this.say('dl.err.folder')};}
  const id=++this.seq,stop=new AbortController();this.child=stop;
  this.job={id,site:target.site,kind:'thumbnail',url:target.url,status:'running',progress:null,message:this.say('dl.thumbReading'),file:null,fileName:null,startedAt:this.now()};
  this.thumbnail({id:new URL(target.url).searchParams.get('v'),outputDir:this.outputDir,signal:stop.signal,word:this.say('dl.thumbWord')}).then(
   file=>this.finish(id,null,'done',this.say('dl.saved',{name:path.basename(file)}),file),
   error=>stop.signal.aborted?this.finish(id,null,'cancelled',this.say('dl.cancelled')):this.finish(id,null,'failed',this.say(error.key||'dl.err.failed')));
  this.emit(true);return{ok:true,message:this.say('dl.thumbReading')};
 }
 stopChild(){if(this.child instanceof AbortController)this.child.abort();else this.kill(this.child);}
 attach(child,id,tempDir){
  let stdout='',stderr='',saved=null,ended=false;
  const onLine=line=>{
   const p=parseProgress(line.trim());
   if(p!==null){if(this.job.status!=='running')return;this.job.progress=p;this.job.message=this.say('dl.downloading');this.emit();return;}
   const candidate=line.trim();if(candidate&&path.isAbsolute(candidate))saved=candidate;
  };
  child.stdout.setEncoding?.('utf8');child.stderr.setEncoding?.('utf8');
  child.stdout.on('data',chunk=>{stdout+=chunk;const lines=stdout.split(/\r?\n/);stdout=lines.pop();lines.forEach(onLine);});
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-8000);if(/\[Merger\]|\[ExtractAudio\]/.test(chunk)&&this.job?.id===id){this.job.message=this.say('dl.preparing');this.emit();}});
  const end=(code,error)=>{
   if(ended)return;ended=true;if(stdout)onLine(stdout);
   if(this.job?.status==='cancelling')return this.finish(id,tempDir,'cancelled',this.say('dl.cancelled'));
   if(error)return this.finish(id,tempDir,'failed',this.say('dl.err.start'));
   const exists=saved&&fs.existsSync(saved)&&fs.statSync(saved).size>0;
   if(code===0&&exists)return this.finish(id,tempDir,'done',this.say('dl.saved',{name:path.basename(saved)}),saved);
   this.finish(id,tempDir,'failed',this.say(code===0?'dl.err.noFile':explainError(stderr)));
  };
  child.on('error',error=>end(null,error));child.on('close',code=>end(code,null));
 }
 finish(id,tempDir,status,message,file=null){
  if(!this.job||this.job.id!==id)return;
  this.child=null;if(tempDir)try{fs.rmSync(tempDir,{recursive:true,force:true});fs.rmdirSync(path.dirname(tempDir));}catch{}
  Object.assign(this.job,{status,message,file,fileName:file?path.basename(file):null,progress:status==='done'?1:this.job.progress,endedAt:this.now()});
  this.history=[{...this.job},...this.history].slice(0,MAX_HISTORY);this.emit(true);
 }
 cancel(){
  if(!this.child||!['running','cancelling'].includes(this.job?.status))return{ok:false,message:this.say('dl.err.nothing')};
  this.job.status='cancelling';this.job.message=this.say('dl.cancelling');this.emit(true);this.stopChild();
  return{ok:true,message:this.say('dl.cancelling')};
 }
 dispose(){clearTimeout(this.timer);if(this.child){this.job.status='cancelling';this.stopChild();}}
}
module.exports={classify,buildArgs,parseProgress,explainError,findTools,findOnPath,killTree,MediaDownloadService,Refused,KINDS};
