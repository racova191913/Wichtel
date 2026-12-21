"use strict";
const $ = s => document.querySelector(s);
const PALETTE = [
  {body:"#c0392b", hat:"#1e8449", scarf:"#f4d03f", hair:"#5b3a1e", skin:"#f5cba7"},
  {body:"#2471a3", hat:"#c0392b", scarf:"#ecf0f1", hair:"#2c1e14", skin:"#e8b48c"},
  {body:"#7d3c98", hat:"#f39c12", scarf:"#48c9b0", hair:"#d4a24c", skin:"#f8d5b8"},
  {body:"#1e8449", hat:"#c0392b", scarf:"#fdfefe", hair:"#8e4b23", skin:"#f0c09a"},
  {body:"#d35400", hat:"#2e4053", scarf:"#f7dc6f", hair:"#3b2a20", skin:"#e5a97f"},
  {body:"#117a65", hat:"#e74c3c", scarf:"#f5b7b1", hair:"#a04000", skin:"#f6d0b1"},
  {body:"#b03a2e", hat:"#f4f6f7", scarf:"#27ae60", hair:"#1b1b1b", skin:"#d9a07a"},
  {body:"#5d6d7e", hat:"#e67e22", scarf:"#c0392b", hair:"#c49a6c", skin:"#f3c6a5"},
  {body:"#884ea0", hat:"#27ae60", scarf:"#f8c471", hair:"#4a2c17", skin:"#eab38f"},
  {body:"#2e86c1", hat:"#f1c40f", scarf:"#e74c3c", hair:"#6e2c00", skin:"#f5cba7"},
  {body:"#cb4335", hat:"#1a5276", scarf:"#fad7a0", hair:"#e3c16f", skin:"#f8d9c0"},
  {body:"#229954", hat:"#922b21", scarf:"#fef9e7", hair:"#2c2c2c", skin:"#c98b62"}
];
const colorOf = i => PALETTE[i % PALETTE.length];

function b64u(bytes){let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64u(str){str=str.replace(/-/g,"+").replace(/_/g,"/");while(str.length%4)str+="=";const s=atob(str);return Uint8Array.from(s,c=>c.charCodeAt(0));}

/* Each link carries its own random key, IV and the AES-GCM ciphertext.
   Everything sits in the URL fragment (#...), which browsers never send to a server. */
async function seal(obj){
  const key = crypto.getRandomValues(new Uint8Array(16));
  const iv  = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv}, k, new TextEncoder().encode(JSON.stringify(obj))));
  const all = new Uint8Array(28 + ct.length); all.set(key,0); all.set(iv,16); all.set(ct,28);
  return b64u(all);
}
async function unseal(token){
  const all = unb64u(token);
  if (all.length < 45) throw new Error("short");
  const k = await crypto.subtle.importKey("raw", all.slice(0,16), "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv: all.slice(16,28)}, k, all.slice(28));
  return JSON.parse(new TextDecoder().decode(pt));
}

function randInt(max){ // unbiased crypto random in [0,max)
  const lim = Math.floor(0x100000000 / max) * max, buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
  return buf[0] % max;
}

