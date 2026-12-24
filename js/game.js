"use strict";
/* =========================================================
   Wichtelhaus: top-down pixel game.
   Each player walks around the living room, solves the six
   tasks at their stations and can then pull their lot.
   ========================================================= */

const TASKS = [
  {id:"schach",   name:"Schach",       icon:"♟️"},
  {id:"neuro",    name:"Neuroscience", icon:"🧠"},
  {id:"mathe",    name:"Mathematik",   icon:"➗"},
  {id:"fotos",    name:"Fotokollage",  icon:"🖼️"},
  {id:"fussball", name:"Fußball",      icon:"⚽"},
  {id:"reisen",   name:"Reisen",       icon:"✈️"}
];
const TASK = Object.fromEntries(TASKS.map(t => [t.id, t]));

/* ---------- map ---------- */
const T = 16, MW = 24, MH = 16;
const DIRS = [[0,1],[-1,0],[1,0],[0,-1]];          // 0 down, 1 left, 2 right, 3 up
const OBJECTS = [
  {id:"board",   x:5,  y:1, w:4, h:1, wall:true, say:null},
  {id:"fire",    x:10, y:1, w:4, h:2, say:"Das Kaminfeuer knistert gemütlich. 🔥"},
  {id:"mathe",   x:15, y:1, w:3, h:1, wall:true, task:"mathe"},
  {id:"fotos",   x:18, y:1, w:2, h:1, wall:true, task:"fotos"},
  {id:"win1",    x:2,  y:1, w:2, h:1, wall:true, say:"Draußen schneit es. ❄️"},
  {id:"win2",    x:21, y:1, w:2, h:1, wall:true, say:"Draußen schneit es. ❄️"},
  {id:"schach",  x:3,  y:4, w:2, h:2, task:"schach"},
  {id:"neuro",   x:3,  y:8, w:3, h:1, task:"neuro"},
  {id:"reisen",  x:3,  y:12, w:2, h:1, task:"reisen"},
  {id:"goal",    x:22, y:7, w:1, h:3, task:"fussball"},
  {id:"ball",    x:20, y:8, w:1, h:1, task:"fussball"},
  {id:"tree",    x:21, y:2, w:2, h:3, say:"Der Weihnachtsbaum funkelt in allen Farben. 🎄"},
  {id:"gifts",   x:20, y:4, w:1, h:1, say:"Geschenke! Aber die sind noch zu. 🎁"},
  {id:"mgift",   x:18, y:4, w:2, h:1, say:null},
  {id:"pot",     x:11, y:7, w:2, h:2},
  {id:"sofa",    x:16, y:12, w:4, h:1, say:"Ein weiches Sofa. Erst die Aufgaben, dann ausruhen!"},
  {id:"table",   x:17, y:10, w:2, h:1, say:"Ein Teller Plätzchen. Lecker! 🍪"},
  {id:"shelf",   x:1,  y:6, w:1, h:2, say:"Ein Regal voller Bücher und Brettspiele."},
  {id:"plant1",  x:1,  y:2, w:1, h:1, say:"Eine Zimmerpflanze."},
  {id:"plant2",  x:22, y:14, w:1, h:1, say:"Eine Zimmerpflanze."}
];
const SPAWNS = [[7,13],[9,14],[14,14],[16,13],[11,12],[5,14],[18,14],[20,12],[9,11],[14,11],[6,10],[19,6]];

function objAt(x, y){ return OBJECTS.find(o => x >= o.x && x < o.x+o.w && y >= o.y && y < o.y+o.h); }
function solid(x, y){
  if (x <= 0 || y <= 1 || x >= MW-1 || y >= MH-1) return true;
  const o = objAt(x, y); return !!o && !o.wall;
}

/* ---------- pixel helpers ---------- */
function R(c, x, y, w, h, col){ c.fillStyle = col; c.fillRect(x, y, w, h); }
function seeded(s){ return () => (s = (s*16807) % 2147483647) / 2147483647; }

/* ---------- character sprites (16x20, outlined) ---------- */
function makeSprite(col, dir, frame){
  const cv = document.createElement("canvas"); cv.width = 18; cv.height = 22;
  const c = cv.getContext("2d"); c.translate(1,1);
  const dark = shadeHex(col.body, -40), pants = "#3b3550", shoe = "#2a1c14";
  const side = dir === 1 || dir === 2;
  // legs (walking frames 1 & 2 shift legs)
  const lA = frame === 1 ? -1 : 0, lB = frame === 2 ? -1 : 0;
  if (side){
    R(c, 6, 15, 4, 3 + (frame ? 0 : 0), pants);
    if (frame === 1){ R(c, 4, 16, 3, 2, pants); R(c, 3, 18, 4, 1, shoe); R(c, 8, 16, 3, 2, pants); R(c, 9, 18, 3, 1, shoe); }
    else if (frame === 2){ R(c, 5, 16, 3, 2, pants); R(c, 4, 18, 4, 1, shoe); R(c, 8, 16, 3, 2, pants); R(c, 8, 18, 4, 1, shoe); }
    else { R(c, 6, 16, 4, 2, pants); R(c, 6, 18, 5, 1, shoe); }
  } else {
    R(c, 4, 15, 3, 3 + lA, pants); R(c, 9, 15, 3, 3 + lB, pants);
    R(c, 4, 18 + lA, 3, 1, shoe); R(c, 9, 18 + lB, 3, 1, shoe);
  }
  // body
  R(c, 3, 10, 10, 6, col.body);
  R(c, 3, 14, 10, 1, dark);
  // sweater pattern
  for (let k = 4; k < 12; k += 2) R(c, k, 12, 1, 1, "rgba(255,255,255,.8)");
  // arms
  if (side){ const ax = dir === 1 ? 9 : 5; R(c, ax, 11, 2, 4, dark); R(c, ax, 15, 2, 1, col.skin); }
  else { R(c, 2, 10, 2, 5, dark); R(c, 12, 10, 2, 5, dark); R(c, 2, 15, 2, 1, col.skin); R(c, 12, 15, 2, 1, col.skin); }
  // scarf
  R(c, 4, 9, 8, 2, col.scarf);
  if (dir === 0) R(c, 9, 11, 2, 3, col.scarf);
  if (dir === 3) R(c, 5, 11, 2, 3, col.scarf);
  // head
  R(c, 3, 3, 10, 7, col.hair);
  if (dir === 0){
    R(c, 4, 5, 8, 5, col.skin);
    R(c, 5, 6, 1, 2, "#24170f"); R(c, 10, 6, 1, 2, "#24170f");
    R(c, 4, 8, 1, 1, "#f19c94"); R(c, 11, 8, 1, 1, "#f19c94");
    R(c, 7, 8, 2, 1, "#a2503a");
  } else if (side){
    // drawn facing left, mirrored later for right
    R(c, 3, 5, 7, 5, col.skin); R(c, 2, 7, 1, 1, col.skin);
    R(c, 4, 6, 1, 2, "#24170f"); R(c, 4, 8, 1, 1, "#f19c94");
  } else {
    R(c, 4, 8, 8, 2, col.hair);
  }
  // beanie with pompom
  R(c, 3, 1, 10, 3, col.hat); R(c, 4, 0, 8, 1, col.hat);
  R(c, 2, 4, 12, 1, "#f6f1e7");
  if (side) R(c, dir === 1 ? 11 : 11, -1, 3, 3, "#ffffff"); else R(c, 7, -1, 2, 2, "#ffffff");
  // mirror for right
  let out = cv;
  if (dir === 2){
    const m = document.createElement("canvas"); m.width = 18; m.height = 22;
    const mc = m.getContext("2d"); mc.translate(18, 0); mc.scale(-1, 1); mc.drawImage(cv, 0, 0); out = m;
  }
  return outline(out);
}
function outline(src){
  const w = src.width, h = src.height, c = src.getContext("2d");
  const d = c.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a);
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y*w + x)*4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    if (op(x, y)) continue;
    if (op(x-1,y) || op(x+1,y) || op(x,y-1) || op(x,y+1)){ const i = (y*w + x)*4; o[i]=36; o[i+1]=24; o[i+2]=18; o[i+3]=255; }
  }
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  out.getContext("2d").putImageData(new ImageData(o, w, h), 0, 0);
  return out;
}
function shadeHex(hex, amt){
  const v = parseInt(hex.slice(1), 16), f = x => Math.max(0, Math.min(255, x + amt));
  return "#" + [f(v>>16), f((v>>8)&255), f(v&255)].map(n => n.toString(16).padStart(2, "0")).join("");
}

