'use strict';
// The words come with the address of the page; they are only ever shown as text.
for(const [name,value]of new URLSearchParams(location.search)){const el=document.getElementById(name);if(el)el.textContent=value;}
