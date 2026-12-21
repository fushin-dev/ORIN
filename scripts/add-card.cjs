#!/usr/bin/env node
'use strict';
// Hands a card to ORIN from outside, for people and for AI agents: node scripts/add-card.cjs --name "Notes" --target "C:\Notes"
// The card is checked here with the same rules ORIN uses, then left in <profile>\card-inbox. ORIN takes it in within seconds
// when it is running, or the next time it starts. Nothing else of ORIN is written. Prints one line of JSON: {ok,...}.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{randomBytes}=require('node:crypto');
const {problem}=require('../src/cards.cjs'),{inboxOf}=require('../src/card-inbox.cjs'),{writeJson,readJson}=require('../src/store.cjs'),{names,COLOUR}=require('../src/renderer/icons.js');
const USAGE=`Usage:
  node scripts/add-card.cjs --name <name> --target <path or https address> [--subtitle <note>] [--icon <icon>] [--color <#rrggbb>] [--id <id>] [--hidden] [--data <profile folder>]
  node scripts/add-card.cjs --list [--data <profile folder>]
  node scripts/add-card.cjs --icons
Icons: ${names.join(', ')}`;
const FLAGS=new Set(['--name','--target','--subtitle','--icon','--color','--id','--data']),SWITCHES=new Set(['--hidden','--list','--icons','--help']);
function parse(argv){
 const out={};
 for(let i=0;i<argv.length;i++){
  const flag=argv[i];
  if(SWITCHES.has(flag)){out[flag.slice(2)]=true;continue;}
  if(!FLAGS.has(flag)||i+1>=argv.length)throw new Error('Unknown or empty option: '+flag);
  out[flag.slice(2)]=argv[++i];
 }
 return out;
}
/** ORIN's profile: --data, else %APPDATA%\ORIN like the installed app and npm start. */
const profileOf=data=>path.resolve(data||path.join(process.env.APPDATA||path.join(os.homedir(),'AppData','Roaming'),'ORIN'));
const isLink=target=>/^https?:\/\//i.test(target);
function guessIcon(target){
 if(isLink(target))return'globe';
 const ext=path.extname(target).toLowerCase();
 if(!ext)return'folder';
 if(['.exe','.lnk','.bat','.cmd'].includes(ext))return'rocket';
 if(['.mp3','.wav','.flac','.m4a'].includes(ext))return'music';
 if(['.png','.jpg','.jpeg','.gif','.webp'].includes(ext))return'camera';
 return'book';
}
const slug=name=>name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
function build(o){
 if(!o.name||!o.target)throw new Error('--name and --target are needed.');
 const target=isLink(o.target)?o.target:path.resolve(o.target),kind=isLink(target)?'link':'file';
 const card={id:o.id||((slug(o.name)||'card')+'-'+randomBytes(3).toString('hex')),name:o.name.trim(),subtitle:(o.subtitle||'').trim(),icon:o.icon||guessIcon(target),color:o.color||'#8fd6c2',kind,target};
 if(o.hidden)card.hidden=true;
 if(!names.includes(card.icon))throw new Error('Unknown icon "'+card.icon+'". Use one of: '+names.join(', '));
 if(!COLOUR.test(card.color))throw new Error('The colour must look like #8fd6c2.');
 const why=problem(card);if(why)throw new Error({'error.name':'The name must be 1 to 24 characters.','error.link':'The web address must start with http:// or https://.','error.target':'The path must start with a drive letter, such as C:\\.'}[why]||'The card is not valid (id: a-z, 0-9 and -, at most 60; note: at most 40 characters).');
 if(kind==='file'&&!fs.existsSync(target))throw new Error('Nothing is at '+target+'.');
 return card;
}
function main(argv){
 const o=parse(argv);
 if(o.help)return{ok:true,usage:USAGE};
 if(o.icons)return{ok:true,icons:names};
 const profile=profileOf(o.data);
 if(o.list){const saved=readJson(path.join(profile,'cards.json'));return{ok:true,profile,cards:(saved?.cards||[]).map(({id,name,kind,target,hidden})=>({id,name,kind,target,...(hidden?{hidden}:{})}))};}
 const card=build(o),file=path.join(inboxOf(profile),card.id+'.json');
 writeJson(file,card);
 return{ok:true,id:card.id,card,inbox:file,note:'ORIN adds it within a few seconds if it is running, otherwise when it starts. If it is refused, the file is renamed to .refused.'};
}
if(require.main===module){
 try{console.log(JSON.stringify(main(process.argv.slice(2))));}
 catch(error){console.log(JSON.stringify({ok:false,error:error.message,usage:USAGE}));process.exitCode=1;}
}
module.exports={main,build,parse,guessIcon,slug};