/* ---------- static room ---------- */
function paintRoom(names){
  const cv = document.createElement("canvas"); cv.width = MW*T; cv.height = MH*T;
  const c = cv.getContext("2d"); const rnd = seeded(11);
  // floor planks
  for (let y = 2*T; y < (MH-1)*T; y += 4){
    const row = y/4;
    R(c, T, y, (MW-2)*T, 4, row % 2 ? "#c48f52" : "#bb8649");
    R(c, T, y+3, (MW-2)*T, 1, "#99663a");
    for (let x = T + ((row*23) % 32); x < (MW-1)*T; x += 32) R(c, x, y, 1, 3, "#99663a");
  }
  for (let k = 0; k < 40; k++) R(c, T + Math.floor(rnd()*(MW-2)*T), 2*T + Math.floor(rnd()*(MH-3)*T), 2, 1, "#a8743f");
  // rug
  const rx = 7*T, ry = 6*T, rw = 10*T, rh = 5*T;
  R(c, rx, ry, rw, rh, "#a3262c"); R(c, rx+3, ry+3, rw-6, rh-6, "#f2c14e"); R(c, rx+5, ry+5, rw-10, rh-10, "#a3262c");
  for (let x = rx+12; x < rx+rw-10; x += 12) for (let y = ry+12; y < ry+rh-10; y += 12){ R(c, x, y-1, 1, 3, "#e8b04a"); R(c, x-1, y, 3, 1, "#e8b04a"); }
  for (let x = rx; x < rx+rw; x += 3){ R(c, x, ry-2, 1, 2, "#f2c14e"); R(c, x, ry+rh, 1, 2, "#f2c14e"); }
  // doormat
  R(c, 11*T, 14*T+4, 2*T, 12, "#6b4a2e"); R(c, 11*T+2, 14*T+6, 2*T-4, 8, "#8a6a44");
  // walls
  R(c, 0, 0, MW*T, T, "#4a2c20"); R(c, 0, T-2, MW*T, 2, "#3a2018");
  for (let x = 0; x < MW*T; x += 8) R(c, x, 3, 6, 1, "#5c3828");
  R(c, T, T, (MW-2)*T, T, "#e6cfa6");
  for (let x = T; x < (MW-1)*T; x += 6) R(c, x, T, 2, T, "#dbbf90");
  R(c, T, 2*T-3, (MW-2)*T, 3, "#6b3f2c");
  R(c, 0, T, T, MH*T, "#4a2c20"); R(c, T-2, T, 2, (MH-1)*T, "#6b3f2c");
  R(c, (MW-1)*T, T, T, MH*T, "#4a2c20"); R(c, (MW-1)*T, T, 2, (MH-1)*T, "#6b3f2c");
  R(c, 0, (MH-1)*T, MW*T, T, "#4a2c20"); R(c, T, (MH-1)*T, (MW-2)*T, 2, "#6b3f2c");
  R(c, 11*T, (MH-1)*T, 2*T, T, "#7a4a2a"); R(c, 11*T+2, (MH-1)*T+2, 2*T-4, T-2, "#8d5a34"); R(c, 12*T+8, (MH-1)*T+7, 2, 2, "#f2c14e");
  // windows
  for (const wx of [2, 21]){
    const x = wx*T, y = T;
    R(c, x+1, y+1, 2*T-2, T-3, "#f4efe6"); R(c, x+3, y+2, 2*T-6, T-6, "#1d3557");
    R(c, x+3, y+T-7, 2*T-6, 3, "#e9f1fa"); R(c, x+T-1, y+2, 2, T-6, "#f4efe6");
    for (let k = 0; k < 6; k++) R(c, x+4 + Math.floor(rnd()*(2*T-8)), y+3 + Math.floor(rnd()*6), 1, 1, "#ffffff");
    if (wx === 2) R(c, x+22, y+3, 3, 3, "#fdf3c4");
  }
  // progress board frame (contents drawn live)
  R(c, 5*T, T+1, 4*T, T-3, "#7a4a2a"); R(c, 5*T+2, T+3, 4*T-4, T-7, "#c99a62");
  // chalkboard (mathe)
  R(c, 15*T, T+1, 3*T, T-3, "#7a4a2a"); R(c, 15*T+2, T+3, 3*T-4, T-8, "#2f5d46");
  const chalk = (x, y, w, h) => R(c, 15*T + x, T + y, w, h, "#e8f0ea");
  chalk(5,6,3,1); chalk(6,5,1,3); chalk(10,6,3,1); chalk(14,5,1,1); chalk(14,7,1,1); chalk(17,6,1,1);
  chalk(22,5,3,1); chalk(22,7,3,1); chalk(29,4,4,1); chalk(32,5,1,1); chalk(31,6,1,1); chalk(31,8,1,1);
  R(c, 15*T+2, 2*T-5, 3*T-4, 2, "#a07040");
  // photo wall (fotos)
  const pcols = ["#e76f51","#2a9d8f","#e9c46a","#8ab17d","#7b6bd1","#f4a261"];
  [[2,2,9,7],[13,3,7,6],[22,2,8,8],[3,10,6,0],[12,10,0,0]].forEach(([px,py,w,h],k) => {
    if (!w) return; const x = 18*T + px, y = T + py;
    R(c, x-1, y-1, w+2, h+2, "#f7f1e3"); R(c, x, y, w, h, pcols[k % pcols.length]); R(c, x+1, y+h-3, w-2, 2, "rgba(0,0,0,.2)");
  });
  // fireplace
  const fx = 10*T, fy = T;
  R(c, fx, fy, 4*T, 2*T, "#8f8a85");
  for (let y = fy; y < fy+2*T; y += 4) for (let x = fx + ((y/4)%2)*4; x < fx+4*T; x += 8) R(c, x, y, 1, 4, "#77726d");
  for (let y = fy; y < fy+2*T; y += 4) R(c, fx, y, 4*T, 1, "#77726d");
  R(c, fx-2, fy+10, 4*T+4, 4, "#e8dccb");
  R(c, fx+16, fy+16, 2*T, T, "#1c0f0a");
  // stockings
  names.slice(0, 7).forEach((_, i) => {
    const col = colorOf(i), x = fx + 4 + i*8;
    R(c, x, fy+14, 5, 2, "#fffdf6"); R(c, x, fy+16, 5, 5, col.body); R(c, x-2, fy+20, 4, 2, col.body);
  });
  // chess table
  { const x = 3*T, y = 4*T;
    R(c, x+1, y+2, 2*T-2, 2*T-6, "#7a4a2a"); R(c, x+3, y+4, 2*T-6, 2*T-12, "#9a6236");
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) R(c, x+4 + i*4, y+5 + j*3.6, 4, 4, (i+j)%2 ? "#3b2a20" : "#f0e2c4");
    R(c, x+3, y+2*T-6, 3, 6, "#5a3420"); R(c, x+2*T-6, y+2*T-6, 3, 6, "#5a3420");
    R(c, x+9, y+6, 2, 3, "#ffffff"); R(c, x+21, y+20, 2, 3, "#111111"); R(c, x+13, y+16, 2, 3, "#ffffff");
  }
  // neuro desk with brain
  { const x = 3*T, y = 8*T;
    R(c, x, y+2, 3*T, T-4, "#6e4426"); R(c, x+1, y+3, 3*T-2, 4, "#8a5a33"); R(c, x+2, y+T-3, 3, 3, "#4a2c1a"); R(c, x+3*T-5, y+T-3, 3, 3, "#4a2c1a");
    // brain
    R(c, x+18, y-3, 13, 8, "#f2a0b4"); R(c, x+17, y-1, 15, 5, "#f2a0b4"); R(c, x+19, y-4, 11, 1, "#f2a0b4");
    R(c, x+24, y-4, 1, 9, "#d9708c"); R(c, x+20, y-1, 3, 1, "#d9708c"); R(c, x+27, y+1, 3, 1, "#d9708c"); R(c, x+21, y+2, 2, 1, "#d9708c");
    R(c, x+22, y+5, 5, 2, "#9a9a9a");
    // books + lamp
    R(c, x+4, y, 8, 2, "#2a9d8f"); R(c, x+4, y-2, 8, 2, "#e76f51"); R(c, x+5, y-4, 7, 2, "#e9c46a");
    R(c, x+38, y-6, 2, 9, "#333"); R(c, x+35, y-9, 8, 4, "#f2c14e");
  }
  // reisen: globe + suitcase
  { const x = 3*T, y = 12*T;
    R(c, x+6, y+10, 4, 6, "#6e4426"); R(c, x+3, y+14, 10, 2, "#4a2c1a");
    R(c, x+2, y-2, 12, 12, "#2b7bb9"); R(c, x+1, y, 14, 8, "#2b7bb9"); R(c, x+4, y-3, 8, 1, "#2b7bb9");
    R(c, x+4, y+1, 4, 3, "#58b368"); R(c, x+9, y+3, 3, 4, "#58b368"); R(c, x+5, y+6, 2, 2, "#58b368");
    R(c, x+T+1, y+3, 14, 11, "#8b5a2b"); R(c, x+T+1, y+3, 14, 2, "#6e4426"); R(c, x+T+6, y, 4, 3, "#4a2c1a");
    R(c, x+T+3, y+7, 4, 3, "#e9c46a"); R(c, x+T+9, y+9, 4, 3, "#e76f51");
  }
  // football goal + ball
  { const x = 22*T, y = 7*T;
    R(c, x+2, y, 2, 3*T, "#ffffff"); R(c, x+2, y, 12, 2, "#ffffff"); R(c, x+2, y+3*T-2, 12, 2, "#ffffff");
    for (let k = 0; k < 3*T; k += 4) R(c, x+4, y+k, 10, 1, "rgba(255,255,255,.5)");
    for (let k = 4; k < 14; k += 4) R(c, x+k, y, 1, 3*T, "rgba(255,255,255,.5)");
    const bx = 20*T + 4, by = 8*T + 4;
    R(c, bx+1, by, 6, 8, "#ffffff"); R(c, bx, by+1, 8, 6, "#ffffff"); R(c, bx+3, by+3, 2, 2, "#222"); R(c, bx+1, by+1, 1, 1, "#222"); R(c, bx+6, by+6, 1, 1, "#222");
  }
  // tree
  { const x = 21*T, y = 2*T;
    R(c, x+13, y+3*T-8, 6, 8, "#5a3a22"); R(c, x+10, y+3*T-4, 12, 4, "#b3262d");
    const tiers = [[y+38,30],[y+26,24],[y+14,17],[y+4,9]];
    tiers.forEach(([ty,half]) => { for (let k = 0; k < 12; k++){ const w = Math.round(half*(k/12)); R(c, x+16-w, ty+k-12+12, 2*w, 1, k%3 ? "#1f6b40" : "#245c3a"); } });
  }
  // gifts
  R(c, 20*T+2, 4*T+6, 8, 8, "#d9434a"); R(c, 20*T+5, 4*T+6, 2, 8, "#f2c14e"); R(c, 20*T+9, 4*T+9, 6, 6, "#2471a3"); R(c, 20*T+11, 4*T+9, 2, 6, "#ffffff");
  // das besondere Geschenk (für genau eine Person): großes goldenes Paket mit roter Schleife
  { const x = 18*T + 1, y = 4*T - 8;
    R(c, x+3, y+27, 28, 3, "rgba(0,0,0,.25)");
    R(c, x, y+9, 30, 19, "#2b1d14"); R(c, x+1, y+10, 28, 17, "#f2c14e"); R(c, x+1, y+10, 28, 3, "#ffe08a"); R(c, x+1, y+24, 28, 3, "#c98f1b");
    R(c, x+13, y+10, 4, 17, "#d62839"); R(c, x+14, y+10, 1, 17, "#ff6b78");
    R(c, x-2, y+5, 34, 6, "#2b1d14"); R(c, x-1, y+6, 32, 4, "#f7cf5e"); R(c, x+13, y+6, 4, 4, "#d62839");
    R(c, x+5, y-1, 9, 8, "#2b1d14"); R(c, x+6, y, 7, 6, "#d62839"); R(c, x+8, y+2, 3, 3, "#a31d2b");
    R(c, x+16, y-1, 9, 8, "#2b1d14"); R(c, x+17, y, 7, 6, "#d62839"); R(c, x+19, y+2, 3, 3, "#a31d2b");
    R(c, x+13, y+2, 4, 5, "#2b1d14"); R(c, x+14, y+3, 2, 3, "#ff6b78");
  }
  // sofa (seen from behind-ish, facing up)
  { const x = 16*T, y = 12*T;
    R(c, x, y, 4*T, T, "#2c5f7c"); R(c, x+4, y+2, 4*T-8, 7, "#3c7598"); R(c, x, y+10, 4*T, 6, "#24506a");
    R(c, x, y, 5, T, "#24506a"); R(c, x+4*T-5, y, 5, T, "#24506a");
    R(c, x+10, y+3, 8, 5, "#f2c14e"); R(c, x+4*T-18, y+3, 8, 5, "#d9434a");
  }
  // coffee table with cookies
  { const x = 17*T, y = 10*T;
    R(c, x+1, y+3, 2*T-2, 10, "#6e4426"); R(c, x+2, y+4, 2*T-4, 3, "#8a5a33");
    R(c, x+10, y+5, 12, 4, "#f4f1ea"); R(c, x+12, y+5, 3, 2, "#c58b4e"); R(c, x+17, y+6, 3, 2, "#c58b4e");
  }
  // shelf
  { const x = T, y = 6*T;
    R(c, x+1, y, 12, 2*T, "#6e4426");
    for (let k = 0; k < 4; k++){ R(c, x+2, y+3 + k*7, 10, 1, "#4a2c1a"); for (let b = 0; b < 4; b++) R(c, x+3 + b*2, y+k*7 - 1 + 3 - 4, 2, 4, pcols[(k+b)%6]); }
  }
  // plants
  for (const [px,py] of [[1,2],[22,14]]){ const x = px*T, y = py*T;
    R(c, x+4, y+9, 8, 6, "#b5651d"); R(c, x+3, y+8, 10, 2, "#8b4513");
    R(c, x+6, y+1, 4, 8, "#2e8b57"); R(c, x+2, y+3, 5, 4, "#3cb371"); R(c, x+9, y+2, 5, 5, "#3cb371");
  }
  return cv;
}

