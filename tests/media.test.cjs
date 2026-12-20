'use strict';
// The download service, the thumbnail, the video editor and the window that holds them. Nothing here uses the network;
// the one check that needs FFmpeg is skipped when it is not installed.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{EventEmitter}=require('node:events'),{PassThrough}=require('node:stream'),{execFileSync}=require('node:child_process');
const md=require('../src/media-download.cjs'),model=require('../src/renderer/edit-model.js'),{VideoEditService,cleanPlan,exportArgs}=require('../src/video-edit.cjs'),{mediaResponse,parseRange}=require('../src/media-stream.cjs');
const {fetchThumbnail}=require('../src/youtube-thumbnail.cjs'),{safeName,uniquePath,claimName}=require('../src/file-names.cjs'),{DownloadWindow,anchored,usableArea,TOOL_PAGES}=require('../src/download-window.cjs'),TEXT=require('../src/renderer/text.js');
const tempDir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'orin-media-')),en=TEXT.speaker('en'),tr=TEXT.speaker('tr');
const tools=md.findTools(),ffmpeg=tools.ffmpeg&&tools.ffprobe?tools.ffmpeg:null,flush=()=>new Promise(r=>setImmediate(r));

test('YouTube links become one plain watch address without playlist or tracking',()=>{
 for(const input of['https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123&t=42s','https://youtu.be/dQw4w9WgXcQ?si=abc','https://m.youtube.com/watch?v=dQw4w9WgXcQ',' https://youtube.com/shorts/dQw4w9WgXcQ ','https://www.youtube.com/live/dQw4w9WgXcQ?feature=share'])
  assert.deepEqual(md.classify(input),{site:'youtube',url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ'},input);
});
test('Instagram reels and posts keep only their code',()=>{
 assert.deepEqual(md.classify('https://www.instagram.com/reel/C9abc_D-12/?igsh=xyz'),{site:'instagram',url:'https://www.instagram.com/reel/C9abc_D-12/'});
 assert.deepEqual(md.classify('https://instagram.com/reels/C9abc_D-12'),{site:'instagram',url:'https://www.instagram.com/reel/C9abc_D-12/'});
 assert.deepEqual(md.classify('https://www.instagram.com/p/C9abc_D-12/'),{site:'instagram',url:'https://www.instagram.com/p/C9abc_D-12/'});
});
test('other sites, local addresses, passwords in links and pages without a video are refused with a known text',()=>{
 for(const input of['','not a url','ftp://youtube.com/watch?v=dQw4w9WgXcQ','https://user:pw@www.youtube.com/watch?v=dQw4w9WgXcQ','https://evil.com/?v=dQw4w9WgXcQ','https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ','https://www.youtube.com/','https://www.youtube.com/@channel','https://www.youtube.com/watch?v=short','https://www.instagram.com/someone/','http://127.0.0.1/watch?v=dQw4w9WgXcQ',42,null,'https://www.youtube.com/watch?v='+'a'.repeat(3000)])
  assert.throws(()=>md.classify(input),error=>error instanceof md.Refused&&Object.hasOwn(TEXT.words.en,error.key),String(input).slice(0,60));
});
test('a video is merged up to 1080p into mp4 when FFmpeg is there, and comes as one file otherwise',()=>{
 const set={ytDlp:'Y:/yt-dlp.exe',deno:'Y:/deno.exe',ffmpeg:'F:/bin/ffmpeg.exe'};
 const a=md.buildArgs({url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ',kind:'video',tools:set,outputDir:'O:/out',tempDir:'O:/out/.t/1'});
 assert.deepEqual(a.slice(-2),['--','https://www.youtube.com/watch?v=dQw4w9WgXcQ']);assert.ok(a.includes('--no-playlist')&&a.includes('--ignore-config'));
 assert.equal(a[a.indexOf('--ffmpeg-location')+1],'F:/bin');assert.equal(a[a.indexOf('--merge-output-format')+1],'mp4');assert.match(a[a.indexOf('-f')+1],/height<=1080/);assert.equal(a[a.indexOf('--js-runtimes')+1],'deno:Y:/deno.exe');
 assert.deepEqual(a.filter((v,i)=>a[i-1]==='-P'),['home:O:/out','temp:O:/out/.t/1']);
 const b=md.buildArgs({url:'u',kind:'video',tools:{...set,ffmpeg:null},outputDir:'O',tempDir:'T'});assert.ok(!b.includes('--ffmpeg-location'));assert.equal(b[b.indexOf('-f')+1],'b[height<=1080]/b');
 const c=md.buildArgs({url:'u',kind:'audio',tools:set,outputDir:'O',tempDir:'T'});assert.equal(c[c.indexOf('--audio-format')+1],'mp3');
 const d=md.buildArgs({url:'u',kind:'audio',tools:{...set,ffmpeg:null},outputDir:'O',tempDir:'T'});assert.equal(d[d.indexOf('-f')+1],'ba[ext=m4a]/ba');
 assert.throws(()=>md.buildArgs({url:'u',kind:'exe',tools:set,outputDir:'O',tempDir:'T'}));
});
test('progress never says 100% before the file is saved; errors of yt-dlp become short known texts',()=>{
 assert.equal(md.parseProgress('PROGRESS:524288.0:1048576'),0.5);assert.equal(md.parseProgress('PROGRESS:2000:1000'),0.98);
 for(const line of['PROGRESS:NA:1000','PROGRESS:10:0','[download] 5%','PROGRESS:1:2:3'])assert.equal(md.parseProgress(line),null);
 assert.equal(md.explainError('ERROR: [Instagram] C9: Requested content is not available, rate-limit reached or login required.'),'dl.err.private');
 assert.equal(md.explainError('ERROR: [youtube] x: Video unavailable'),'dl.err.gone');assert.equal(md.explainError('ERROR: [Instagram] C9: There is no video in this post'),'dl.err.noVideo');assert.equal(md.explainError(''),'dl.err.failed');
});
test('tools are looked for in the tools folder first, then on PATH',()=>{
 const dir=tempDir(),other=tempDir();for(const name of ['yt-dlp.exe','ffmpeg.exe','ffprobe.exe'])fs.writeFileSync(path.join(dir,name),'');fs.writeFileSync(path.join(other,'deno.exe'),'');
 assert.deepEqual(md.findTools({dir,env:{PATH:other}}),{ytDlp:path.join(dir,'yt-dlp.exe'),deno:path.join(other,'deno.exe'),ffmpeg:path.join(dir,'ffmpeg.exe'),ffprobe:path.join(dir,'ffprobe.exe')});
 assert.deepEqual(md.findTools({dir:tempDir(),env:{PATH:''}}),{ytDlp:null,deno:null,ffmpeg:null,ffprobe:null});
});

function fakeSpawn(){
 const calls=[];
 const impl=(file,args,options)=>{const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.pid=4242;child.killed=false;child.kill=()=>{child.killed=true;setImmediate(()=>child.emit('close',null,'SIGTERM'));return true;};calls.push({file,args,options,child});return child;};
 return{impl,calls};
}
function fixture(extra={}){
 const dir=tempDir(),set={ytDlp:path.join(dir,'yt-dlp.exe'),deno:path.join(dir,'deno.exe'),ffmpeg:null};fs.writeFileSync(set.ytDlp,'');fs.writeFileSync(set.deno,'');
 const spawn=fakeSpawn(),changes=[];
 const service=new md.MediaDownloadService({tools:()=>set,outputDir:path.join(dir,'out'),say:en,onChange:s=>changes.push(s),spawnImpl:spawn.impl,killTree:child=>child.kill(),throttleMs:0,...extra});
 return{dir,set,service,spawn,changes};
}
test('a download runs hidden without a shell, tells its progress and ends with the saved file',async()=>{
 const f=fixture();assert.equal((await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'video'})).message,'The YouTube download has started.');
 const call=f.spawn.calls[0];assert.equal(call.file,f.set.ytDlp);assert.equal(call.options.shell,false);assert.equal(call.options.windowsHide,true);
 const saved=path.join(f.dir,'out','Video [dQw4w9WgXcQ].mp4');fs.writeFileSync(saved,'x');
 call.child.stdout.write('PROGRESS:50:100\n');await flush();assert.equal(f.service.state().job.progress,0.5);
 call.child.stdout.write(saved+'\n');call.child.emit('close',0,null);await flush();
 const job=f.service.state().job;assert.equal(job.status,'done');assert.equal(job.message,'Saved: Video [dQw4w9WgXcQ].mp4');assert.equal(job.file,saved);
 assert.ok(!fs.existsSync(path.join(f.dir,'out','.download-work')),'the work folder is gone');
});
test('one download at a time; wrong requests never start a program',async()=>{
 const f=fixture();
 for(const request of [{url:'https://evil.com/x',kind:'video'},{url:'https://youtu.be/dQw4w9WgXcQ',kind:'zip'},null])assert.equal((await f.service.start(request)).ok,false);assert.equal(f.spawn.calls.length,0);
 assert.equal((await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'video'})).ok,true);
 assert.equal((await f.service.start({url:'https://www.instagram.com/reel/C9abc_D-12/',kind:'video'})).message,'A download is already running.');assert.equal(f.spawn.calls.length,1);
});
test('a missing yt-dlp is told instead of started',async()=>{
 const f=fixture();fs.rmSync(f.set.ytDlp);const result=await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'video'});
 assert.equal(result.ok,false);assert.match(result.message,/yt-dlp was not found/);assert.equal(f.spawn.calls.length,0);assert.equal(f.service.state().tools.ytDlp,false);
});
test('a failure keeps its reason; cancel stops only its own program',async()=>{
 const f=fixture({say:tr});await f.service.start({url:'https://www.instagram.com/reel/C9abc_D-12/',kind:'video'});
 f.spawn.calls[0].child.stderr.write('WARNING: x\nERROR: [Instagram] C9: login required\n');f.spawn.calls[0].child.emit('close',1,null);await flush();
 assert.equal(f.service.state().job.status,'failed');assert.match(f.service.state().job.message,/giriş/);
 await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'audio'});const child=f.spawn.calls[1].child;
 assert.equal(f.service.cancel().ok,true);await flush();await flush();assert.equal(child.killed,true);assert.equal(f.service.state().job.status,'cancelled');assert.equal(f.service.cancel().ok,false);
});
test('an exit without a saved file, or a program that cannot start, is a failure',async()=>{
 const f=fixture();await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'video'});
 f.spawn.calls[0].child.stdout.write('C:/nowhere/missing.mp4\n');f.spawn.calls[0].child.emit('close',0,null);await flush();assert.equal(f.service.state().job.status,'failed');
 await f.service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'video'});f.spawn.calls[1].child.emit('error',new Error('ENOENT'));await flush();assert.equal(f.service.state().job.status,'failed');
});

