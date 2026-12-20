'use strict';
// The choices of the person, in one file. What is missing or has the wrong type falls back to the default.
const {readJson,writeJson}=require('./store.cjs');
const DEFAULTS=Object.freeze({fullscreen:false,trayOnly:false,muted:false,autoUpdate:true,lang:'auto',keys:Object.freeze({})});
const fits=(name,value)=>name==='keys'?!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.values(value).every(v=>typeof v==='string'):typeof value===typeof DEFAULTS[name];
class Settings{
 constructor({file,onLog=()=>{}}){
  Object.assign(this,{file,onLog,locked:false});const saved=readJson(file,(error,aside)=>{this.locked=!aside;onLog('Settings could not be read: '+error.message);})||{};
  this.values=Object.fromEntries(Object.entries(DEFAULTS).map(([name,usual])=>[name,fits(name,saved[name])?saved[name]:usual]));
 }
 get(name){return this.values[name];}
 /** Takes effect even when it cannot be written. */
 set(name,value){
  if(!Object.hasOwn(DEFAULTS,name)||!fits(name,value))throw new TypeError('Unknown setting or wrong value: '+name);
  this.values={...this.values,[name]:value};if(!this.locked)try{writeJson(this.file,this.values);}catch(error){this.onLog('Settings could not be saved: '+error.message);}
  return value;
 }
}
module.exports={Settings,DEFAULTS};
