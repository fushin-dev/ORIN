'use strict';
// The words come with the address of the page; they are only ever shown as text.
const words=new URLSearchParams(location.search);
for(const name of ['title','body'])document.getElementById(name).textContent=words.get(name)||'';
if(words.get('error')==='1'){document.querySelector('section').classList.add('error');document.querySelector('.notice-icon').textContent='!';}