test('thumbnails: the largest size there is, named after the title in the chosen language, never overwritten',async()=>{
 const outputDir=tempDir(),asked=[],jpg=Buffer.from([0xff,0xd8,1,2]);
 const fetchImpl=async url=>{asked.push(url);if(url.includes('maxres'))return new Response('',{status:404});if(url.includes('oembed'))return Response.json({title:'A/B: "trial"?'});return new Response(jpg);};
 const get=()=>fetchThumbnail({id:'dQw4w9WgXcQ',outputDir,signal:new AbortController().signal,word:'küçük resim',fetchImpl});
 const file=await get();assert.equal(path.basename(file),'A B trial [dQw4w9WgXcQ] küçük resim.jpg');assert.deepEqual(fs.readFileSync(file),jpg);assert.match(asked[1],/sddefault/);assert.notEqual(await get(),file);
 await assert.rejects(fetchThumbnail({id:'dQw4w9WgXcQ',outputDir,signal:new AbortController().signal,fetchImpl:async()=>new Response('<html>')}),{key:'dl.err.notPicture'});
 const missing=path.join(tempDir(),'none');await assert.rejects(fetchThumbnail({id:'dQw4w9WgXcQ',outputDir:missing,signal:new AbortController().signal,fetchImpl:async()=>new Response(Buffer.from([0xff,0xd8,1]))}),error=>error.key==='dl.err.thumbWrite'&&!error.message.includes(missing));
});
test('the download service fetches thumbnails for YouTube only and can cancel them',async()=>{
 let aborted=false;const service=new md.MediaDownloadService({tools:()=>({}),outputDir:tempDir(),throttleMs:0,say:en,thumbnail:({signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(new Error('x'));}))});
 assert.equal((await service.start({url:'https://www.instagram.com/reel/C9abc_D-12/',kind:'thumbnail'})).message,'Thumbnails come only from YouTube links.');
 assert.equal((await service.start({url:'https://youtu.be/dQw4w9WgXcQ',kind:'thumbnail'})).ok,true);service.cancel();await flush();assert.equal(aborted,true);assert.equal(service.state().job.status,'cancelled');
});

