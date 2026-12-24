"use strict";
/* Das Geschenk für genau eine Person.
   Karte (Text + Bild) liegt nur verschlüsselt in gift-data.js. Der Schlüssel sind die ersten 16 Bytes
   des persönlichen Links dieser Person (der AES-Schlüssel, den der Link ohnehin trägt). Wer einen anderen
   Link hat, kann die Karte nicht entschlüsseln und bekommt nur "nicht für dich". Gebaut wird gift-data.js mit tools/make-gift.js. */
const WichtelGift = (() => {
  const SAMPLE = {
    text: "Frohe Weihnachten! 🎄\n\n(Beispiel: Hier steht später der echte Kartentext.)",
    img: "data:image/svg+xml;utf8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="360"><rect width="560" height="360" fill="#fdf1d6"/><rect x="14" y="14" width="532" height="332" fill="none" stroke="#b3262d" stroke-width="6" stroke-dasharray="14 8"/><text x="280" y="190" font-size="34" text-anchor="middle" font-family="sans-serif" fill="#2b1d14">Hier kommt dein Bild hin 🎁</text></svg>')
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

  function show(gift){
    const ov = $("#gift");
    ov.className = "ov";
    ov.innerHTML = `<div class="gstage">
      <div class="gtitle">Für dich! 💌</div>
      <div class="gcardwrap"><div class="gcard" tabindex="0" role="button" aria-label="Karte umdrehen">
        <div class="gface gfront"><div class="gtext"></div><div class="gflip">↻ tippen zum Umdrehen</div></div>
        <div class="gface gback"><img alt="Bild auf der Karte"></div></div></div>
      <div class="genv"><div class="genv-flap"></div><div class="genv-front"></div>
        <div class="gtear"><i></i><span>↔ hier entlang wischen</span></div></div>
      <div class="ghint">Wische über den Briefumschlag, um ihn aufzureißen.</div>
      <button class="pbtn gclose">Schließen</button></div>`;
    const q = s => ov.querySelector(s);
    const txt = q(".gtext"); txt.textContent = gift.text;
    txt.style.fontSize = gift.text.length > 320 ? "13px" : gift.text.length > 180 ? "16px" : "20px";
    if (gift.img) q(".gback img").src = gift.img; else q(".gback").textContent = "🎁";
    const tear = q(".gtear"), fill = q(".gtear i"), hint = q(".ghint"), card = q(".gcard");
    let torn = false, lo = 0, hi = 0, down = false;

    function open(){
      if (torn) return; torn = true; fill.style.width = "100%";
      ov.classList.add("torn"); hint.textContent = "";
      setTimeout(() => { ov.classList.add("big"); hint.textContent = "Tippe auf die Karte, um sie umzudrehen."; }, 1100);
    }
    const flip = () => { if (ov.classList.contains("big")) card.classList.toggle("flip"); };
    tear.addEventListener("pointerdown", e => { if (torn) return; e.preventDefault(); tear.setPointerCapture(e.pointerId); down = true; lo = hi = e.clientX; });
    tear.addEventListener("pointermove", e => {
      if (!down || torn) return;
      lo = Math.min(lo, e.clientX); hi = Math.max(hi, e.clientX);
      const w = tear.getBoundingClientRect().width, p = Math.min(1, (hi - lo) / (w * 0.85));
      fill.style.left = (lo - tear.getBoundingClientRect().left) + "px"; fill.style.width = (hi - lo) + "px";
      if (p >= 1) open();
    });
    const up = () => { down = false; if (!torn){ fill.style.width = "0"; } };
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
