/* Wichtel-Minispiel: Fußball (Elfmeterschießen)
 * window.WichtelGames.fussball = { title, start(container, onWin) }
 * 5 Elfmeter, 3 Treffer gewinnen. Zielkreuz wandert über das Tor,
 * Tippen / Leertaste / Enter schießt. onWin() wird genau einmal gerufen.
 */
(function () {
  window.WichtelGames = window.WichtelGames || {};

  function start(container, onWin) {
    var W = 320, H = 240, SHOTS = 5, NEED = 3;
    var won = false, alive = true;

    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.style.cssText = 'max-width:480px;margin:0 auto;text-align:center;font-family:system-ui,sans-serif;color:#222;user-select:none;-webkit-user-select:none;';
    var info = document.createElement('div');
    info.style.cssText = 'font-size:15px;margin:6px 0;min-height:20px;';
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.setAttribute('tabindex', '0');
    canvas.setAttribute('aria-label', 'Elfmeterschießen. Leertaste oder Tippen zum Schießen.');
    canvas.style.cssText = 'width:100%;image-rendering:pixelated;border:4px solid #333;border-radius:8px;background:#5fb84a;touch-action:manipulation;cursor:pointer;outline:none;';
    var dots = document.createElement('div');
    dots.style.cssText = 'font-size:22px;letter-spacing:6px;margin:6px 0;';
    var btn = document.createElement('button');
    btn.textContent = 'Nochmal versuchen';
    btn.style.cssText = 'display:none;margin:6px auto;padding:10px 18px;font-size:16px;border-radius:8px;border:3px solid #333;background:#ffd94a;cursor:pointer;';
    wrap.appendChild(info); wrap.appendChild(canvas); wrap.appendChild(dots); wrap.appendChild(btn);
    container.appendChild(wrap);
    var ctx = canvas.getContext('2d');

    // Tor-Geometrie
    var GX = 70, GY = 40, GW = 180, GH = 80; // Pfosten links/rechts, Latte oben, Linie unten
    var state, results, aimT, shot, keeper, msg, msgT, last;

    function reset() {
      results = []; aimT = Math.random() * 10; shot = null; msg = ''; msgT = 0;
      keeper = { x: 0, tx: 0 }; // -1..1 relativ zur Tormitte
      state = 'aim';
      btn.style.display = 'none';
      updateHud();
    }

    function goals() { return results.filter(function (r) { return r; }).length; }

    function updateHud() {
      var s = '';
      for (var i = 0; i < SHOTS; i++) s += i < results.length ? (results[i] ? '⚽' : '❌') : '⚪';
      dots.textContent = s;
      if (state === 'won') info.textContent = 'Geschafft! ' + goals() + ' Tore – Aufgabe erledigt 🎉';
      else if (state === 'lost') info.textContent = 'Nur ' + goals() + ' Tore. Probier es nochmal!';
      else info.textContent = 'Triff ' + NEED + ' von ' + SHOTS + '! Tippen oder Leertaste zum Schießen.';
    }

    // Zielkreuz: wandert in x (etwas über die Pfosten hinaus) und y
    function aimPos(t) {
      return {
        x: Math.sin(t * 1.7) * 1.15,          // -1.15..1.15, |x|>1 = daneben
        y: 0.5 + Math.sin(t * 2.6 + 1) * 0.42 // 0.08..0.92 Torhöhe
      };
    }

    function shoot() {
      if (state !== 'aim') return;
      var a = aimPos(aimT);
      // Torwart wählt eine Ecke (links, Mitte, rechts)
      var dive = [-0.67, 0, 0.67][Math.floor(Math.random() * 3)];
      keeper.tx = dive;
      shot = { tx: a.x, ty: a.y, p: 0 };
      state = 'fly';
    }

    function resolveShot() {
      var out = Math.abs(shot.tx) > 1;
      var saved = !out && Math.abs(shot.tx - keeper.tx) < 0.34;
      var goal = !out && !saved;
      results.push(goal);
      msg = goal ? 'TOR!' : out ? 'Daneben!' : 'Gehalten!';
      msgT = 1.2;
      state = 'show';
    }

    function afterShow() {
      var g = goals(), left = SHOTS - results.length;
      if (g >= NEED) {
        state = 'won'; updateHud();
        if (!won) { won = true; try { onWin(); } catch (e) { console.error(e); } }
        return;
      }
      if (g + left < NEED) { state = 'lost'; updateHud(); btn.style.display = 'block'; return; }
      shot = null; keeper.x = keeper.tx = 0; state = 'aim'; updateHud();
    }

    // Eingabe
    function onPointer(e) { e.preventDefault(); canvas.focus(); shoot(); }
    function onKey(e) {
      if (!alive) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (state === 'lost') { reset(); e.preventDefault(); return; }
        if (state === 'aim' && (document.activeElement === canvas || document.activeElement === document.body)) {
          e.preventDefault(); shoot();
        }
      }
    }
    canvas.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    btn.addEventListener('click', function () { reset(); canvas.focus(); });

    // Zeichnen (Pixel-Stil)
    function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
    function toScreen(nx, ny) { return { x: GX + GW / 2 + nx * GW / 2, y: GY + GH - ny * GH }; }

    function drawField() {
      for (var i = 0; i < 8; i++) px(0, i * 30, W, 30, i % 2 ? '#5fb84a' : '#56ad42');
      px(0, 0, W, 34, '#8fc3ff'); // Himmel / Tribüne
      for (var j = 0; j < 32; j++) px(j * 10 + 2, 14 + (j % 3) * 3, 6, 6, ['#e04848', '#ffd94a', '#4878e0', '#fff'][j % 4]);
      px(0, 34, W, 4, '#3d8a2f');
      // Strafraum + Elfmeterpunkt
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.strokeRect(30, GY + GH, W - 60, 70);
      px(W / 2 - 3, 200, 6, 6, '#fff');
    }

    function drawGoal() {
      px(GX, GY, GW, GH, 'rgba(255,255,255,0.18)');
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (var x = GX; x < GX + GW; x += 10) ctx.fillRect(x, GY, 1, GH);
      for (var y = GY; y < GY + GH; y += 10) ctx.fillRect(GX, y, GW, 1);
      px(GX - 5, GY - 5, 5, GH + 5, '#fff');
      px(GX + GW, GY - 5, 5, GH + 5, '#fff');
      px(GX - 5, GY - 5, GW + 10, 5, '#fff');
    }

    function drawKeeper() {
      var c = toScreen(keeper.x, 0);
      var diving = Math.abs(keeper.x) > 0.1;
      var x = c.x, y = GY + GH;
      if (diving) {
        // liegender Torwart
        var dir = keeper.x > 0 ? 1 : -1;
        px(x - 22, y - 26, 44, 14, '#ff8c1a');
        px(x + dir * 22 - (dir > 0 ? 0 : 10), y - 28, 10, 10, '#f2c29b');
        px(x - dir * 30 - 4, y - 24, 10, 8, '#222');
      } else {
        px(x - 6, y - 46, 12, 12, '#f2c29b');       // Kopf
        px(x - 6, y - 48, 12, 4, '#6b3e1f');        // Haare
        px(x - 10, y - 34, 20, 18, '#ff8c1a');      // Trikot
        px(x - 18, y - 36, 8, 6, '#ffd94a');        // Handschuhe
        px(x + 10, y - 36, 8, 6, '#ffd94a');
        px(x - 8, y - 16, 6, 14, '#222');           // Beine
        px(x + 2, y - 16, 6, 14, '#222');
      }
    }

    function drawBall(x, y, r) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; px(x - r / 3, y - r / 3, r / 1.5, r / 1.5, '#222');
      ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.stroke();
    }

    function drawShooter() {
      var x = W / 2 - 26, y = 214;
      px(x, y - 30, 10, 10, '#f2c29b');
      px(x - 2, y - 32, 14, 4, '#222');
      px(x - 2, y - 20, 14, 14, '#c62828');   // Weihnachts-rot
      px(x, y - 6, 4, 10, '#1d3fa0');
      px(x + 6, y - 6, 4, 10, '#1d3fa0');
    }

    function drawAim() {
      var a = aimPos(aimT), p = toScreen(a.x, a.y);
      var out = Math.abs(a.x) > 1;
      var c = out ? '#ff3b3b' : '#ffe600';
      px(p.x - 9, p.y - 1, 18, 3, c); px(p.x - 1, p.y - 9, 3, 18, c);
      ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
    }

    function render() {
      drawField(); drawGoal(); drawKeeper();
      if (state === 'aim') { drawAim(); drawBall(W / 2, 203, 6); }
      if (shot) {
        var e = Math.min(shot.p, 1), t = toScreen(shot.tx, shot.ty);
        var bx = W / 2 + (t.x - W / 2) * e, by = 203 + (t.y - 203) * e - Math.sin(e * Math.PI) * 18;
        drawBall(bx, by, 6 - 2.5 * e);
      }
      drawShooter();
      if (state === 'show' || state === 'won' || state === 'lost') {
        var text = state === 'won' ? 'GEWONNEN!' : state === 'lost' ? 'Schade!' : msg;
        ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#222'; ctx.fillText(text, W / 2 + 2, 172);
        ctx.fillStyle = text === 'TOR!' || state === 'won' ? '#ffd94a' : '#fff'; ctx.fillText(text, W / 2, 170);
      }
    }

    function loop(now) {
      if (!alive) return;
      if (!container.isConnected || !wrap.isConnected) { stop(); return; }
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (state === 'aim') aimT += dt;
      if (state === 'fly') {
        shot.p += dt * 2.2;
        keeper.x += (keeper.tx - keeper.x) * Math.min(1, dt * 9);
        if (shot.p >= 1) { keeper.x = keeper.tx; resolveShot(); updateHud(); }
      }
      if (state === 'show') { msgT -= dt; if (msgT <= 0) afterShow(); }
      render();
      requestAnimationFrame(loop);
    }

    function stop() {
      alive = false;
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onPointer);
    }

    reset();
    requestAnimationFrame(loop);
    setTimeout(function () { try { canvas.focus({ preventScroll: true }); } catch (e) {} }, 0);
    return stop;
  }

  window.WichtelGames.fussball = { title: 'Fußball: Elfmeterschießen', start: start };
})();
