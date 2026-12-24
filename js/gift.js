"use strict";
/* Das Geschenk für genau eine Person.
   Karte (Text + Bild) liegt nur verschlüsselt in gift-data.js. Der Schlüssel sind die ersten 16 Bytes
   des persönlichen Links dieser Person (der AES-Schlüssel, den der Link ohnehin trägt). Wer einen anderen
   Link hat, kann die Karte nicht entschlüsseln und bekommt nur "nicht für dich". Gebaut wird gift-data.js mit tools/make-gift.js. */
const WichtelGift = (() => {
  const SAMPLE = {
    text: "Frohe Weihnachten!\n\nHier steht später der echte Kartentext. Das ist nur ein Beispiel zum Ausprobieren.",
    img: "data:image/svg+xml;utf8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#fdf1d6"/><rect x="14" y="14" width="612" height="332" fill="none" stroke="#b3262d" stroke-width="6" stroke-dasharray="14 8"/><text x="320" y="190" font-size="34" text-anchor="middle" font-family="sans-serif" fill="#2b1d14">Hier kommt dein Bild hin 🎁</text></svg>')
  };

  async function decrypt(token){
    const blob = window.WichtelGiftData;
    if (!blob) return null;
    try {
      const key = unb64u(token).slice(0, 16), raw = unb64u(blob);
      const k = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"]);
      const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv: raw.slice(0,12)}, k, raw.slice(12));
      const g = JSON.parse(new TextDecoder().decode(pt));
      return g && typeof g.text === "string" ? g : null;
    } catch { return null; }
  }

  function burst(cv, x, y, n){
    const c = cv.getContext("2d"), W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight;
    const cols = ["#ffe29a","#fff6d6","#f2c14e","#ffffff","#e0505a"];
    const ps = Array.from({length:n}, () => { const a = Math.random()*Math.PI*2, v = 2 + Math.random()*7;
      return {x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - 3, r:1.5 + Math.random()*3.5, c:cols[Math.floor(Math.random()*cols.length)], life:50 + Math.random()*50, rot:Math.random()*6}; });
    let f = 0;
    (function tick(){
      c.clearRect(0, 0, W, H); let alive = false;
      for (const p of ps){
        if (p.life-- <= 0) continue; alive = true;
        p.x += p.vx; p.y += p.vy; p.vy += .18; p.vx *= .985; p.rot += .15;
        c.globalAlpha = Math.max(0, Math.min(1, p.life/30)); c.fillStyle = p.c;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        if (p.r > 3) c.fillRect(-p.r, -p.r/2, p.r*2, p.r); else { c.fillRect(-p.r/2, -p.r*1.6, p.r, p.r*3.2); c.fillRect(-p.r*1.6, -p.r/2, p.r*3.2, p.r); }
        c.restore();
      }
      if (alive && ++f < 220) requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
    })();
  }

  const C = c => `<svg class="gcn %s" viewBox="0 0 40 40"><path d="M2 38V12Q2 2 12 2H38" fill="none" stroke="#c9a24d" stroke-width="1.6"/><path d="M7 38V15Q7 7 15 7H38" fill="none" stroke="#e0c27a" stroke-width=".8"/><path d="M11 11c6-1 9 2 8 8-6 1-9-2-8-8z" fill="#d9bc72"/><circle cx="26" cy="12" r="1.6" fill="#c9a24d"/><circle cx="12" cy="26" r="1.6" fill="#c9a24d"/></svg>`.replace("%s", c);
  function show(gift){
    const ov = $("#gift");
    ov.className = "ov";
    ov.innerHTML = `<div class="gstage">
      <div class="gtitle">Für dich!</div>
      <div class="gglow"></div>
      <div class="gcardwrap"><div class="gcard" tabindex="0" role="button" aria-label="Karte umdrehen">
        <div class="gface gtxt">${C("a")}${C("b")}${C("c")}${C("d")}
          <span class="gsn" style="left:14%;top:30%;font-size:9px">✦</span><span class="gsn" style="right:13%;top:36%;font-size:11px;animation-delay:.8s">❄</span>
          <span class="gsn" style="left:11%;bottom:24%;font-size:11px;animation-delay:1.6s">❄</span><span class="gsn" style="right:12%;bottom:22%;font-size:9px;animation-delay:2.2s">✦</span>
          <span class="gsn" style="left:46%;top:5%;font-size:8px;animation-delay:1.1s">✦</span>
          <div class="gh"></div><div class="gdiv">✦</div><div class="gb"></div><div class="gflip">↻ umdrehen</div></div>
        <div class="gface gimg"><img alt="Gutschein"></div></div></div>
      <div class="genv"><div class="genv-front"></div><div class="genv-flap"></div><div class="genv-seal">✦</div>
        <div class="gtear"><i></i><span>✂ hier entlang wischen ➜</span></div></div>
      <canvas class="gfx"></canvas>
      <div class="ghint">Wische über den Briefumschlag, um ihn aufzureißen.</div>
      <button class="pbtn gclose">Schließen</button></div>`;
    const q = s => ov.querySelector(s);
    const parts = gift.text.split(/\n\s*\n/);
    q(".gh").textContent = parts.length > 1 ? parts[0] : "";
    q(".gb").textContent = parts.length > 1 ? parts.slice(1).join("\n\n") : gift.text;
    const body = q(".gb"), len = body.textContent.length;
    if (len > 160) body.style.fontSize = `calc(var(--cw) * ${len > 260 ? .046 : .054})`;
    if (gift.img) q(".gimg img").src = gift.img;
    const tear = q(".gtear"), fill = q(".gtear i"), hint = q(".ghint"), card = q(".gcard"), cv = q(".gfx");
    let torn = false, lo = 0, hi = 0, down = false, flipped = false;
    function open(){
      if (torn) return; torn = true; fill.style.width = "100%"; fill.style.left = "0";
      ov.classList.add("torn"); hint.textContent = "";
      const env = q(".genv").getBoundingClientRect(), st = q(".gstage").getBoundingClientRect();
      burst(cv, env.left - st.left + env.width/2, env.top - st.top + 10, 90);
      setTimeout(() => burst(cv, env.left - st.left + env.width/2, env.top - st.top - 60, 70), 1200);
      setTimeout(() => { ov.classList.add("big"); hint.textContent = "Tippe auf die Karte, um sie umzudrehen."; }, 2700);
    }
    const flip = () => { if (ov.classList.contains("big")){ card.classList.toggle("flip"); flipped = !flipped; } };
    tear.addEventListener("pointerdown", e => { if (torn) return; e.preventDefault(); tear.setPointerCapture(e.pointerId); down = true; lo = hi = e.clientX; });
    tear.addEventListener("pointermove", e => {
      if (!down || torn) return;
      lo = Math.min(lo, e.clientX); hi = Math.max(hi, e.clientX);
      const r = tear.getBoundingClientRect(), p = (hi - lo) / (r.width * 0.85);
      fill.style.left = (lo - r.left) + "px"; fill.style.width = (hi - lo) + "px";
      if (p >= 1) open();
    });
    const up = () => { down = false; if (!torn) fill.style.width = "0"; };
    ["pointerup","pointercancel"].forEach(ev => tear.addEventListener(ev, up));
    card.addEventListener("click", flip);
    const key = e => {
      if (!["Enter"," ","e","E"].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      if (!torn) open(); else flip();
    };
    addEventListener("keydown", key, true);
    q(".gclose").addEventListener("click", () => { removeEventListener("keydown", key, true); ov.className = "ov hidden"; ov.innerHTML = ""; });
  }

  /* Gibt true zurück, wenn das Geschenk geöffnet wurde. */
  async function open(token, demo){
    const g = demo ? SAMPLE : await decrypt(token);
    if (!g) return false;
    show(g); return true;
  }
  return {open};
})();
