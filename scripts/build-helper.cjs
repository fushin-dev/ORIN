'use strict';
// Builds native/build/OrinHelper.exe from native/OrinHelper.cs with the C# compiler that comes with Windows (.NET Framework 4),
// and writes helper.json with its SHA-256, which the app checks before it starts the helper.
// node scripts/build-helper.cjs [--out <folder>] [--optional]
//   --optional: when there is no compiler, say so and end without an error (text shortcuts then stay off).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const ROOT=path.join(__dirname,'..'),SOURCE=path.join(ROOT,'native','OrinHelper.cs'),NAME='OrinHelper.exe';
const option=name=>{const i=process.argv.indexOf('--'+name);return i>=0?process.argv[i+1]:undefined;};
const out=path.resolve(option('out')||path.join(ROOT,'native','build')),optional=process.argv.includes('--optional');

function compiler(){
 const windows=process.env.WINDIR||process.env.SystemRoot||'C:\\Windows';
 return['Framework64','Framework'].map(dir=>path.join(windows,'Microsoft.NET',dir,'v4.0.30319','csc.exe')).find(file=>fs.existsSync(file))||null;
}
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function build(){
 const csc=process.platform==='win32'?compiler():null;
 if(!csc){const message='No C# compiler of .NET Framework 4 was found; text shortcuts and copied texts on the shelf stay off.';if(optional){process.stdout.write(message+'\n');return null;}throw new Error(message);}
 const target=path.join(out,NAME),manifest=path.join(out,'helper.json');
 // Nothing to do when the helper was built from this very source.
 try{const known=JSON.parse(fs.readFileSync(manifest,'utf8'));if(known.source_sha256===sha(SOURCE)&&known.exe_sha256===sha(target))return target;}catch{}
 fs.mkdirSync(out,{recursive:true});const temp=path.join(out,'OrinHelper.'+process.pid+'.tmp.exe');
 try{
  execFileSync(csc,['/nologo','/target:exe','/optimize+','/r:System.Web.Extensions.dll','/r:System.Windows.Forms.dll','/out:'+temp,SOURCE],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  fs.renameSync(temp,target);
 }finally{fs.rmSync(temp,{force:true});}
 fs.writeFileSync(manifest,JSON.stringify({helper_file:NAME,exe_sha256:sha(target),source_sha256:sha(SOURCE)},null,1)+'\n');
 return target;
}
if(require.main===module){
 try{const made=build();if(made)process.stdout.write('Helper ready: '+path.relative(ROOT,made)+'\n');}
 catch(error){process.stderr.write(String(error.stderr||error.message)+'\n');process.exit(optional?0:1);}
}
module.exports={build,compiler};
