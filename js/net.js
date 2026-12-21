"use strict";
/* =========================================================
   Live sync for the Wichtel house.
   Only positions, online status and finished tasks are shared.
   The draw result never leaves the personal link.

   Data layout (Firebase Realtime Database):
     wichtel/<room>/p/p<index> = { x, y, d, on, seen, done:{<taskId>:true}, drawn }
   ========================================================= */
(function(){
  function loadScript(src){
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("load " + src));
      document.head.appendChild(s);
    });
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

  function makeNet(mode){
    const subs = [];
    const net = {
      mode, connected: mode === "live", players: {},
      onChange(cb){ subs.push(cb); cb(net.players); },
      _set(p){ net.players = p || {}; subs.forEach(cb => cb(net.players)); },
      update(){}, close(){}
    };
    return net;
  }

  /* ---------- Firebase (live, across devices) ---------- */
  async function firebaseNet(room, me, cfg){
    const base = cfg.sdkBase || "https://www.gstatic.com/firebasejs/12.7.0/";
    if (!window.firebase){
      await loadScript(base + "firebase-app-compat.js");
      await loadScript(base + "firebase-database-compat.js");
    }
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg.firebase);
    const db = app.database();
    const roomRef = db.ref("wichtel/" + room + "/p");
    const myRef = roomRef.child("p" + me);
    const net = makeNet("live");
    await withTimeout(new Promise((res, rej) => {
      roomRef.on("value", s => { net._set(s.val() || {}); res(); }, rej);
    }), 10000);
    db.ref(".info/connected").on("value", s => {
      net.connected = !!s.val();
      if (s.val()){
        myRef.child("on").onDisconnect().set(false);
        myRef.update({on:true, seen: firebase.database.ServerValue.TIMESTAMP});
      }
      net._set(net.players);
    });
    net.update = obj => myRef.update(obj).catch(e => console.warn("sync", e));
    net.close = () => { myRef.update({on:false}); };
    addEventListener("pagehide", net.close);
    return net;
  }

  /* ---------- Local (same browser only: tabs share via BroadcastChannel) ---------- */
  function localNet(room, me){
    const key = "wichtel:" + room;
    const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
    const write = v => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
    const ch = "BroadcastChannel" in window ? new BroadcastChannel(key) : null;
    const net = makeNet("local");
    const id = "p" + me;
    const now = () => Date.now();
    const view = () => {
      const all = read();
      for (const k in all) if (k !== id && now() - (all[k].seen || 0) > 6000) all[k].on = false;
      return all;
    };
    function merge(obj){
      const all = read(); const cur = all[id] || {};
      for (const [k, v] of Object.entries(obj)){
        if (k.includes("/")){ const [a, b] = k.split("/"); cur[a] = {...(cur[a] || {}), [b]: v}; }
        else cur[k] = v;
      }
      cur.seen = now(); all[id] = cur; write(all);
      ch && ch.postMessage(1); net._set(view());
    }
    net.update = merge;
    if (ch) ch.onmessage = () => net._set(view());
    addEventListener("storage", e => { if (e.key === key) net._set(view()); });
    const beat = setInterval(() => merge({on:true}), 2000);
    net.close = () => { clearInterval(beat); merge({on:false}); };
    addEventListener("pagehide", net.close);
    merge({on:true});
    return net;
  }

  window.WichtelNet = {
    async connect(room, me){
      const cfg = window.WICHTEL_CONFIG || {};
      if (cfg.firebase && room !== "demo"){
        try { return await withTimeout(firebaseNet(room, me, cfg), 12000); }
        catch (e){ console.warn("Firebase nicht erreichbar, spiele lokal", e); const n = localNet(room, me); n.failed = true; return n; }
      }
      return localNet(room, me);
    }
  };
})();
