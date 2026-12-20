'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const ask=name=>(...args)=>ipcRenderer.invoke('orin:'+name,...args);
const hear=name=>callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on('orin:'+name,listener);return()=>ipcRenderer.removeListener('orin:'+name,listener);};
contextBridge.exposeInMainWorld('orinHost',Object.freeze({
 getCards:ask('cards'),saveCard:ask('card-save'),removeCard:ask('card-remove'),hideCard:ask('card-hide'),openCard:ask('card-open'),pickTarget:ask('pick-target'),
 getSettings:ask('settings'),setSetting:ask('setting-set'),setKey:ask('key-set'),captureKeys:ask('key-capture'),
 openShelf:ask('open-shelf'),openDownloads:ask('open-downloads'),getShortcuts:ask('shortcuts'),saveShortcuts:ask('shortcuts-save'),
 getUpdate:ask('update'),checkUpdate:ask('update-check'),installUpdate:ask('update-install'),windowControl:ask('window'),
 onSettings:hear('settings-changed'),onUpdate:hear('update-changed'),onResetIcons:hear('reset-icons'),onShortcuts:hear('shortcuts-changed')
}));