test('cutting: split, trim and remove keep the parts in order and never change the old plan',()=>{
 const whole=model.create(10),two=model.split(whole,4);
 assert.deepEqual(two.parts,[{start:0,end:4},{start:4,end:10}]);assert.equal(whole.parts.length,1);assert.equal(model.split(whole,0.02),whole);
 assert.deepEqual(model.trim(two,0,'end',3).parts[0],{start:0,end:3});assert.deepEqual(model.trim(two,0,'end',9).parts[0],{start:0,end:4});assert.deepEqual(model.trim(two,1,'start',20).parts[1],{start:9.9,end:10});
 assert.deepEqual(model.remove(two,0).parts,[{start:4,end:10}]);assert.equal(model.remove(whole,0),whole);assert.equal([1,2,3,4].reduce(model.rotate,whole).rotation,0);
});
test('playing skips removed places and parts that touch count as one',()=>{
 const plan={duration:10,rotation:0,parts:[{start:1,end:3},{start:6,end:8}]};
 assert.equal(model.playFrom(plan,0),1);assert.equal(model.playFrom(plan,2),2);assert.equal(model.playFrom(plan,4),6);assert.equal(model.playFrom(plan,9),null);assert.equal(model.length(plan),4);
 assert.equal(model.isChanged(model.split(model.create(10),5)),false);assert.equal(model.isChanged(plan),true);assert.equal(model.isChanged(model.rotate(model.create(10))),true);
});
test('a plan from the page is checked against the real length; a silent video is joined without sound',()=>{
 assert.deepEqual(cleanPlan({rotation:90,parts:[{start:0,end:99}]},10).parts,[{start:0,end:10}]);
 for(const plan of [null,{},{rotation:45,parts:[{start:0,end:1}]},{rotation:0,parts:[]},{rotation:0,parts:[{start:-1,end:2}]},{rotation:0,parts:[{start:0,end:5},{start:4,end:6}]},{rotation:0,parts:[{start:'0;',end:2}]},{rotation:0,parts:[{start:12,end:14}]}])assert.throws(()=>cleanPlan(plan,10),{key:'vid.err.plan'});
 const args=exportArgs({source:'a.mp4',parts:[{start:0,end:1}],rotation:0,hasAudio:false,target:'b.mp4'});assert.match(args[args.indexOf('-filter_complex')+1],/a=0/);assert.ok(!args.includes('aac'));
});
test('the player gets exactly the bytes it asks for',async()=>{
 assert.deepEqual(parseRange('bytes=5-',10),{start:5,end:9});assert.deepEqual(parseRange('bytes=2-400',10),{start:2,end:9});assert.deepEqual(parseRange('bytes=-3',10),{start:7,end:9});assert.equal(parseRange('bytes=10-',10),false);assert.equal(parseRange(null,10),null);
 const file=path.join(tempDir(),'a.mp4');fs.writeFileSync(file,'0123456789');
 const part=mediaResponse(file,new Request('https://x/',{headers:{range:'bytes=3-5'}}));assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),'bytes 3-5/10');assert.equal(await part.text(),'345');
 assert.equal(mediaResponse(file+'x',new Request('https://x/')).status,404);
});
test('file names stay valid on Windows, and a finished file never replaces another',()=>{
 assert.equal(safeName(' a<b>:c..'),'a b c');const dir=tempDir(),file=path.join(dir,'a.png');assert.equal(uniquePath(file),file);fs.writeFileSync(file,'');assert.equal(path.basename(uniquePath(file)),'a 2.png');
 const temp=path.join(dir,'t'),video=path.join(dir,'a.mp4');fs.writeFileSync(temp,'new');fs.writeFileSync(video,'old');
 assert.equal(path.basename(claimName(temp,video)),'a 2.mp4');assert.equal(fs.readFileSync(video,'utf8'),'old');assert.equal(fs.existsSync(temp),false);
});
test('the window grows from its lower right corner and stays on the screen, also above a floating taskbar',()=>{
 const area={x:0,y:0,width:1920,height:1040};
 assert.deepEqual(anchored({x:1506,y:696,width:400,height:330},{width:980,height:720},area),{x:926,y:306,width:980,height:720});
 assert.deepEqual(anchored({x:10,y:10,width:400,height:330},{width:980,height:720},area),{x:0,y:0,width:980,height:720});assert.equal(anchored({x:0,y:0,width:10,height:10},{width:3000,height:3000},area).width,1920);
 const bounds={x:0,y:0,width:1920,height:1080};assert.equal(usableArea({bounds,workArea:bounds}).height,1032);const workArea={...bounds,height:1040};assert.equal(usableArea({bounds,workArea}),workArea);
});
test('the download page may open only the two official tool pages, and nothing may ask from another page',async()=>{
 const handlers=new Map(),opened=[],frame={url:'orin://desk/download.html?lang=en'},webContents={mainFrame:frame};
 const window=new DownloadWindow({electron:{shell:{openExternal:async url=>{opened.push(url);}}},root:'.',say:en,getDownloads:()=>({}),getEditor:()=>({})});window.win={webContents,isDestroyed:()=>false};
 window.registerIpc({handle:(name,run)=>handlers.set(name,run)});const page=handlers.get('orin:download-tool-page'),event={sender:webContents,senderFrame:frame};
 assert.equal((await page(event,'yt-dlp')).ok,true);assert.equal((await page(event,'https://evil.example/')).ok,false);assert.equal((await page(event,'constructor')).ok,false);assert.deepEqual(opened,[TOOL_PAGES['yt-dlp']]);
 assert.throws(()=>page({sender:webContents,senderFrame:{url:'orin://desk/index.html'}},'ffmpeg'));assert.throws(()=>page({sender:{},senderFrame:frame},'ffmpeg'));
});

