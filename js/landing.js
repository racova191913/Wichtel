"use strict";
/* Startseite: eindeutiger "Jetzt spielen"-Knopf, Organisator-Bereich nur über #orga. */
async function initLanding(token){
  const el = $("#landing"); el.classList.remove("hidden");
  const KEY = "wichtel-last-link";
  let saved = null; try { saved = localStorage.getItem(KEY); } catch {}
  const play = $("#playBtn"), box = $("#linkBox"), input = $("#linkIn"), err = $("#linkErr");

  function go(raw){
    const m = (raw || "").match(/#w=([A-Za-z0-9_-]{40,})/);
    if (!m){ err.textContent = "Das sieht nicht nach deinem Link aus. Kopier ihn bitte komplett aus der WhatsApp-Nachricht."; return; }
    location.hash = "w=" + m[1];
  }
  if (token){
    /* Persönlicher Link: Startseite zeigen, ein Klick auf Spielen und man ist als diese Person im Haus. */
    let who = "";
    try { const d = await unseal(token); if (!Array.isArray(d.n) || typeof d.m !== "number") throw 0; who = String(d.n[d.m]); }
    catch { el.classList.add("hidden"); initGame(token); return; }
    $("#landing .sub").textContent = `Hallo ${who}! Löse 6 kleine Aufgaben im Домик und zieh dann dein geheimes Los. 🎄`;
    play.addEventListener("click", () => {
      try { localStorage.setItem(KEY, location.href); } catch {}
      el.classList.add("hidden"); initGame(token);
    });
  } else if (saved && /#w=/.test(saved)){
    play.textContent = "▶ Weiterspielen";
    play.addEventListener("click", () => go(saved));
    const other = document.createElement("button");
    other.className = "chip2"; other.textContent = "Ich bin jemand anderes"; other.style.cssText = "margin-top:2px;cursor:pointer";
    other.addEventListener("click", () => { other.remove(); box.classList.remove("hidden"); input.focus(); });
    play.after(other);
  } else {
    play.addEventListener("click", () => { box.classList.remove("hidden"); play.classList.add("hidden"); input.focus(); });
  }
  $("#linkGo").addEventListener("click", () => go(input.value.trim()));
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(input.value.trim()); });
  input.addEventListener("input", () => { err.textContent = ""; if (/#w=/.test(input.value)) go(input.value.trim()); });

  /* Nachtszene mit Haus, Mond, Schnee */
  const cv = $("#landCv"), c = cv.getContext("2d");
  const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647)(5);
  const stars = Array.from({length:70}, () => [rnd(), rnd()*0.55, rnd()*6]);
  const flakes = Array.from({length:90}, () => [rnd(), rnd(), 0.5 + rnd(), rnd()*6]);
  let W = 0, H = 0, Z = 4, t = 0, raf = 0;
  const boxEl = cv.parentElement;
  function size(){
    W = innerWidth; Z = Math.max(3, Math.min(5, Math.floor(Math.min(innerWidth/110, innerHeight/110))));
    el.style.setProperty("--z", Z);
    H = boxEl.clientHeight; cv.width = Math.ceil(W/Z); cv.height = Math.ceil(H/Z);
  }
  size(); new ResizeObserver(size).observe(boxEl);
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function frame(now){
    if (!document.body.contains(cv) || el.classList.contains("hidden")) return;
    t = now/1000; const w = cv.width, h = cv.height;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#08142b"); g.addColorStop(.7, "#1f3a63"); g.addColorStop(1, "#3a5a84");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, p] of stars) if (Math.sin(t*2 + p) > -0.4) R(x*w, y*h, 1, 1, "#fff");
    R(w*0.8, h*0.12, 7, 7, "#fdf3c4"); R(w*0.8 - 1, h*0.12 + 1, 9, 5, "#fdf3c4");
    const gy = h - 22;
    R(0, gy, w, h - gy, "#e4edf8"); R(0, gy, w, 2, "#fff");
    // house
    const hw = Math.min(70, w*0.7), hx = Math.round(w/2 - hw/2), hy = gy - 38;
    R(hx + hw*0.68, hy - 22, 7, 16, "#7b3f2a");
    for (let k = 0; k < 4; k++){ const ph = (t*0.4 + k/4) % 1; R(hx + hw*0.68 + 2 + Math.sin(ph*6 + k)*3, hy - 26 - ph*26, 3 + ph*3, 3 + ph*2, `rgba(235,240,250,${0.55*(1 - ph)})`); }
    R(hx, hy, hw, 38, "#a8442e");
    for (let y = hy + 4; y < gy; y += 5) R(hx, y, hw, 1, "rgba(0,0,0,.12)");
    for (let k = 0; k < 18; k++){ const rw = 20 - k; if (rw <= 0) break; R(hx - 6 + k*(hw + 12)/36, hy - 1 - k, hw + 12 - k*(hw + 12)/18, 1, k < 2 ? "#f7fbff" : "#4a2a22"); }
    R(hx - 6, hy - 3, hw + 12, 4, "#f7fbff");
    for (let k = 0; k < hw; k += 6) R(hx + k, hy + 2, 2, 2, ["#ff5252", "#ffd740", "#40c4ff", "#69f0ae"][(k/6 + Math.floor(t*2)) & 3]);
    R(hx + 8, hy + 10, 26, 18, "#4a2a22"); R(hx + 10, hy + 12, 22, 14, `rgb(255,${190 + Math.round(Math.sin(t*7)*12)},100)`);
    R(hx + 20, hy + 12, 2, 14, "#4a2a22"); R(hx + 10, hy + 18, 22, 2, "#4a2a22");
    R(hx + 12, hy + 21, 3, 5, "#2e86c1"); R(hx + 17, hy + 21, 3, 5, "#c0392b"); R(hx + 24, hy + 21, 3, 5, "#27ae60");
    R(hx + hw - 24, hy + 14, 14, 24, "#5a2f20"); R(hx + hw - 14, hy + 27, 2, 2, "#f2c14e");
    R(hx + hw - 21, hy + 8, 8, 6, "#2e7d4f"); R(hx + hw - 18, hy + 11, 2, 2, "#c0392b");
    // trees
    for (const [tx, s] of [[hx - 18, 1], [hx + hw + 14, 0.85]]){
      R(tx + 4, gy - 4, 3, 5, "#5a3a22");
      for (let k = 0; k < 4; k++){ const ww = Math.round((16 - k*3)*s); R(tx + 5 - ww/2, gy - 6 - k*9*s, ww, Math.round(9*s), "#1f5e3b"); R(tx + 5 - ww/2, gy - 6 - k*9*s, ww, 1, "#e6f0f8"); }
    }
    for (const [x, y, sp, p] of flakes){ const fy = ((y + t*0.05*sp) % 1)*h, fx = (x*w + Math.sin(t + p)*3 + w) % w; R(fx, fy, 1, 1, "#fff"); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
