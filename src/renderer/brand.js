'use strict';
// The only place the visible name lives.
(()=>{
 const brand=Object.freeze({app:'ORIN'});
 if(typeof module==='object'&&module.exports)module.exports=brand;else window.OrinBrand=brand;
})();