test('real FFmpeg: cut, join, turn, separate parts, cancel; the source stays untouched',{skip:!ffmpeg&&'FFmpeg is not installed'},async()=>{
 const dir=tempDir(),source=path.join(dir,'trial.mp4');
 execFileSync(ffmpeg,['-v','error','-f','lavfi','-i','testsrc=s=320x180:r=30:d=6','-f','lavfi','-i','sine=d=6','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',source]);
 const original=fs.readFileSync(source),probe=file=>JSON.parse(execFileSync(tools.ffprobe,['-v','error','-show_entries','stream=codec_type,width,height:format=duration','-of','json',file],{encoding:'utf8'}));
 let settle;const service=new VideoEditService({tools:()=>tools,dir,say:en,onChange:s=>{if(['done','failed','cancelled'].includes(s.job?.status))settle?.(s.job);}});
 const finished=()=>new Promise(resolve=>{settle=resolve;});
 const opened=await service.open(service.videos()[0].id);assert.equal(opened.ok,true);assert.equal(opened.hasAudio,true);assert.ok(Math.abs(opened.duration-6)<0.1);assert.ok(!JSON.stringify(opened).includes(dir));
 assert.equal(service.mediaFile(opened.src.split('/').pop()),source);assert.equal(service.mediaFile('x'),null);
 assert.equal(service.export({plan:{rotation:0,parts:[{start:0,end:6}]},mode:'join'}).message,'You have not changed anything yet.');
 let end=finished();assert.equal(service.export({plan:{rotation:90,parts:[{start:0,end:1.5},{start:4,end:5}]},mode:'join'}).ok,true);assert.equal((await end).status,'done');
 const joined=probe(path.join(dir,'trial (edited).mp4'));assert.ok(Math.abs(Number(joined.format.duration)-2.5)<0.12,joined.format.duration);assert.deepEqual(joined.streams.filter(s=>s.width).map(s=>[s.width,s.height]),[[180,320]]);
 end=finished();service.export({plan:{rotation:0,parts:[{start:0,end:2},{start:2,end:6}]},mode:'parts'});assert.equal((await end).files,2);
 assert.deepEqual([1,2].map(n=>Math.round(probe(path.join(dir,`trial (part ${n}).mp4`)).format.duration)),[2,4]);
 const before=fs.readdirSync(dir).length;end=finished();service.export({plan:{rotation:180,parts:[{start:0,end:6}]},mode:'join'});assert.equal(service.cancel().ok,true);assert.equal((await end).status,'cancelled');assert.equal(fs.readdirSync(dir).length,before);
 assert.equal(service.saveFrame({time:1,png:new Uint8Array([1,2,3])}).ok,false);assert.deepEqual(fs.readFileSync(source),original);
});
