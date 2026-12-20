'use strict';
// The small download window: paste, choose, download. A finished video can be opened in the editor right away.
(()=>{
 const api=window.orinDownloads,editor=window.videoEditor,{t}=window.OrinText,$=id=>document.getElementById(id);
 const SCISSORS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8l11 8M8 16l11-8"/></svg>';
 let state=null,busy=false,refused='',editing=false;
 document.title=window.OrinBrand.app+' · '+t('dl.title');$('url').placeholder=t('dl.link');$('url').setAttribute('aria-label',t('dl.link'));$('thumbKind').title=t('dl.thumbOnlyYoutube');
 const running=()=>['running','cancelling'].includes(state?.job?.status);
 const kind=()=>document.querySelector('input[name="kind"]:checked').value;
 const shortName=name=>name.replace(/ \[[\w-]{5,64}\]/,'').replace(/\.\w+$/,'');

 function videoRow(video){
  const li=document.createElement('li'),button=document.createElement('button'),name=document.createElement('span');
  button.type='button';button.title=t('dl.editThis',{name:video.name});button.dataset.id=video.id;name.textContent=shortName(video.name);
  button.append(name);button.insertAdjacentHTML('beforeend',SCISSORS);button.addEventListener('click',()=>void openEditor(video.id));
  li.append(button);return li;
 }
 /** What is missing and what still works without it. */
 function needs(tools){
  if(!tools)return'';
  if(!tools.ytDlp&&!tools.ffmpeg)return t('dl.needs.both');
  if(!tools.ytDlp)return t('dl.needs.ytDlp');
  if(!tools.ffmpeg)return t('dl.needs.ffmpeg');
  return'';
 }
 function render(){
  const job=state?.job,active=running(),tools=state?.tools,canEdit=!!state?.edit?.available;
  $('url').disabled=active;$('start').disabled=busy||active||!state;for(const r of document.querySelectorAll('input[name="kind"]'))r.disabled=active;
  $('job').hidden=!job&&!refused;$('job').classList.toggle('failed',!!refused||job?.status==='failed');
  $('message').textContent=refused||job?.message||'';
  const pct=job?.progress==null?null:Math.round(job.progress*100),track=$('track');
  track.hidden=!!refused||!active;track.classList.toggle('waiting',active&&pct===null);$('bar').style.width=(pct??0)+'%';
  if(pct===null)track.removeAttribute('aria-valuenow');else track.setAttribute('aria-valuenow',String(pct));
  const done=!refused&&job?.status==='done';
  $('cancel').hidden=!active;$('showFile').hidden=!done;$('editNew').hidden=!done||!job.videoId||!canEdit;
  const missing=needs(tools);$('needs').hidden=!missing||active;$('needsText').textContent=missing;$('getYtDlp').hidden=!!tools?.ytDlp;$('getFfmpeg').hidden=!!tools?.ffmpeg;
  $('tools').textContent=!tools?'':tools.ytDlp&&tools.ffmpeg?t('dl.upTo1080'):'';
  const rows=canEdit?state.videos:[];$('recent').hidden=!rows.length||active;$('videos').replaceChildren(...rows.map(videoRow));
 }
 function apply(next){state=next;render();editor.onJob(next.edit);}
 async function start(event){
  event.preventDefault();const url=$('url').value.trim();if(busy||running())return;if(!url){$('url').focus();return;}
  busy=true;refused='';render();
  try{const result=await api.start({url,kind:kind()});if(result.ok)$('url').value='';else refused=result.message;}catch{refused=t('dl.err.start');}
  busy=false;apply(await api.state());
 }
 async function openEditor(id){
  const opened=await api.editOpen(id);if(!opened.ok){refused=opened.message;render();return;}
  refused='';editing=true;await api.mode('editor');
  document.documentElement.classList.add('is-editor');$('mini').hidden=true;$('editor').hidden=false;$('back').hidden=false;$('title').textContent=opened.name;
  editor.open(id,opened);
 }
 async function closeEditor(){
  editor.close();editing=false;
  document.documentElement.classList.remove('is-editor');$('editor').hidden=true;$('mini').hidden=false;$('back').hidden=true;$('title').textContent=t('dl.title');
  await api.mode('mini');apply(await api.state());$('url').focus();
 }
 $('form').addEventListener('submit',start);
 $('url').addEventListener('input',()=>{if(refused){refused='';render();}});
 $('cancel').addEventListener('click',()=>void api.cancel());$('showFile').addEventListener('click',()=>void api.showFile());$('folder').addEventListener('click',()=>void api.openFolder());
 $('openTools').addEventListener('click',()=>void api.openTools());$('getYtDlp').addEventListener('click',()=>void api.toolPage('yt-dlp'));$('getFfmpeg').addEventListener('click',()=>void api.toolPage('ffmpeg'));
 $('editNew').addEventListener('click',()=>{if(state?.job?.videoId)void openEditor(state.job.videoId);});
 $('close').addEventListener('click',()=>void api.hide());$('back').addEventListener('click',()=>void closeEditor());
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();void api.hide();}});
 api.onChanged(apply);
 api.onOpened(link=>{
  if(editing)return;
  if(link&&!running()&&!$('url').value.trim())$('url').value=link;
  $('url').focus();$('url').select();void api.state().then(apply);
 });
 {const fit=new ResizeObserver(()=>{if(!editing&&!$('mini').hidden)void api.height(document.querySelector('.head').offsetHeight+$('mini').scrollHeight);});fit.observe($('mini'));for(const part of $('mini').children)fit.observe(part);}
 void api.state().then(apply);
})();
