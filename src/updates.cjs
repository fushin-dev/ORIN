'use strict';
// New versions: looked for after the start and then a few times a day, downloaded quietly, installed when the person quits.
// The updater (electron-updater) checks the SHA-512 of every download against the release before it is installed.
const FIRST_MS=20000,AGAIN_MS=6*3600*1000;
class Updates{
 /** updater: electron-updater's autoUpdater, or null when this is not an installed app. automatic(): the person's choice. */
 constructor({updater,automatic,onChange=()=>{},onLog=()=>{}}){
  Object.assign(this,{updater,automatic,onChange,onLog});this.now={phase:updater?'idle':'off',version:null,percent:0};this.timers=[];if(!updater)return;
  updater.autoDownload=false;updater.autoInstallOnAppQuit=true;updater.allowDowngrade=false;updater.logger=null;
  updater.on('update-available',info=>this.tell({phase:'available',version:info.version,percent:0}));
  updater.on('update-not-available',()=>this.tell({phase:'none',version:null,percent:0}));
  updater.on('download-progress',progress=>{const percent=Math.floor(progress.percent);if(percent!==this.now.percent||this.now.phase!=='progress')this.tell({...this.now,phase:'progress',percent});});
  updater.on('update-downloaded',info=>this.tell({phase:'ready',version:info.version,percent:100}));
  updater.on('error',error=>{this.onLog('Update: '+(error?.message||error));this.tell({...this.now,phase:'error'});});
 }
 tell(now){this.now=now;this.onChange({...now});}
 state(){return{...this.now};}
 start(){if(!this.updater)return;const look=()=>{if(this.automatic())void this.check(true);};this.timers=[setTimeout(look,FIRST_MS),setInterval(look,AGAIN_MS)];for(const timer of this.timers)timer.unref?.();}
 /** Looks for a new version and downloads it. */
 async check(quiet=false){
  if(!this.updater||['checking','progress','found','ready'].includes(this.now.phase))return this.state();const before=this.now;if(!quiet)this.tell({...before,phase:'checking'});
  try{
   await this.updater.checkForUpdates();// its events have set the phase
   if(this.now.phase==='available'){this.tell({...this.now,phase:'found'});await this.updater.downloadUpdate();}
  }catch(error){this.onLog('Update: '+(error?.message||error));if(this.now.phase!=='error')this.tell({...this.now,phase:'error'});}
  return this.state();
 }
 /** Quits, installs the downloaded version and opens the desk again. */
 install(){if(this.now.phase!=='ready')return false;this.updater.quitAndInstall(true,true);return true;}
 dispose(){for(const timer of this.timers)clearTimeout(timer);}
}
/** May updates be fetched from the address in app-update.yml? Not while it still holds the placeholders, and only over a safe connection or from this computer. */
function usable(yml){
 const value=name=>yml.match(new RegExp('^'+name+':\\s*[\'"]?([^\'"\\s]+)','m'))?.[1]||'';
 return value('provider')==='generic'?/^(https:\/\/|http:\/\/127\.0\.0\.1[:/])/.test(value('url')):value('provider')==='github'&&!!value('owner')&&value('owner')!=='OWNER'&&value('repo')!=='REPO';
}
module.exports={Updates,usable};