/* =========================================================
   Game
   ========================================================= */
async function initGame(token){
  const game = $("#game"); game.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  let data;
  try { data = await unseal(token); if (!Array.isArray(data.n) || typeof data.m !== "number") throw 0; }
  catch { $("#errorBox").classList.remove("hidden"); return; }

  const names = data.n.map(String), me = data.m, room = data.r || "solo";
  const target = data.t >= 0 ? names[data.t] : "den Weihnachtsmann 🎅";
  const demo = !!data.demo;
  if (demo) $("#testBadge").classList.remove("hidden");
  document.title = `Домик 2026 · ${names[me]} 🎄`;

  const boardEl = $("#board"), boardBody = $("#boardBody");

  /* ---------- canvas ---------- */
  const cv = $("#cv"), ctx = cv.getContext("2d");
  let W = 0, H = 0, DPR = 1, S = 3;
  function resize(){
    DPR = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
    S = Math.max(2, Math.floor(Math.min(W/(13*T), H/(10*T))));
  }
  addEventListener("resize", resize); resize();
  const roomImg = paintRoom(names);

  /* ---------- players ---------- */
  const sprites = names.map((_, i) => [0,1,2,3].map(d => [0,1,2].map(f => makeSprite(colorOf(i), d, f))));
  const local = loadLocal();
  const players = names.map((nm, i) => {
    const sp = SPAWNS[i % SPAWNS.length];
    return {i, name:nm, x:sp[0], y:sp[1], px:sp[0], py:sp[1], d:0, on:false, joined:false, done:{}, drawn:false, moving:false, anim:0, say:"", hand:-1, hold:-1, req:null, ack:null, prevX:sp[0], prevY:sp[1]};
  });
  const P = players[me];
  if (local.pos){ P.x = P.px = local.pos[0]; P.y = P.py = local.pos[1]; P.d = local.pos[2] || 0; }
  P.done = {...(local.done || {})}; P.drawn = !!local.drawn; P.on = true; P.joined = true;
  let step = null;                                  // {fx,fy,tx,ty,t}

  function loadLocal(){ try { return JSON.parse(localStorage.getItem(`wichtel-me:${room}:${me}`)) || {}; } catch { return {}; } }
  function saveLocal(){ try { localStorage.setItem(`wichtel-me:${room}:${me}`, JSON.stringify({pos:[P.x,P.y,P.d], done:P.done, drawn:P.drawn})); } catch {} }

  /* ---------- network ---------- */
  const net = await WichtelNet.connect(room, me);
  const doneCount = p => TASKS.filter(t => p.done && p.done[t.id]).length;
  let ready = false, firstSelf = true;
  const handled = new Set();
  net.onChange(all => {
    for (const p of players){
      const s = all["p" + p.i]; if (!s) continue;
      const num = v => typeof v === "number" ? v : -1;
      if (p === P){
        // progress: first union with what this browser remembers, afterwards the database wins
        const nd = s.done || {};
        const fresh = TASKS.filter(t => nd[t.id] && !P.done[t.id]);
        if (firstSelf){ for (const k in nd) if (nd[k]) P.done[k] = true; firstSelf = false; }
        else { P.done = Object.fromEntries(Object.entries(nd).filter(([, v]) => v)); }
        if (ready && fresh.length) toast(`🎁 Du hast „${fresh.map(t => t.name).join(", ")}“ geschenkt bekommen oder erledigt bekommen!`);
        if (s.drawn) P.drawn = true;
        P.hand = num(s.hand); P.hold = num(s.hold);
        P.say = typeof s.say === "string" ? s.say : "";
        continue;
      }
      p.joined = true; p.on = !!s.on;
      if (typeof s.x === "number"){ if (s.x !== p.x || s.y !== p.y){ p.prevX = p.x; p.prevY = p.y; } p.x = s.x; p.y = s.y; }
      if (typeof s.d === "number") p.d = s.d;
      if (Math.abs(p.px - p.x) + Math.abs(p.py - p.y) > 3){ p.px = p.x; p.py = p.y; }
      p.done = s.done || {}; p.drawn = !!s.drawn;
      p.say = typeof s.say === "string" ? s.say : ""; p.hand = num(s.hand); p.hold = num(s.hold);
      p.req = s.req || null; p.ack = s.ack || null;
    }
    renderBoard();
    if (ready) socialEvents();
  });
  const doneObj = {}; for (const k in P.done) if (P.done[k]) doneObj["done/" + k] = true;
  net.update({x:P.x, y:P.y, d:P.d, on:true, name:P.name, drawn:P.drawn, ...doneObj});
  const sendPos = () => { net.update({x:P.x, y:P.y, d:P.d}); saveLocal(); };

  const liveEl = $("#liveState");
  liveEl.textContent = net.mode === "live" ? "● Live" : demo ? "● Testmodus" : "● Allein";
  liveEl.className = "chip2 live " + (net.mode === "live" ? "on" : "off");
  if (net.failed) toast("Keine Live-Verbindung. Du spielst gerade allein, dein Fortschritt wird später übertragen.");

  /* ---------- HUD: progress board ---------- */
  $("#boardBtn").addEventListener("click", () => boardEl.classList.toggle("hidden"));
  $("#boardClose").addEventListener("click", () => boardEl.classList.add("hidden"));
  function renderBoard(){
    const esc = s => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    boardBody.innerHTML = players.map(p => {
      const col = colorOf(p.i), st = p === P ? "du" : !p.joined ? "noch nicht da" : p.on ? "online" : "offline";
      return `<div class="brow${p === P ? " me" : ""}">
        <span class="bdot" style="background:${col.body};box-shadow:inset 0 -5px 0 ${col.hat}"></span>
        <span class="bname">${esc(p.name)}<small class="${p.on || p === P ? "on" : ""}">${st}</small></span>
        <span class="btasks">${TASKS.map(t => `<span class="bt${p.done[t.id] ? " ok" : ""}" title="${t.name}">${t.icon}</span>`).join("")}</span>
        <span class="bgift" title="Los gezogen">${p.drawn ? "🎁" : ""}</span>
      </div>`;
    }).join("");
    $("#myCount").textContent = `${doneCount(P)}/6`;
  }
  renderBoard();

  /* ---------- dialog box ---------- */
  const dlg = $("#dialog"), dlgText = $("#dialogText");
  let dq = [], dShown = 0, dFull = "", dDone = null;
  function say(lines, then){ dq = [].concat(lines); dDone = then || null; nextLine(); }
  function nextLine(){
    if (!dq.length){ dlg.classList.add("hidden"); const f = dDone; dDone = null; f && f(); return; }
    dFull = dq.shift(); dShown = 0; dlg.classList.remove("hidden"); dlgText.textContent = "";
  }
  function dialogAdvance(){ if (dShown < dFull.length){ dShown = dFull.length; dlgText.textContent = dFull; } else nextLine(); }
  dlg.addEventListener("pointerdown", e => { e.preventDefault(); dialogAdvance(); });
  const dialogOpen = () => !dlg.classList.contains("hidden");

  function toast(msg){ const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.add("hidden"), 4500); }

  /* ---------- tasks ---------- */
  const modal = $("#task"), mBody = $("#taskBody");
  let modalCleanup = null;
  const modalOpen = () => !modal.classList.contains("hidden");
  function closeTask(){
    try { modalCleanup && modalCleanup(); } catch {}
    modalCleanup = null; mBody.innerHTML = ""; modal.classList.add("hidden");
  }
  $("#taskClose").addEventListener("click", closeTask);
  function openTask(id){
    const t = TASK[id], buddy = P.hand >= 0 ? players[P.hand] : null;
    const forSelf = !P.done[id], forBuddy = !!buddy && !(buddy.done && buddy.done[id]);
    if (!forSelf && !forBuddy){ say([`${t.icon} ${t.name}: Schon geschafft! ✓`]); return; }
    say([forSelf ? `${t.icon} Aufgabe: ${t.name}. Bereit?` : `${t.icon} ${t.name} für ${buddy.name} lösen. Bereit?`], () => {
      $("#taskTitle").textContent = `${t.icon} ${t.name}` + (forBuddy ? ` (auch für ${buddy.name})` : "");
      modal.classList.remove("hidden"); mBody.innerHTML = "";
      const box = document.createElement("div"); box.className = "taskbox"; mBody.appendChild(box);
      let won = false;
      const onWin = () => {
        if (won) return; won = true;
        const upd = {};
        if (!P.done[id]){ P.done[id] = true; upd["done/" + id] = true; }
        if (forBuddy && P.hand >= 0){ net.updateOther(P.hand, {["done/" + id]: true}); if (buddy.done) buddy.done[id] = true; }
        if (Object.keys(upd).length) net.update(upd);
        saveLocal(); renderBoard();
        const ok = document.createElement("div"); ok.className = "taskwin";
        ok.innerHTML = `<div class="big">Geschafft! ✓</div><button class="pbtn" id="taskOk">Weiter</button>`;
        mBody.appendChild(ok);
        ok.querySelector("#taskOk").addEventListener("click", () => {
          closeTask();
          const left = 6 - doneCount(P);
          say(forBuddy ? [`${t.name} ist für ${buddy.name} erledigt! 🤝`] : left ? [`Super, ${t.name} ist erledigt! Noch ${left} ${left === 1 ? "Aufgabe" : "Aufgaben"}.`]
                   : ["Alle 6 Aufgaben geschafft! 🎉", "Der Wichtel-Topf in der Mitte leuchtet jetzt für dich …"]);
        });
      };
      const impl = window.WichtelGames && window.WichtelGames[id];
      try {
        if (impl && typeof impl.start === "function"){
          const r = impl.start(box, onWin);
          if (typeof r === "function") modalCleanup = r; else if (r && typeof r.stop === "function") modalCleanup = () => r.stop();
        } else placeholder(box, t, onWin);
      } catch (e){ console.error(e); box.innerHTML = `<p class="tasknote">Diese Aufgabe hat gerade einen Fehler. Versuch es gleich nochmal.</p>`; }
    });
  }
  function openMyGift(){
    say(["Ein goldenes Geschenk mit roter Schleife … 🎁"], async () => {
      const ok = await WichtelGift.open(token, demo);
      if (!ok) say(["Auf dem Anhänger steht ein anderer Name. Das Geschenk ist nicht für dich. 🎁"]);
    });
  }
  function placeholder(box, t, onWin){
    box.innerHTML = `<p class="tasknote">Die Aufgabe „${t.name}“ wird gerade noch gebaut.</p><button class="pbtn">Als erledigt markieren (Platzhalter)</button>`;
    box.querySelector("button").addEventListener("click", onWin);
  }

  /* ---------- Social: Sprechblase, an die Hand nehmen, Aufgaben schenken ---------- */
  const chBox = $("#choice"), chText = $("#choiceText"), chBtns = $("#choiceBtns");
  const choiceOpen = () => !chBox.classList.contains("hidden");
  let choiceResolve = null;
  function choose(text, options){          // options: [label,...] -> index or -1
    return new Promise(res => {
      held.clear();
      chText.textContent = text; chBtns.innerHTML = "";
      options.forEach((label, i) => {
        const b = document.createElement("button"); b.className = "pbtn" + (/^(Nein|Abbrechen|Später)/.test(label) ? " gray" : "");
        b.textContent = label; b.addEventListener("click", () => close(i)); chBtns.appendChild(b);
      });
      const close = i => { chBox.classList.add("hidden"); choiceResolve = null; res(i); };
      choiceResolve = close; chBox.classList.remove("hidden");
    });
  }
  const playerAt = (x, y) => players.find(p => p !== P && p.joined && p.x === x && p.y === y);
  const nameOf = i => players[i] ? players[i].name : "?";

  async function playerMenu(q){
    if (P.hold >= 0){ toast("Du wirst gerade an der Hand geführt."); return; }
    const gifts = P.drawn ? [] : TASKS.filter(t => P.done[t.id] && !(q.done && q.done[t.id]));
    const opts = [], acts = [];
    if (P.hand < 0 && q.hold < 0 && q.hand < 0){ opts.push(`🤝 ${q.name} an die Hand nehmen`); acts.push("hand"); }
    if (gifts.length){ opts.push("🎁 Eine Aufgabe schenken"); acts.push("gift"); }
    if (P.hand === q.i){ opts.push(`${q.name} loslassen`); acts.push("release"); }
    if (!opts.length){ say([`${q.name} steht hier. Hallo! 👋`]); return; }
    opts.push("Abbrechen");
    const i = await choose(q.name, opts), a = acts[i];
    if (a === "hand"){
      const ts = Date.now(); net.update({req:{to:q.i, ts}});
      toast(`Frage an ${q.name} gesendet …`);
      setTimeout(() => { if (P.hand < 0) net.update({req:null}); }, 45000);
    } else if (a === "gift"){
      const j = await choose(`Welche Aufgabe schenkst du ${q.name}? Sie ist danach bei dir weg und du musst sie neu lösen.`, [...gifts.map(t => `${t.icon} ${t.name}`), "Abbrechen"]);
      if (j >= 0 && j < gifts.length){
        const g = gifts[j];
        net.updateOther(q.i, {["done/" + g.id]: true}); if (q.done) q.done[g.id] = true;
        delete P.done[g.id]; net.update({["done/" + g.id]: null}); saveLocal(); renderBoard();
        say([`Du hast ${q.name} „${g.name}“ geschenkt. 🎁`, "Die Aufgabe ist bei dir wieder offen."]);
      }
    } else if (a === "release") releaseHand();
  }
  function releaseHand(){
    if (P.hand >= 0){ net.updateOther(P.hand, {hold:null}); net.update({hand:null, req:null}); P.hand = -1; }
    if (P.hold >= 0){ net.updateOther(P.hold, {hand:null}); net.update({hold:null}); P.hold = -1; }
    updateHandBtn();
  }
  function updateHandBtn(){
    const b = $("#handBtn"); const on = P.hand >= 0 || P.hold >= 0;
    b.classList.toggle("hidden", !on);
    if (on) b.textContent = P.hand >= 0 ? `🤝 ${nameOf(P.hand)} loslassen` : `🤝 Von ${nameOf(P.hold)} lösen`;
  }
  $("#handBtn").addEventListener("click", releaseHand);

  let lastPrevHold = -1;
  function socialEvents(){
    // 1) someone asks to take me by the hand
    for (const p of players){
      if (p === P || !p.req || p.req.to !== me) continue;
      const key = `${p.i}:${p.req.ts}`;
      if (handled.has(key) || Date.now() - p.req.ts > 45000) continue;
      handled.add(key);
      if (P.hold >= 0 || P.hand >= 0){ net.update({ack:{to:p.i, ts:p.req.ts, ok:false}}); continue; }
      choose(`${p.name} möchte dich an die Hand nehmen und Aufgaben für dich lösen. Einverstanden?`, ["Ja, gern!", "Nein danke"]).then(i => {
        net.update({ack:{to:p.i, ts:p.req.ts, ok:i === 0}});
        if (i === 0){ P.hold = p.i; net.update({hold:p.i}); updateHandBtn(); toast(`Du folgst jetzt ${p.name}. Mit dem Knopf oben kannst du dich lösen.`); }
      });
    }
    // 2) answers to my request
    for (const p of players){
      if (p === P || !p.ack || p.ack.to !== me) continue;
      const key = `ack:${p.i}:${p.ack.ts}`;
      if (handled.has(key) || Date.now() - p.ack.ts > 60000) continue;
      handled.add(key);
      if (p.ack.ok){ net.update({hand:p.i, req:null}); P.hand = p.i; updateHandBtn(); toast(`${p.name} ist jetzt an deiner Hand. Löse eine Aufgabe, dann bekommt ${p.name} sie auch.`); }
      else { net.update({req:null}); toast(`${p.name} möchte gerade nicht an die Hand genommen werden.`); }
    }
    if (P.hold !== lastPrevHold){ lastPrevHold = P.hold; updateHandBtn(); }
    updateHandBtn();
  }

  // Sprechblase
  const chatBar = $("#chatBar"), chatIn = $("#chatIn");
  function openChat(){ held.clear(); chatBar.classList.remove("hidden"); chatIn.value = ""; chatIn.focus(); }
  $("#chatBtn").addEventListener("click", () => { if (chatBar.classList.contains("hidden")) openChat(); else { chatBar.classList.add("hidden"); chatIn.blur(); } });
  function sendSay(){ const txt = chatIn.value.trim().slice(0, 80); if (!txt){ chatBar.classList.add("hidden"); chatIn.blur(); return; } P.say = txt; net.update({say:txt, sayAt:Date.now()}); chatBar.classList.add("hidden"); chatIn.blur(); }
  function clearSay(){ P.say = ""; net.update({say:null}); chatIn.value = ""; }
  $("#chatSend").addEventListener("click", sendSay);
  $("#chatClear").addEventListener("click", () => { clearSay(); chatBar.classList.add("hidden"); });
  chatIn.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); sendSay(); } if (e.key === "Escape") chatBar.classList.add("hidden"); });
  let myBubble = null;                                // screen rect of the close button on my own bubble
  cv.addEventListener("pointerdown", e => {
    if (!myBubble || !P.say) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (Math.abs(x - myBubble.x) <= 16 && Math.abs(y - myBubble.y) <= 16) clearSay();
  });

  /* ---------- the pot ---------- */
  function potInteract(){
    if (P.drawn){ say(["Du hast dein Los schon gezogen. Hier ist es nochmal:"], showReveal); return; }
    const missing = TASKS.filter(t => !P.done[t.id]);
    if (missing.length){
      say(["Der Wichtel-Topf ist noch verschlossen. 🔒", `Dir fehlen noch: ${missing.map(t => t.icon + " " + t.name).join(", ")}.`]);
      return;
    }
    say(["Der Topf ist offen! Du greifst hinein …"], () => {
      P.drawn = true; net.update({drawn:true}); saveLocal(); renderBoard(); showReveal(); chime();
    });
  }
  function showReveal(){
    const r = $("#reveal"); r.classList.remove("hidden");
    r.innerHTML = `<div class="slip">
        <div class="pre">${demo ? "Test-Los" : "Du wichtelst für"}</div>
        <div class="name"></div>
        <div class="post">${demo ? "So sieht es für alle aus, sobald die echten Links verschickt sind." : "Psst … das bleibt unser Geheimnis! 🤫<br>Du kannst diesen Link jederzeit wieder öffnen."}</div>
        <button class="pbtn" id="closeReveal">Zurück ins Wohnzimmer</button>
      </div>`;
    r.querySelector(".name").textContent = target + (data.t >= 0 ? " 🎁" : "");
    $("#closeReveal").addEventListener("click", () => { r.classList.add("hidden"); r.innerHTML = ""; });
    burst();
  }
  const revealOpen = () => !$("#reveal").classList.contains("hidden") || !$("#gift").classList.contains("hidden");

  /* ---------- confetti & sound ---------- */
  const confetti = [];
  function burst(){
    const cols = ["#e74c3c","#f1c40f","#2ecc71","#3498db","#ffffff","#ff80ab"];
    for (let k = 0; k < 150; k++){
      const a = Math.random()*Math.PI*2, sp = 200 + Math.random()*500;
      confetti.push({x:W/2, y:H*0.42, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp - 250, r:0, s:4 + Math.random()*5, c:cols[k % cols.length], life:2.5 + Math.random()*1.5, spin:(Math.random() - .5)*12});
    }
  }
  function chime(){
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [784, 988, 1175, 1568].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i*0.12;
        o.type = "square"; o.frequency.value = f;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.08, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.7);
      });
    } catch {}
  }

  /* ---------- input ---------- */
  const held = new Set();                           // directions currently held
  const KEYDIR = {ArrowDown:0, s:0, S:0, ArrowLeft:1, a:1, A:1, ArrowRight:2, d:2, D:2, ArrowUp:3, w:3, W:3};
  const blocked = () => modalOpen() || revealOpen() || choiceOpen() || !started || P.hold >= 0;
  addEventListener("keydown", e => {
    if (e.target && e.target.tagName === "INPUT") return;
    if (modalOpen() || choiceOpen()) return;                        // let the task have the keyboard
    if (e.key in KEYDIR){ e.preventDefault(); if (!dialogOpen() && !revealOpen()) held.add(KEYDIR[e.key]); return; }
    if (e.key === "Enter"){ e.preventDefault(); if (e.repeat) return; if (dialogOpen()) dialogAdvance(); else if (started && !revealOpen()) openChat(); return; }
    if (e.key === " " || e.key === "e" || e.key === "E"){ e.preventDefault(); if (!e.repeat) action(); }
  });
  addEventListener("keyup", e => { if (e.key in KEYDIR) held.delete(KEYDIR[e.key]); });
  addEventListener("blur", () => held.clear());
  document.querySelectorAll("[data-dir]").forEach(b => {
    const d = +b.dataset.dir;
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (!dialogOpen()) held.add(d); b.classList.add("on"); });
    const off = () => { held.delete(d); b.classList.remove("on"); };
    ["pointerup","pointercancel","lostpointercapture"].forEach(ev => b.addEventListener(ev, off));
  });
  $("#aBtn").addEventListener("pointerdown", e => { e.preventDefault(); action(); });

  function action(){
    if (!started || modalOpen() || revealOpen()) return;
    if (dialogOpen()){ dialogAdvance(); return; }
    if (step) return;
    const [dx, dy] = DIRS[P.d], o = objAt(P.x + dx, P.y + dy);
    if (!o){ const q = playerAt(P.x + dx, P.y + dy); if (q) playerMenu(q); return; }
    if (o.task) openTask(o.task);
    else if (o.id === "pot") potInteract();
    else if (o.id === "mgift") openMyGift();
    else if (o.id === "board") boardEl.classList.remove("hidden"), say(["Die Aufgaben-Tafel: Hier siehst du, wer schon was geschafft hat."]);
    else if (o.say) say([o.say]);
  }

  /* ---------- start screen ---------- */
  let started = false;
  $("#startName").textContent = names[me];
  $("#startBtn").addEventListener("click", () => {
    $("#start").classList.add("hidden"); started = true;
    $("#hud").classList.remove("hidden"); $("#pad").classList.remove("hidden");
    if (P.drawn) say([`Willkommen zurück, ${names[me]}! 🎄`, "Dein Los kannst du dir am Topf jederzeit nochmal ansehen."]);
    else if (doneCount(P)) say([`Willkommen zurück, ${names[me]}! 🎄`, `Du hast schon ${doneCount(P)} von 6 Aufgaben geschafft.`]);
    else say([
      `Hallo ${names[me]}! Willkommen im Домик 2026. 🎄`,
      "Im Wohnzimmer warten 6 Aufgaben auf dich. Die Stationen mit dem roten ! sind noch offen.",
      "Stell dich vor eine Station und drück E (oder Leertaste).",
      "Mit ENTER kannst du jederzeit etwas sagen, dann siehst du eine Sprechblase über deinem Kopf, die auch die anderen sehen.",
      "Wenn du alle 6 geschafft hast, öffnet sich der Wichtel-Topf in der Mitte. Viel Spaß!"
    ]);
  });

  /* ---------- update ---------- */
  const SPEED = 5;                                  // tiles per second
  let t = 0, last = performance.now();
  function update(dt){
    t += dt;
    // own movement (grid steps)
    if (step){
      step.t += dt*SPEED;
      if (step.t >= 1){ P.px = step.tx; P.py = step.ty; step = null; P.anim += 1; if (!held.size) sendPos(); }
      else { P.px = step.fx + (step.tx - step.fx)*step.t; P.py = step.fy + (step.ty - step.fy)*step.t; }
    }
    if (!step && held.size && !blocked() && !dialogOpen()){
      const d = [...held].pop(); const turned = P.d !== d; P.d = d;
      const [dx, dy] = DIRS[d];
      if (!solid(P.x + dx, P.y + dy)){
        step = {fx:P.x, fy:P.y, tx:P.x + dx, ty:P.y + dy, t:0};
        P.x += dx; P.y += dy; sendPos();
      } else if (turned) sendPos();
    }
    P.moving = !!step;
    if (P.hold >= 0){
      const L = players[P.hold];
      if (L && (L.prevX !== P.x || L.prevY !== P.y) && (L.x !== P.x || L.y !== P.y)){ P.x = L.prevX; P.y = L.prevY; sendPos(); }
      if (L) P.d = L.d;
    }
    // remote players glide toward their tile
    for (const p of players){
      if (p === P && P.hold < 0) continue;
      const dx = p.x - p.px, dy = p.y - p.py, dist = Math.hypot(dx, dy);
      if (dist > 0.01){ const m = Math.min(dist, dt*SPEED*1.15); p.px += dx/dist*m; p.py += dy/dist*m; p.moving = true; p.anim += dt*SPEED; }
      else { p.px = p.x; p.py = p.y; p.moving = false; }
    }
    // typewriter
    if (dialogOpen() && dShown < dFull.length){ dShown = Math.min(dFull.length, dShown + dt*55); dlgText.textContent = dFull.slice(0, Math.floor(dShown)); }
    $("#dialogMore").style.visibility = dShown >= dFull.length ? "visible" : "hidden";
    // confetti
    for (const c of confetti){ c.vy += 700*dt; c.x += c.vx*dt; c.y += c.vy*dt; c.r += c.spin*dt; c.life -= dt; }
    for (let k = confetti.length - 1; k >= 0; k--) if (confetti[k].life <= 0) confetti.splice(k, 1);
  }

  /* ---------- render ---------- */
  function render(){
    const z = S*DPR;
    ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#24140e"; ctx.fillRect(0, 0, cv.width, cv.height);
    const viewW = W/S, viewH = H/S;
    let cx = (P.px + 0.5)*T - viewW/2, cy = (P.py + 0.5)*T - viewH/2;
    cx = MW*T <= viewW ? (MW*T - viewW)/2 : Math.max(0, Math.min(MW*T - viewW, cx));
    cy = MH*T <= viewH ? (MH*T - viewH)/2 : Math.max(0, Math.min(MH*T - viewH, cy));
    cx = Math.round(cx*S)/S; cy = Math.round(cy*S)/S;
    ctx.setTransform(z, 0, 0, z, -cx*z, -cy*z);
    ctx.drawImage(roomImg, 0, 0);
    drawAnimated();
    // players sorted by y
    const order = [...players].sort((a, b) => a.py - b.py || (a === P) - (b === P));
    for (const p of order){
      const x = Math.round(p.px*T*S)/S, y = Math.round(p.py*T*S)/S;
      const frame = p.moving ? (Math.floor(p.anim*2) % 2) + 1 : 0;
      ctx.globalAlpha = p === P || p.on ? 1 : 0.45;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x + 8, y + 15, 6, 2.5, 0, 0, Math.PI*2); ctx.fill();
      ctx.drawImage(sprites[p.i][p.d][frame], x - 1, y - 6 + (p.moving && frame ? -1 : 0));
      ctx.globalAlpha = 1;
    }
    // labels in screen space
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const p of order){
      const sx = ((p.px*T + 8) - cx)*S, sy = ((p.py*T - 7) - cy)*S;
      const label = p.name + (p.drawn ? " 🎁" : ` ${doneCount(p)}/6`) + (p !== P && !p.on ? " 💤" : "");
      ctx.font = `600 ${p === P ? 13 : 12}px "Pixelify Sans", ui-monospace, monospace`;
      const w = ctx.measureText(label).width + 12;
      ctx.globalAlpha = p === P || p.on ? 0.95 : 0.6;
      ctx.fillStyle = p === P ? "#f2c14e" : "#fff8ec"; roundRect(sx - w/2, sy - 18, w, 18, 6); ctx.fill();
      ctx.fillStyle = "#2b1d14"; ctx.fillText(label, sx, sy - 8.5);
      ctx.globalAlpha = 1;
      if (p.say && (p === P || p.on)) drawBubble(p, sx, sy - 24);
      if (p === P && P.hand >= 0) { ctx.font = "13px system-ui"; ctx.fillText("🤝", sx + w/2 + 10, sy - 8); }
    }
    for (const c of confetti){
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.c; ctx.fillRect(-c.s/2, -c.s/2, c.s, c.s*1.4); ctx.restore();
    }
    ctx.globalAlpha = 1;
    // hint near interactables
    const [dx, dy] = DIRS[P.d], o = !step && objAt(P.x + dx, P.y + dy);
    const hint = $("#aHint");
    hint.textContent = o ? (o.task ? `E: ${TASK[o.task].name}` : o.id === "pot" ? "E: Wichtel-Topf" : o.id === "mgift" ? "E: Geschenk" : "E: Ansehen") : "";
    hint.classList.toggle("hidden", !o || dialogOpen() || !started);
  }
  function roundRect(x, y, w, h, r){ ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawBubble(p, cx, bottom){
    ctx.save();
    ctx.font = `600 13px "Pixelify Sans", ui-monospace, monospace`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const words = p.say.split(/\s+/), lines = []; let cur = "";
    for (const w of words){ const t2 = cur ? cur + " " + w : w; if (ctx.measureText(t2).width > 170 && cur){ lines.push(cur); cur = w; } else cur = t2; }
    if (cur) lines.push(cur);
    const shown = lines.slice(0, 4), lh = 17, bw = Math.max(...shown.map(l => ctx.measureText(l).width)) + 20, bh = shown.length*lh + 14;
    let bx = Math.max(6, Math.min(W - bw - 6, cx - bw/2)), by = Math.max(60, bottom - bh - 8);
    ctx.globalAlpha = 0.97; ctx.fillStyle = "#fff"; ctx.strokeStyle = "#2b1d14"; ctx.lineWidth = 2;
    roundRect(bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 6, by + bh - 1); ctx.lineTo(cx + 6, by + bh - 1); ctx.lineTo(cx, by + bh + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2b1d14"; shown.forEach((l, k) => ctx.fillText(l, bx + 10, by + 18 + k*lh));
    if (p === P){
      const xx = bx + bw - 2, yy = by + 2; myBubble = {x:xx, y:yy};
      ctx.fillStyle = "#d9434a"; ctx.beginPath(); ctx.arc(xx, yy, 9, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xx - 3.5, yy - 3.5); ctx.lineTo(xx + 3.5, yy + 3.5); ctx.moveTo(xx + 3.5, yy - 3.5); ctx.lineTo(xx - 3.5, yy + 3.5); ctx.stroke();
    }
    ctx.restore();
  }

  function drawAnimated(){
    // fire
    const fx = 10*T + 16, fy = T + 16;
    for (let k = 0; k < 8; k++){
      const h = 6 + Math.round(5*Math.abs(Math.sin(t*9 + k*1.7)));
      R(ctx, fx + 2 + k*3.6, fy + T - h - 1, 3, h, k % 2 ? "#ff8c1a" : "#ffb52e");
      R(ctx, fx + 3 + k*3.6, fy + T - Math.max(2, h - 4) - 1, 1, Math.max(2, h - 4), "#ffe27a");
    }
    R(ctx, fx + 4, fy + T - 3, 24, 2, "#5a2f20");
    // tree lights + star
    const tcol = ["#ff5252","#ffd740","#40c4ff","#69f0ae","#ff80ab"];
    for (let k = 0; k < 14; k++){
      const ly = 2*T + 8 + (k % 7)*5, half = 4 + (k % 7)*3.2, lx = 21*T + 16 + ((k*37) % 11 - 5)/5*half;
      if (Math.sin(t*3 + k) > -0.3) R(ctx, Math.round(lx), Math.round(ly), 2, 2, tcol[k % 5]);
    }
    R(ctx, 21*T + 14, 2*T - 3, 5, 5, "#f2c14e"); R(ctx, 21*T + 16, 2*T - 5, 1, 9, "#f2c14e"); R(ctx, 21*T + 12, 2*T - 1, 9, 1, "#f2c14e");
    // live progress board
    const bx = 5*T + 4, by = T + 4;
    players.slice(0, 6).forEach((p, row) => {
      const col = colorOf(p.i);
      R(ctx, bx, by + row*1.5, 3, 1, col.body);
      TASKS.forEach((tk, j) => R(ctx, bx + 5 + j*9, by + row*1.5, 7, 1, p.done[tk.id] ? "#2e8b57" : "#e9dcc3"));
    });
    // besonderes Geschenk: pulsierender Schein, Funkeln und ein hüpfendes Herz
    { const gx = 19*T, gy = 4*T + 2, pulse = .5 + .5*Math.sin(t*2.6);
      ctx.save(); const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, 34 + pulse*6);
      gr.addColorStop(0, "rgba(255,226,140," + (.45 + pulse*.25) + ")"); gr.addColorStop(1, "rgba(255,226,140,0)");
      ctx.fillStyle = gr; ctx.fillRect(gx - 44, gy - 44, 88, 88); ctx.restore();
      for (let k = 0; k < 6; k++){
        const a = t*1.4 + k*1.05, on = Math.sin(a*2.3 + k) > -0.1, sx = gx - 18 + ((k*11 + Math.floor(t*1.5)*5) % 36), sy = gy - 14 + ((k*7 + Math.floor(t*1.5)*3) % 24);
        if (on){ R(ctx, sx, sy-1, 1, 3, "#fff6c2"); R(ctx, sx-1, sy, 3, 1, "#fff6c2"); }
      }
      const hy = 4*T - 20 - Math.round(Math.abs(Math.sin(t*4))*4);
      R(ctx, gx - 4, hy, 3, 2, "#d62839"); R(ctx, gx + 1, hy, 3, 2, "#d62839"); R(ctx, gx - 5, hy + 1, 10, 3, "#d62839"); R(ctx, gx - 3, hy + 4, 6, 2, "#d62839"); R(ctx, gx - 1, hy + 6, 2, 1, "#d62839");
    }
    // pot
    drawPot();
    // task markers (! open, ✓ done) above stations
    const seen = new Set();
    for (const o of OBJECTS){
      if (!o.task || seen.has(o.task) || o.id === "ball") continue; seen.add(o.task);
      const mx = o.x*T + o.w*T/2, my = (o.wall ? o.y*T + 2 : o.y*T - 6) + Math.round(Math.sin(t*4 + o.x)*1.5);
      if (P.done[o.task]){ R(ctx, mx - 4, my - 4, 8, 8, "#2e8b57"); R(ctx, mx - 2, my, 1, 1, "#fff"); R(ctx, mx - 1, my + 1, 1, 1, "#fff"); R(ctx, mx, my, 1, 1, "#fff"); R(ctx, mx + 1, my - 1, 1, 1, "#fff"); R(ctx, mx + 2, my - 2, 1, 1, "#fff"); }
      else { R(ctx, mx - 4, my - 5, 8, 10, "#d62839"); R(ctx, mx - 1, my - 3, 2, 4, "#fff"); R(ctx, mx - 1, my + 2, 2, 2, "#fff"); }
    }
  }
  function drawPot(){
    const x = 11*T, y = 7*T, open = doneCount(P) === 6;
    if (open && !P.drawn){ ctx.fillStyle = `rgba(255,220,100,${0.25 + 0.15*Math.sin(t*5)})`; ctx.beginPath(); ctx.ellipse(x + T, y + T, 26, 22, 0, 0, Math.PI*2); ctx.fill(); }
    R(ctx, x + 3, y + 8, 26, 20, "#7a3a17"); R(ctx, x + 1, y + 10, 30, 14, "#b8652c"); R(ctx, x + 5, y + 10, 6, 12, "#d98b4a");
    R(ctx, x + 2, y + 6, 28, 5, "#e7a768"); R(ctx, x + 4, y + 7, 24, 3, "#3d1a0a");
    R(ctx, x - 1, y + 12, 3, 6, "#5c2a10"); R(ctx, x + 30, y + 12, 3, 6, "#5c2a10");
    R(ctx, x + 1, y + 16, 30, 3, "#c0392b"); R(ctx, x + 13, y + 14, 6, 6, "#922b21");
    // slips
    [[7,-0.2],[12,0.1],[17,-0.1],[22,0.2]].forEach(([dx], k) => {
      const bob = Math.round(Math.sin(t*2 + k)*0.6);
      R(ctx, x + dx, y + 1 + bob, 4, 7, "#fffdf6"); R(ctx, x + dx + 1, y + 1 + bob, 2, 2, "#d9434a");
    });
    if (!open){ R(ctx, x + 12, y + 20, 8, 7, "#f2c14e"); R(ctx, x + 13, y + 16, 6, 5, "#f2c14e"); R(ctx, x + 14, y + 17, 4, 3, "#b8652c"); R(ctx, x + 15, y + 22, 2, 3, "#6b4c00"); }
    // sparkles
    for (let k = 0; k < 4; k++){
      const ph = (t*0.8 + k*0.25) % 1, a = k*1.6 + t*0.4;
      if (open || k < 2){ ctx.globalAlpha = Math.sin(ph*Math.PI); R(ctx, Math.round(x + T + Math.cos(a)*18), Math.round(y + 2 - ph*12), 2, 2, "#fff3b0"); }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now){
    const dt = Math.min(0.05, (now - last)/1000); last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  ready = true; socialEvents(); updateHandBtn();
  requestAnimationFrame(frame);

  // hooks for automated tests
  window.__wichtel = { P, players, action, net, finish(id){ P.done[id] = true; net.update({["done/" + id]: true}); renderBoard(); },
    teleport(x, y, d){ P.x = P.px = x; P.y = P.py = y; P.d = d; sendPos(); }, get started(){ return started; } };
}

/* =========================================================
   Router
   ========================================================= */
(function(){
  const m = location.hash.match(/^#w=([A-Za-z0-9_-]+)/);
  if (m) initLanding(m[1]);
  else if (location.hash === "#orga") initOrganizer();
  else initLanding();
  addEventListener("hashchange", () => location.reload());
})();
