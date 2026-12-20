'use strict';
// The symbols a card can wear: line drawings on a 32 x 32 field. Add one here and it appears in the card editor.
(()=>{
 const drawings=Object.freeze({
  rocket:'<path d="M16 3c6 4 8 10 6 18h-12c-2-8 0-14 6-18zM10 21l-4 5h6m10-5 4 5h-6"/><circle cx="16" cy="12" r="2"/>',
  code:'<path d="m11 9-7 7 7 7m10-14 7 7-7 7M18 6l-4 20"/>',
  music:'<path d="M12 24V6l14-3v18"/><circle cx="8.5" cy="24" r="3.500"/><circle cx="22.500" cy="21" r="3.500"/>',
  globe:'<circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c4 4 5 8 5 12s-1 8-5 12c-4-4-5-8-5-12s1-8 5-12z"/>',
  cube:'<path d="m16 3 12 6v14l-12 6-12-6V9zM4 9l12 6 12-6M16 15v14"/>',
  mic:'<rect x="11" y="3" width="10" height="17" rx="5"/><path d="M6 15a10 10 0 0 0 20 0M16 25v4m-5 0h10"/>',
  book:'<path d="M5 6c4-2 8-2 11 1v20c-3-3-7-3-11-1zM27 6c-4-2-8-2-11 1v20c3-3 7-3 11-1z"/>',
  gamepad:'<path d="M9 10h14a6 6 0 0 1 6 6l1 6a3 3 0 0 1-5 2l-4-4H11l-4 4a3 3 0 0 1-5-2l1-6a6 6 0 0 1 6-6zM10 14v6m-3-3h6"/><circle cx="21" cy="15" r="1"/><circle cx="24" cy="18" r="1"/>',
  spark:'<path d="M16 3v6m0 14v6M3 16h6m14 0h6M7 7l4 4m10 10 4 4M7 25l4-4m10-10 4-4"/>',
  shield:'<path d="M16 3 27 7v8c0 7-5 12-11 14C10 27 5 22 5 15V7z"/><path d="m11 16 4 4 7-8"/>',
  folder:'<path d="M4 25V7h9l3 4h12v14z"/><path d="M4 16h24"/>',
  camera:'<path d="M4 10h6l2.500-4h7L22 10h6v16H4z"/><circle cx="16" cy="17.500" r="5"/>',
  calendar:'<rect x="5" y="7" width="22" height="20" rx="3"/><path d="M5 13h22M11 4v5m10-5v5M11 18h2m6 0h2m-10 4h2"/>',
  cloud:'<path d="M10 24a6 6 0 0 1-.5-12 8 8 0 0 1 15 2.500A5 5 0 0 1 23 24z"/>',
  leaf:'<path d="M6 26C5 13 13 5 27 5c1 14-7 22-19 19M6 27c3-7 8-11 14-15"/>',
  pin:'<path d="M16 29c-6-8-9-12-9-17a9 9 0 0 1 18 0c0 5-3 9-9 17z"/><circle cx="16" cy="12" r="3.500"/>',
  mail:'<rect x="4" y="7" width="24" height="18" rx="2.500"/><path d="m5 9 11 9L27 9"/>',
  palette:'<path d="M16 4a12 12 0 1 0 0 24c3 0 3-2 2-4s1-4 4-4h3c2 0 3-2 3-4 0-7-5-12-12-12z"/><circle cx="11" cy="12" r="1"/><circle cx="18" cy="9.500" r="1"/><circle cx="9.500" cy="18.500" r="1"/>',
  terminal:'<rect x="4" y="6" width="24" height="20" rx="3"/><path d="m9 12 5 4-5 4m8 1h6"/>',
  clock:'<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/>',
  heart:'<path d="M16 27C7 20 4 16 4 11.500A6.500 6.500 0 0 1 16 8a6.500 6.500 0 0 1 12 3.500C28 16 25 20 16 27z"/>',
  sums:'<rect x="7" y="4" width="18" height="24" rx="2.500"/><path d="M11 9h10M11 15h1m4 0h1m4 0h0M11 19h1m4 0h1m4 0h0M11 23h1m4 0h5"/>'
 });
 const COLOUR=/^#[0-9a-fA-F]{6}$/,DEFAULT_COLOUR='#8fd6c2',names=Object.freeze(Object.keys(drawings));
 const iconOf=card=>drawings[Object.hasOwn(drawings,card.icon)?card.icon:'cube'],colorOf=card=>COLOUR.test(card.color)?card.color:DEFAULT_COLOUR;
 const api=Object.freeze({names,iconOf,colorOf,COLOUR});
 if(typeof module==='object'&&module.exports)module.exports=api;else window.OrinIcons=api;
})();
