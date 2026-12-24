#!/usr/bin/env node
"use strict";
/* Baut gift-data.js: verschlüsselte Karte (Text + Bild) für genau eine Person.
   Aufruf:  node tools/make-gift.js --link "<persönlicher Link>" --text karte.txt --image bild.jpg [--out gift-data.js]
   Es wird nur der AES-Schlüssel (erste 16 Bytes des Link-Tokens) benutzt. Der Inhalt des Links (wer wen beschenkt) wird nicht gelesen oder ausgegeben.
   Ohne --link: zufälliger, verworfener Schlüssel (Platzhalter, niemand kann es öffnen). Bild bitte klein halten (unter ca. 1 MB). */
const fs = require("fs"), path = require("path"), {webcrypto: crypto} = require("crypto");
const arg = n => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : null; };
const b64u = b => Buffer.from(b).toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64u = s => new Uint8Array(Buffer.from(s.replace(/-/g,"+").replace(/_/g,"/"), "base64"));
(async () => {
  const link = arg("link"), out = arg("out") || path.join(__dirname, "..", "gift-data.js");
  let key;
  if (link){
    const tok = link.includes("#w=") ? link.split("#w=")[1] : link;
    key = unb64u(tok.trim()).slice(0, 16);
    if (key.length !== 16) throw new Error("Link nicht lesbar");
  } else key = crypto.getRandomValues(new Uint8Array(16));
  const text = arg("text") ? fs.readFileSync(arg("text"), "utf8").trim() : "Platzhalter";
  let img = "";
  if (arg("image")){
    const f = arg("image"), ext = {jpg:"jpeg", svg:"svg+xml"}[path.extname(f).slice(1).toLowerCase()] || path.extname(f).slice(1).toLowerCase();
    const buf = fs.readFileSync(f);
    if (buf.length > 1.5e6) console.warn("Warnung: Bild ist groß (" + Math.round(buf.length/1e3) + " KB), die Seite wird beim Laden langsamer.");
    img = `data:image/${ext};base64,${buf.toString("base64")}`;
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv}, k, new TextEncoder().encode(JSON.stringify({text, img}))));
  const all = new Uint8Array(12 + ct.length); all.set(iv, 0); all.set(ct, 12);
  fs.writeFileSync(out, `window.WichtelGiftData="${b64u(all)}";\n`);
  console.log("geschrieben:", out, link ? "(für den Link)" : "(Platzhalter, nicht öffenbar)");
})().catch(e => { console.error(e.message); process.exit(1); });
