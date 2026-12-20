'use strict';
// One way for every dialog: it keeps the focus, closes with Escape, its close buttons or a press beside it, and gives the focus back.
(()=>{
 const shell=document.querySelector('.app-shell');
 window.OrinDialog=function dialog(overlay,{onClose=()=>{}}={}){
  const box=overlay.querySelector('[role="dialog"]');let before=null;
  const reachable=()=>[...box.querySelectorAll('button,input,select,textarea')].filter(el=>!el.disabled&&el.checkVisibility());
  function open(first){before=document.activeElement;overlay.hidden=false;shell.inert=true;(first||reachable()[0])?.focus();}
  function close(){if(overlay.hidden)return;overlay.hidden=true;shell.inert=false;onClose();before?.focus?.();}
  overlay.addEventListener('pointerdown',event=>{if(event.target===overlay)close();});
  overlay.addEventListener('click',event=>{if(event.target.closest('[data-close]'))close();});
  overlay.addEventListener('keydown',event=>{
   if(event.defaultPrevented)return;if(event.key==='Escape'){event.preventDefault();close();return;}if(event.key!=='Tab')return;
   const all=reachable(),edge=event.shiftKey?all[0]:all.at(-1);if(document.activeElement===edge){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus();}
  });
  return Object.freeze({open,close,isOpen:()=>!overlay.hidden});
 };
})();
