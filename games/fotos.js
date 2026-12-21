/*
 * Wichtel-Minispiel "Fotokollage"
 * --------------------------------
 * Eine Kollage aus 4 Fotos wird in 3x3 Teile zerschnitten und gemischt.
 * Durch Tauschen der Teile setzt man sie wieder zusammen.
 *
 * Bedienung:
 *   Maus/Touch: ein Teil antippen, dann ein zweites -> die beiden tauschen.
 *               Oder ein Teil auf ein anderes ziehen.
 *   Tastatur:   Pfeiltasten bewegen den Rahmen, Enter/Leertaste wählt bzw. tauscht.
 * Richtig liegende Teile werden grün markiert und bleiben fest.
 *
 * FOTOS AUSTAUSCHEN:
 *   Bei "src" einfach einen Bildpfad eintragen, z.B. "fotos/oma.jpg"
 *   (relativ zur index.html). Ohne src wird ein gezeichnetes Platzhalterbild
 *   benutzt ("platzhalter": baum | schneemann | haus | geschenk).
 *   Es werden die ersten 4 Einträge für die Kollage verwendet.
 */
(function () {
  'use strict';

  var FOTOS = [
    { titel: 'Weihnachten 2025', src: null, platzhalter: 'baum' },
    { titel: 'Winterspaziergang', src: null, platzhalter: 'schneemann' },
    { titel: 'Bei Oma & Opa', src: null, platzhalter: 'haus' },
    { titel: 'Bescherung', src: null, platzhalter: 'geschenk' }
  ];

  var N = 3;            // 3x3 Teile
  var SIZE = 600;       // interne Kollage-Größe in Pixeln
  var TILE = SIZE / N;

  /* ---------------- Platzhalter-Zeichnungen ---------------- */
  function snow(ctx, w, h, seed) {
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (var i = 0; i < 18; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      var x = (seed / 233280) * w;
      seed = (seed * 9301 + 49297) % 233280;
      var y = (seed / 233280) * h * 0.7;
      ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill();
    }
  }
  var ZEICHNER = {
    baum: function (c, w, h) {
      c.fillStyle = '#1d3557'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e9eef5'; c.fillRect(0, h * .8, w, h * .2);
      c.fillStyle = '#6b3e1e'; c.fillRect(w * .45, h * .68, w * .1, h * .14);
      c.fillStyle = '#2d8a4e';
      c.beginPath(); c.moveTo(w * .5, h * .12); c.lineTo(w * .22, h * .7); c.lineTo(w * .78, h * .7); c.closePath(); c.fill();
      c.fillStyle = '#f2c14e';
      c.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? 6 : 15, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(w * .5 + r * Math.cos(a), h * .12 + r * Math.sin(a)); } c.fill();
      var kugeln = [[.4, .4, '#e63946'], [.58, .5, '#f2c14e'], [.35, .6, '#f2c14e'], [.63, .64, '#e63946'], [.5, .32, '#a8dadc']];
      kugeln.forEach(function (k) { c.fillStyle = k[2]; c.beginPath(); c.arc(w * k[0], h * k[1], 6, 0, 7); c.fill(); });
      snow(c, w, h, 7);
    },
    schneemann: function (c, w, h) {
      c.fillStyle = '#8ecae6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.fillRect(0, h * .75, w, h * .25);
      c.fillStyle = '#fbfbfb'; c.strokeStyle = '#c9d6df'; c.lineWidth = 2;
      [[.5, .68, .2], [.5, .44, .14], [.5, .26, .1]].forEach(function (k) { c.beginPath(); c.arc(w * k[0], h * k[1], w * k[2], 0, 7); c.fill(); c.stroke(); });
      c.fillStyle = '#222'; c.fillRect(w * .4, h * .1, w * .2, h * .08); c.fillRect(w * .35, h * .17, w * .3, h * .03);
      c.beginPath(); c.arc(w * .46, h * .25, 3, 0, 7); c.arc(w * .54, h * .25, 3, 0, 7); c.fill();
      c.fillStyle = '#f4a261'; c.beginPath(); c.moveTo(w * .5, h * .28); c.lineTo(w * .62, h * .3); c.lineTo(w * .5, h * .31); c.fill();
      c.fillStyle = '#e63946'; c.fillRect(w * .38, h * .33, w * .24, h * .04); c.fillRect(w * .54, h * .33, w * .05, h * .12);
      c.strokeStyle = '#6b3e1e'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(w * .36, h * .44); c.lineTo(w * .18, h * .34); c.moveTo(w * .64, h * .44); c.lineTo(w * .82, h * .34); c.stroke();
      snow(c, w, h, 21);
    },
    haus: function (c, w, h) {
      c.fillStyle = '#2b2d42'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#f1faee'; c.beginPath(); c.arc(w * .82, h * .18, w * .08, 0, 7); c.fill();
      c.fillStyle = '#edf2f4'; c.fillRect(0, h * .78, w, h * .22);
      c.fillStyle = '#b3262d'; c.fillRect(w * .22, h * .45, w * .56, h * .35);
      c.fillStyle = '#5c3d2e'; c.beginPath(); c.moveTo(w * .15, h * .47); c.lineTo(w * .5, h * .2); c.lineTo(w * .85, h * .47); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w * .2, h * .44); c.lineTo(w * .5, h * .2); c.lineTo(w * .8, h * .44); c.lineTo(w * .74, h * .44); c.lineTo(w * .5, h * .25); c.lineTo(w * .26, h * .44); c.fill();
      c.fillStyle = '#ffd166'; c.fillRect(w * .29, h * .52, w * .12, h * .1); c.fillRect(w * .59, h * .52, w * .12, h * .1);
      c.fillStyle = '#3d2314'; c.fillRect(w * .45, h * .6, w * .1, h * .2);
      snow(c, w, h, 3);
    },
    geschenk: function (c, w, h) {
      c.fillStyle = '#ffe8d6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ddbea9'; c.fillRect(0, h * .78, w, h * .22);
      c.fillStyle = '#1f5e3b'; c.fillRect(w * .2, h * .4, w * .6, h * .42);
      c.fillStyle = '#2f7d52'; c.fillRect(w * .16, h * .32, w * .68, h * .1);
      c.fillStyle = '#f2c14e'; c.fillRect(w * .46, h * .32, w * .08, h * .5);
      c.strokeStyle = '#f2c14e'; c.lineWidth = 7;
      c.beginPath(); c.ellipse(w * .4, h * .26, w * .1, h * .06, -.4, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(w * .6, h * .26, w * .1, h * .06, .4, 0, 7); c.stroke();
      c.fillStyle = '#b3262d'; c.fillRect(w * .05, h * .62, w * .14, h * .2); c.fillRect(w * .82, h * .58, w * .13, h * .24);
      c.fillStyle = '#fff'; c.fillRect(w * .11, h * .62, w * .02, h * .2); c.fillRect(w * .875, h * .58, w * .02, h * .24);
    }
  };

  function ladeBild(foto) {
    return new Promise(function (ok) {
      if (!foto.src) return ok(null);
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = function () { ok(null); }; // Fallback: Platzhalter
      img.src = foto.src;
    });
  }

  /* Kollage auf eine Leinwand zeichnen: Korkwand mit 4 Polaroids */
  function zeichneKollage(bilder) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = SIZE;
    var c = cv.getContext('2d');
    c.fillStyle = '#c8955c'; c.fillRect(0, 0, SIZE, SIZE);
    for (var i = 0; i < 500; i++) { // Kork-Struktur
      c.fillStyle = i % 2 ? 'rgba(90,50,20,.18)' : 'rgba(255,230,190,.15)';
      c.fillRect((i * 97) % SIZE, (i * 61 + i * i) % SIZE, 3, 3);
    }
    var plaetze = [[150, 150, -.06], [450, 150, .05], [150, 450, .04], [450, 450, -.05]];
    var keys = Object.keys(ZEICHNER);
    for (var k = 0; k < 4; k++) {
      var foto = FOTOS[k % FOTOS.length] || {};
      var p = plaetze[k], fw = 230, fh = 260, iw = 206, ih = 196;
      c.save();
      c.translate(p[0], p[1]); c.rotate(p[2]);
      c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
      c.fillStyle = '#fffdf8'; c.fillRect(-fw / 2, -fh / 2, fw, fh);
      c.shadowColor = 'transparent';
      c.translate(-iw / 2, -fh / 2 + 12);
      c.save(); c.beginPath(); c.rect(0, 0, iw, ih); c.clip();
      var img = bilder[k];
      if (img) { // "cover"-Zuschnitt
        var s = Math.max(iw / img.width, ih / img.height);
        c.drawImage(img, (iw - img.width * s) / 2, (ih - img.height * s) / 2, img.width * s, img.height * s);
      } else {
        (ZEICHNER[foto.platzhalter] || ZEICHNER[keys[k % keys.length]])(c, iw, ih);
      }
      c.restore();
      c.fillStyle = '#2b1d14'; c.font = 'italic 19px Georgia, serif'; c.textAlign = 'center';
      c.fillText(foto.titel || '', iw / 2, ih + 34, iw);
      c.restore();
      // Pinnnadel
      c.fillStyle = ['#e63946', '#f2c14e', '#2f7d52', '#457b9d'][k];
      c.beginPath(); c.arc(p[0], p[1] - fh / 2 + 4, 9, 0, 7); c.fill();
    }
    return cv;
  }

  var CSS = [
    '.wg-fotos{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2b1d14;max-width:480px;margin:0 auto;text-align:center}',
    '.wg-fotos h3{font-family:Georgia,serif;margin:.2em 0 .3em;font-size:1.3em}',
    '.wg-fotos p{margin:.3em 0 .7em;font-size:.95em;color:#7a6656}',
    '.wg-fotos .wg-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}',
    '.wg-fotos .wg-vorschau{width:84px;height:84px;border:3px solid #fff8ec;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.25)}',
    '.wg-fotos .wg-info{flex:1;text-align:left;font-size:.95em}',
    '.wg-fotos .wg-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#2b1d14;padding:4px;border-radius:10px;touch-action:none;user-select:none;-webkit-user-select:none}',
    '.wg-fotos .wg-teil{position:relative;padding:0;border:0;background:none;cursor:pointer;aspect-ratio:1;border-radius:4px;overflow:hidden;outline:none;transition:transform .12s}',
    '.wg-fotos .wg-teil canvas{display:block;width:100%;height:100%;pointer-events:none}',
    '.wg-fotos .wg-teil:focus-visible{box-shadow:inset 0 0 0 4px #f2c14e}',
    '.wg-fotos .wg-teil.wg-sel{transform:scale(.92);box-shadow:inset 0 0 0 4px #f2c14e,0 0 0 3px #b3262d}',
    '.wg-fotos .wg-teil.wg-ok{cursor:default}',
    '.wg-fotos .wg-teil.wg-ok::after{content:"✓";position:absolute;right:4px;bottom:2px;color:#fff;background:#1f5e3b;border-radius:50%;width:20px;height:20px;line-height:20px;font-size:13px}',
    '.wg-fotos.wg-fertig .wg-teil.wg-ok::after{display:none}',
    '.wg-fotos.wg-fertig .wg-teil{border-radius:0}',
    '.wg-fotos.wg-fertig .wg-grid{gap:0;padding:0;transition:all .4s}',
    '.wg-fotos .wg-teil.wg-drag{opacity:.5}',
    '.wg-fotos .wg-teil.wg-ziel{box-shadow:inset 0 0 0 4px #b3262d}',
    '.wg-fotos .wg-msg{min-height:1.5em;margin-top:10px;font-weight:600;color:#1f5e3b}'
  ].join('\n');

  function mische(arr) {
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  function start(container, onWin) {
    var gewonnen = false;
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'wg-fotos';
    root.innerHTML = '<style>' + CSS + '</style>' +
      '<h3>📸 Fotokollage</h3>' +
      '<p>Die Fotowand ist durcheinander! Tausche die Teile, bis die Kollage wieder stimmt.</p>' +
      '<div class="wg-top"><canvas class="wg-vorschau" width="168" height="168" aria-label="Vorschau der fertigen Kollage"></canvas>' +
      '<div class="wg-info">Tippe zwei Teile an, um sie zu tauschen (oder ziehe eins aufs andere). Tastatur: Pfeile + Enter.<br><b class="wg-zuege">Züge: 0</b></div></div>' +
      '<div class="wg-grid" role="grid" aria-label="Puzzle mit 9 Teilen"></div>' +
      '<div class="wg-msg" aria-live="polite"></div>';
    container.appendChild(root);
    var grid = root.querySelector('.wg-grid');
    var msg = root.querySelector('.wg-msg');
    var zuegeEl = root.querySelector('.wg-zuege');

    Promise.all(FOTOS.slice(0, 4).map(ladeBild)).then(function (bilder) {
      var kollage = zeichneKollage(bilder);
      var vc = root.querySelector('.wg-vorschau');
      vc.getContext('2d').drawImage(kollage, 0, 0, vc.width, vc.height);

      // Reihenfolge mischen, aber nie schon gelöst und höchstens 2 richtig
      var pos;
      do { pos = mische([0, 1, 2, 3, 4, 5, 6, 7, 8]); }
      while (pos.filter(function (p, i) { return p === i; }).length > 2);

      var teile = []; // teile[slot] = button, button._stueck = welches Bildstück
      var auswahl = -1, fokus = 0, zuege = 0;

      function zeichneTeil(btn, stueck) {
        var cv = btn.firstChild, c = cv.getContext('2d');
        var sx = (stueck % N) * TILE, sy = Math.floor(stueck / N) * TILE;
        c.clearRect(0, 0, cv.width, cv.height);
        c.drawImage(kollage, sx, sy, TILE, TILE, 0, 0, cv.width, cv.height);
        btn._stueck = stueck;
      }
      function istOk(slot) { return teile[slot]._stueck === slot; }
      function aktualisiere() {
        teile.forEach(function (b, s) {
          var ok = istOk(s);
          b.classList.toggle('wg-ok', ok);
          b.classList.toggle('wg-sel', s === auswahl);
          b.tabIndex = s === fokus ? 0 : -1;
          b.setAttribute('aria-label', 'Teil ' + (s + 1) + (ok ? ', richtig' : '') + (s === auswahl ? ', ausgewählt' : ''));
        });
        zuegeEl.textContent = 'Züge: ' + zuege;
      }
      function tausche(a, b) {
        if (gewonnen || a === b || istOk(a) || istOk(b)) return;
        var sa = teile[a]._stueck;
        zeichneTeil(teile[a], teile[b]._stueck);
        zeichneTeil(teile[b], sa);
        zuege++;
        auswahl = -1;
        aktualisiere();
        pruefe();
      }
      function waehle(s) {
        if (gewonnen) return;
        if (istOk(s)) { msg.textContent = 'Dieses Teil sitzt schon richtig.'; return; }
        msg.textContent = '';
        if (auswahl === -1) auswahl = s;
        else if (auswahl === s) auswahl = -1;
        else return tausche(auswahl, s);
        aktualisiere();
      }
      function pruefe() {
        for (var s = 0; s < N * N; s++) if (!istOk(s)) return;
        gewonnen = true;
        root.classList.add('wg-fertig');
        msg.textContent = '🎉 Geschafft! Die Kollage ist komplett (' + zuege + ' Züge).';
        if (typeof onWin === 'function') setTimeout(onWin, 900);
      }

      pos.forEach(function (stueck, slot) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wg-teil';
        b.setAttribute('role', 'gridcell');
        var cv = document.createElement('canvas');
        cv.width = cv.height = TILE;
        b.appendChild(cv);
        b._slot = slot;
        grid.appendChild(b);
        teile.push(b);
        zeichneTeil(b, stueck);
        b.addEventListener('focus', function () { fokus = slot; });
        b.addEventListener('keydown', function (e) {
          var r = Math.floor(fokus / N), col = fokus % N, neu = fokus;
          if (e.key === 'ArrowLeft') neu = r * N + (col + N - 1) % N;
          else if (e.key === 'ArrowRight') neu = r * N + (col + 1) % N;
          else if (e.key === 'ArrowUp') neu = ((r + N - 1) % N) * N + col;
          else if (e.key === 'ArrowDown') neu = ((r + 1) % N) * N + col;
          else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(fokus); return; }
          else if (e.key === 'Escape') { auswahl = -1; aktualisiere(); return; }
          else return;
          e.preventDefault();
          fokus = neu; aktualisiere(); teile[neu].focus();
        });
      });

      // Zeiger (Maus + Touch): Antippen = auswählen, Ziehen = tauschen
      var drag = null;
      function slotBei(x, y) {
        var el = document.elementFromPoint(x, y);
        while (el && el !== grid && !(el._slot >= 0)) el = el.parentNode;
        return el && el._slot >= 0 ? el._slot : -1;
      }
      grid.addEventListener('pointerdown', function (e) {
        var s = slotBei(e.clientX, e.clientY);
        if (s < 0 || gewonnen) return;
        drag = { von: s, x: e.clientX, y: e.clientY, bewegt: false, ziel: -1 };
        try { grid.setPointerCapture(e.pointerId); } catch (_) {}
      });
      grid.addEventListener('pointermove', function (e) {
        if (!drag) return;
        if (!drag.bewegt && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12 && !istOk(drag.von)) {
          drag.bewegt = true; teile[drag.von].classList.add('wg-drag');
        }
        if (drag.bewegt) {
          var z = slotBei(e.clientX, e.clientY);
          if (z !== drag.ziel) {
            if (drag.ziel >= 0) teile[drag.ziel].classList.remove('wg-ziel');
            drag.ziel = z;
            if (z >= 0 && z !== drag.von && !istOk(z)) teile[z].classList.add('wg-ziel');
          }
        }
      });
      function ende(e, abbruch) {
        if (!drag) return;
        var d = drag; drag = null;
        teile.forEach(function (b) { b.classList.remove('wg-drag', 'wg-ziel'); });
        if (abbruch) return;
        if (d.bewegt) { if (d.ziel >= 0) tausche(d.von, d.ziel); }
        else { fokus = d.von; waehle(d.von); }
      }
      grid.addEventListener('pointerup', function (e) { ende(e, false); });
      grid.addEventListener('pointercancel', function (e) { ende(e, true); });
      // Klick per Tastatur erzeugt kein pointerdown: Enter/Leertaste sind oben abgefangen
      aktualisiere();
    });
  }

  window.WichtelGames = window.WichtelGames || {};
  window.WichtelGames.fotos = { title: 'Fotokollage', start: start, fotos: FOTOS };
})();
