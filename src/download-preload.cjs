'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const call=(name,...args)=>ipcRenderer.invoke('orin:download-'+name,...args);
const hear=channel=>callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on(channel,listener);return()=>ipcRenderer.removeListener(channel,listener);};
contextBridge.exposeInMainWorld('orinDownloads',Object.freeze({
 state:()=>call('state'),start:({url,kind})=>call('start',{url,kind}),cancel:()=>call('cancel'),
 openFolder:()=>call('open-folder'),openTools:()=>call('open-tools'),toolPage:name=>call('tool-page',name),showFile:()=>call('show-file'),
 editOpen:id=>call('edit-open',id),editFrame:({time,png})=>call('edit-frame',{time,png}),editExport:({plan,mode})=>call('edit-export',{plan,mode}),
 editCancel:()=>call('edit-cancel'),editShowFile:()=>call('edit-show-file'),
 mode:mode=>call('mode',mode),height:value=>call('height',value),hide:()=>call('hide'),
 onOpened:hear('orin:download-opened'),onChanged:hear('orin:download-changed')
}));
