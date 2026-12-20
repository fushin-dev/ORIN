'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const call=(name,...args)=>ipcRenderer.invoke('orin:shelf-'+name,...args);
const hear=channel=>callback=>{const listener=(_event,value)=>callback(value);ipcRenderer.on(channel,listener);return()=>ipcRenderer.removeListener(channel,listener);};
contextBridge.exposeInMainWorld('orinShelf',Object.freeze({
 state:()=>call('state'),thumb:id=>call('thumb',id),image:id=>call('image',id),
 crop:(id,rect)=>call('crop',id,{x:rect.x,y:rect.y,width:rect.width,height:rect.height}),
 copy:id=>call('copy',id),open:id=>call('open',id),reveal:id=>call('reveal',id),text:id=>call('text',id),
 removeText:id=>call('remove-text',id),clearTexts:()=>call('clear-texts'),mode:mode=>call('mode',mode),hide:()=>call('hide'),
 drag:ids=>ipcRenderer.send('orin:shelf-drag',ids),
 onOpened:hear('orin:shelf-opened'),onChanged:hear('orin:shelf-changed')
}));
