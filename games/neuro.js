/* Wichtel-Aufgabe: Neuroscience – "Wer denkt da gerade?"
 * Setzt window.WichtelGames.neuro = { title, start(container, onWin) }.
 * Keine Abhängigkeiten. Bedienung: Tippen/Klicken auf eine Hirnregion oder Tasten 1–6, Enter/Leertaste für "Weiter".
 * start() gibt eine Aufräumfunktion zurück.
 */
(function () {
  'use strict';

  var REGIONS = {
    frontal:   { n: 1, name: 'Frontallappen',   job: 'Planen, Entscheiden und Selbstkontrolle', color: '#f4a3a8',
                 points: '70,190 45,140 55,90 95,55 160,38 195,39 185,140 95,165', lx: 115, ly: 105 },
    parietal:  { n: 2, name: 'Scheitellappen',  job: 'Tasten, Fühlen und Orientierung im Raum', color: '#a8d8a0',
                 points: '195,39 230,40 290,60 300,130 260,150 185,140', lx: 240, ly: 92 },
    temporal:  { n: 3, name: 'Schläfenlappen',  job: 'Hören, Sprache verstehen und Erinnern', color: '#9cc7ee',
                 points: '95,165 185,140 260,150 300,130 300,185 240,200 170,215 110,205', lx: 190, ly: 178 },
    occipital: { n: 4, name: 'Hinterhauptslappen', job: 'Sehen', color: '#f7d774',
                 points: '290,60 335,100 350,150 335,190 300,185 300,130', lx: 320, ly: 140 },
    cerebellum:{ n: 5, name: 'Kleinhirn',       job: 'Gleichgewicht und fein abgestimmte Bewegungen', color: '#c9a7e8',
                 ellipse: [305, 228, 50, 27], lx: 312, ly: 232 },
    stem:      { n: 6, name: 'Hirnstamm',       job: 'Atmung, Herzschlag und Wachsein', color: '#f0b98a',
                 points: '222,196 258,196 256,282 232,282', lx: 240, ly: 255 }
  };
  var ORDER = ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'stem'];

  var QUESTIONS = [
    { r: 'occipital', q: 'Du bewunderst die funkelnde Lichterkette am Baum. Welche Region verarbeitet, was du siehst?',
      fact: 'Richtig! Das Sehzentrum liegt ganz hinten im Kopf, obwohl die Augen vorne sitzen. Die Signale reisen einmal quer durchs Gehirn.' },
    { r: 'temporal', q: 'Im Radio läuft zum zehnten Mal „Last Christmas“. Welche Region hört da mit?',
      fact: 'Genau! Der Schläfenlappen liegt direkt neben den Ohren. Er erkennt Melodien und erinnert sich leider auch an Ohrwürmer.' },
    { r: 'cerebellum', q: 'Du schlitterst übers Glatteis zum Weihnachtsmarkt und fällst nicht hin. Wer hält dich im Gleichgewicht?',
      fact: 'Super! Das Kleinhirn ist klein, enthält aber mehr als die Hälfte aller Nervenzellen des Gehirns.' },
    { r: 'frontal', q: 'Du überlegst, welches Geschenk perfekt passt, und widerstehst dem dritten Stück Stollen. Welche Region ist das?',
      fact: 'Stimmt! Der Frontallappen ist unser „Chef“. Er wird erst mit etwa 25 Jahren ganz fertig.' },
    { r: 'parietal', q: 'Du tastest das Geschenk ab und fühlst: weich, also wohl wieder Socken. Welche Region fühlt das?',
      fact: 'Richtig! Im Scheitellappen hat jeder Körperteil seine eigene Ecke. Hände und Lippen bekommen besonders viel Platz.' },
    { r: 'stem', q: 'Nach dem Festessen schläfst du auf dem Sofa ein, atmest aber brav weiter. Wer kümmert sich darum?',
      fact: 'Genau! Der Hirnstamm arbeitet rund um die Uhr, ganz ohne dass du daran denken musst.' }
  ];

  var CSS = '' +
    '.wgn{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2b1d14;max-width:520px;margin:0 auto;padding:10px;box-sizing:border-box;outline:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
    '.wgn *{box-sizing:border-box}' +
    '.wgn-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-weight:800}' +
    '.wgn-title{font-size:18px;letter-spacing:.5px}' +
    '.wgn-dots{display:flex;gap:5px}' +
    '.wgn-dot{width:14px;height:14px;border:3px solid #2b1d14;border-radius:50%;background:#fff}' +
    '.wgn-dot.on{background:#f2c14e}' +
    '.wgn-svg{display:block;width:100%;height:auto;background:#e8f4dc;border:4px solid #2b1d14;border-radius:10px;touch-action:manipulation}' +
    '.wgn-r{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}' +
    '.wgn-r .wgn-shape{stroke:#2b1d14;stroke-width:4;stroke-linejoin:round;transition:filter .15s}' +
    '.wgn-r:hover .wgn-shape,.wgn-r:focus-visible .wgn-shape{filter:brightness(1.12)}' +
    '.wgn-r:focus-visible .wgn-shape{stroke:#1d4ed8;stroke-width:6}' +
    '.wgn-r.done .wgn-shape{fill:#f2c14e}' +
    '.wgn-r.wrong .wgn-shape{animation:wgnShake .35s}' +
    '.wgn-badge{fill:#fff;stroke:#2b1d14;stroke-width:3}' +
    '.wgn-num{font:800 14px system-ui,Arial,sans-serif;fill:#2b1d14;text-anchor:middle;dominant-baseline:central;pointer-events:none}' +
    '.wgn-lbl{font:700 11px system-ui,Arial,sans-serif;fill:#2b1d14;text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:#fff;stroke-width:3px}' +
    '.wgn-fold{fill:none;stroke:#2b1d14;stroke-width:2;stroke-linecap:round;opacity:.35;pointer-events:none}' +
    '.wgn-box{margin-top:10px;background:#fff;border:4px solid #2b1d14;border-radius:10px;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #6b8fd6;padding:14px 16px;min-height:96px;font-size:16px;line-height:1.4;font-weight:600}' +
    '.wgn-box.ok{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #2f7d52}' +
    '.wgn-box.bad{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #b3262d}' +
    '.wgn-hint{font-size:13px;font-weight:600;color:#7a6656;margin-top:6px}' +
    '.wgn-btn{margin-top:10px;display:inline-block;font:800 16px system-ui,Arial,sans-serif;padding:10px 18px;border:3px solid #2b1d14;border-radius:8px;background:#f2c14e;color:#2b1d14;cursor:pointer;box-shadow:0 4px 0 #2b1d14}' +
    '.wgn-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #2b1d14}' +
    '.wgn-spark{animation:wgnSpark 1.2s ease-out forwards;pointer-events:none}' +
    '@keyframes wgnShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}' +
    '@keyframes wgnSpark{0%{opacity:1;r:2}100%{opacity:0;r:26}}' +
    '@media (prefers-reduced-motion:reduce){.wgn-r.wrong .wgn-shape,.wgn-spark{animation:none}}';

  function injectCss() {
    if (document.getElementById('wgn-style')) return;
    var s = document.createElement('style');
    s.id = 'wgn-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function start(container, onWin) {
    injectCss();
    var won = false, destroyed = false, timers = [];
    var queue = shuffle(QUESTIONS.slice());
    var cur = null, phase = 'ask', solved = 0, mistakes = 0;

    var root = document.createElement('div');
    root.className = 'wgn';
    root.tabIndex = 0;
    root.innerHTML =
      '<div class="wgn-top"><span class="wgn-title">🧠 Wer denkt da gerade?</span><span class="wgn-dots"></span></div>';
    var dots = root.querySelector('.wgn-dots');
    for (var d = 0; d < QUESTIONS.length; d++) {
      var dot = document.createElement('span');
      dot.className = 'wgn-dot';
      dots.appendChild(dot);
    }

    var svg = el('svg', { viewBox: '20 25 362 270', class: 'wgn-svg', role: 'group', 'aria-label': 'Gehirn von der Seite, Stirn links' });
    var groups = {};
    // Hirnstamm zuerst, damit Großhirn und Kleinhirn darüber liegen
    ['stem', 'frontal', 'parietal', 'temporal', 'occipital', 'cerebellum'].forEach(function (key) {
      var R = REGIONS[key];
      var g = el('g', { class: 'wgn-r', tabindex: '0', role: 'button', 'aria-label': 'Region ' + R.n }, svg);
      var shape = R.ellipse
        ? el('ellipse', { cx: R.ellipse[0], cy: R.ellipse[1], rx: R.ellipse[2], ry: R.ellipse[3], fill: R.color, class: 'wgn-shape' }, g)
        : el('polygon', { points: R.points, fill: R.color, class: 'wgn-shape' }, g);
      groups[key] = g;
      g.addEventListener('click', function () { choose(key); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(key); }
      });
    });
    // Windungen als Deko
    ['M70,120 q15,-10 30,0 t30,0', 'M80,80 q12,10 25,0', 'M215,70 q12,12 26,2 t24,6', 'M205,115 q14,-8 28,2',
     'M130,190 q15,-8 30,0 t30,0', 'M310,90 q10,15 -2,28', 'M325,165 q-12,-8 -18,4',
     'M270,222 q35,-10 75,4', 'M265,238 q38,-8 78,6'].forEach(function (dpath) {
      el('path', { d: dpath, class: 'wgn-fold' }, svg);
    });
    // Nummern-Badges und Namensschilder
    var labels = {};
    ORDER.forEach(function (key) {
      var R = REGIONS[key];
      var bx = R.lx, by = R.ly - 12;
      el('circle', { cx: bx, cy: by, r: 11, class: 'wgn-badge' }, svg);
      el('text', { x: bx, y: by + 1, class: 'wgn-num' }, svg).textContent = R.n;
      var t = el('text', { x: R.lx, y: R.ly + 13, class: 'wgn-lbl' }, svg);
      t.style.display = 'none';
      t.textContent = R.name;
      labels[key] = t;
    });
    // Labels sollen Klicks an die Region weiterreichen: Badges klickbar machen
    svg.addEventListener('click', function (e) {
      if (e.target.classList && e.target.classList.contains('wgn-badge')) {
        var cx = +e.target.getAttribute('cx');
        ORDER.forEach(function (key) { if (REGIONS[key].lx === cx) choose(key); });
      }
    });
    root.appendChild(svg);

    var box = document.createElement('div');
    box.className = 'wgn-box';
    box.setAttribute('aria-live', 'polite');
    root.appendChild(box);

    function reveal(key) {
      labels[key].style.display = '';
      groups[key].setAttribute('aria-label', 'Region ' + REGIONS[key].n + ': ' + REGIONS[key].name);
    }

    function render(html, cls, btnText) {
      box.className = 'wgn-box' + (cls ? ' ' + cls : '');
      box.innerHTML = html;
      if (btnText) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wgn-btn';
        b.textContent = btnText;
        b.addEventListener('click', function (e) { e.stopPropagation(); next(); });
        box.appendChild(b);
      }
    }

    function ask() {
      if (!queue.length) return finish();
      cur = queue.shift();
      phase = 'ask';
      render(cur.q + '<div class="wgn-hint">Tippe auf die Region oder drücke 1–6.</div>');
      if (root.contains(document.activeElement) || document.activeElement === document.body) {
        try { root.focus({ preventScroll: true }); } catch (err) { root.focus(); }
      }
    }

    function sparkle(key) {
      var R = REGIONS[key];
      for (var i = 0; i < 3; i++) {
        (function (i) {
          timers.push(setTimeout(function () {
            if (destroyed) return;
            var c = el('circle', { cx: R.lx, cy: R.ly, r: 2, fill: 'none', stroke: '#f2c14e', 'stroke-width': 4, class: 'wgn-spark' }, svg);
            timers.push(setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1300));
          }, i * 180));
        })(i);
      }
    }

    function choose(key) {
      if (destroyed || phase !== 'ask' || !cur) return;
      reveal(key);
      if (key === cur.r) {
        phase = 'fact';
        solved++;
        groups[key].classList.add('done');
        dots.children[solved - 1].classList.add('on');
        sparkle(key);
        render('<b>⭐ ' + REGIONS[key].name + '</b><br>' + cur.fact, 'ok', solved < QUESTIONS.length ? 'Weiter ▶' : 'Fertig ▶');
        var b = box.querySelector('button'); if (b) b.focus();
      } else {
        mistakes++;
        var g = groups[key];
        g.classList.remove('wrong'); void g.getBoundingClientRect(); g.classList.add('wrong');
        render('Hmm, das ist der <b>' + REGIONS[key].name + '</b>. Er ist zuständig für ' + REGIONS[key].job +
               '.<br>Versuch es nochmal!<div class="wgn-hint">' + cur.q + '</div>', 'bad');
      }
    }

    function next() {
      if (destroyed) return;
      if (phase === 'fact') ask();
    }

    function finish() {
      phase = 'won';
      ORDER.forEach(function (k, i) { timers.push(setTimeout(function () { if (!destroyed) sparkle(k); }, i * 150)); });
      var msg = mistakes === 0 ? 'Fehlerfrei! Echte Hirnforschung auf Profi-Niveau.' :
        (mistakes <= 3 ? 'Nur ' + mistakes + ' kleine' + (mistakes === 1 ? 'r Ausrutscher' : ' Ausrutscher') + '. Starke Leistung!' :
         'Mit ' + mistakes + ' Umwegen, aber Neugier ist das beste Gehirntraining!');
      render('<b>🎉 Geschafft! Alle Neuronen feuern!</b><br>Du kennst jetzt die sechs wichtigsten Teile des Gehirns. ' + msg, 'ok');
      if (!won) {
        won = true;
        timers.push(setTimeout(function () { if (typeof onWin === 'function') onWin(); }, 1200));
      }
    }

    root.addEventListener('keydown', function (e) {
      if (e.key >= '1' && e.key <= '6') {
        e.preventDefault(); e.stopPropagation();
        choose(ORDER[+e.key - 1]);
      } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'fact' && !(e.target && e.target.tagName === 'BUTTON')) {
        e.preventDefault(); e.stopPropagation();
        next();
      }
    });

    container.appendChild(root);
    ask();
    try { root.focus({ preventScroll: true }); } catch (err) { root.focus(); }

    return function destroy() {
      destroyed = true;
      timers.forEach(clearTimeout);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.WichtelGames = window.WichtelGames || {};
  window.WichtelGames.neuro = { title: 'Neuroscience: Wer denkt da gerade?', start: start };
})();
