/* Wichtel-Minispiel "Reisen": Weltreise-Quiz.
   6 Stationen, jede eine Frage mit 4 Antworten. Falsch beantwortete Fragen
   kommen später nochmal dran. Nach 6 richtigen Antworten ist die Reise geschafft.
   Bedienung: Tippen/Klicken oder Tasten 1-4 (bzw. Pfeiltasten + Enter). */
(function () {
  'use strict';

  var POOL = [
    { icon: '🗼', q: 'In welcher Stadt steht der Eiffelturm?', a: 'Paris', w: ['Rom', 'London', 'Madrid'] },
    { icon: '🗽', q: 'Wo begrüßt die Freiheitsstatue die Schiffe?', a: 'New York', w: ['Chicago', 'Sydney', 'Lissabon'] },
    { icon: '🏛️', q: 'In welcher Stadt steht das Kolosseum?', a: 'Rom', w: ['Athen', 'Kairo', 'Istanbul'] },
    { icon: '🕌', q: 'In welchem Land steht das Taj Mahal?', a: 'Indien', w: ['Ägypten', 'Türkei', 'Iran'] },
    { icon: '🏯', q: 'Mit welcher Währung bezahlt man in Japan?', a: 'Yen', w: ['Won', 'Yuan', 'Baht'] },
    { icon: '🐨', q: 'Welche Stadt ist die Hauptstadt Australiens?', a: 'Canberra', w: ['Sydney', 'Melbourne', 'Perth'] },
    { icon: '🧱', q: 'Durch welches Land zieht sich die Große Mauer?', a: 'China', w: ['Japan', 'Mongolei', 'Korea'] },
    { icon: '🔺', q: 'In welchem Land stehen die Pyramiden von Gizeh?', a: 'Ägypten', w: ['Mexiko', 'Marokko', 'Peru'] },
    { icon: '🌉', q: 'In welcher Stadt steht die Golden Gate Bridge?', a: 'San Francisco', w: ['Los Angeles', 'Seattle', 'Boston'] },
    { icon: '🎡', q: 'In welcher Stadt dreht sich das London Eye?', a: 'London', w: ['Dublin', 'Wien', 'Amsterdam'] },
    { icon: '🌷', q: 'Welche Stadt ist die Hauptstadt der Niederlande?', a: 'Amsterdam', w: ['Rotterdam', 'Den Haag', 'Brüssel'] },
    { icon: '⛪', q: 'Wo steht die Basilius-Kathedrale mit den bunten Zwiebeltürmen?', a: 'Moskau', w: ['Kiew', 'Prag', 'Warschau'] },
    { icon: '🏔️', q: 'Wie heißt der höchste Berg der Welt?', a: 'Mount Everest', w: ['Mont Blanc', 'Kilimandscharo', 'Zugspitze'] },
    { icon: '🎭', q: 'Welche Stadt ist berühmt für Gondeln und Kanäle?', a: 'Venedig', w: ['Florenz', 'Neapel', 'Mailand'] },
    { icon: '⛩️', q: 'Welche Stadt ist die Hauptstadt Japans?', a: 'Tokio', w: ['Kyoto', 'Osaka', 'Seoul'] },
    { icon: '🦘', q: 'Wo steht das Opernhaus mit dem Segel-Dach?', a: 'Sydney', w: ['Auckland', 'Kapstadt', 'Singapur'] },
    { icon: '🍺', q: 'In welcher Stadt findet das Oktoberfest statt?', a: 'München', w: ['Berlin', 'Köln', 'Hamburg'] },
    { icon: '🚪', q: 'In welcher Stadt steht das Brandenburger Tor?', a: 'Berlin', w: ['Potsdam', 'Dresden', 'Leipzig'] },
    { icon: '🌊', q: 'Welcher ist der größte Ozean der Erde?', a: 'Pazifik', w: ['Atlantik', 'Indischer Ozean', 'Arktischer Ozean'] },
    { icon: '🥘', q: 'Welche Stadt ist die Hauptstadt Spaniens?', a: 'Madrid', w: ['Barcelona', 'Sevilla', 'Valencia'] },
    { icon: '🏰', q: 'In welchem Land steht Schloss Neuschwanstein?', a: 'Deutschland', w: ['Österreich', 'Schweiz', 'Frankreich'] },
    { icon: '🌋', q: 'Auf welcher Insel liegt der Vulkan Ätna?', a: 'Sizilien', w: ['Sardinien', 'Kreta', 'Mallorca'] },
    { icon: '🗿', q: 'Auf welcher Insel stehen die riesigen Moai-Steinköpfe?', a: 'Osterinsel', w: ['Hawaii', 'Madagaskar', 'Island'] },
    { icon: '🐫', q: 'Wie heißt die größte heiße Wüste der Welt?', a: 'Sahara', w: ['Gobi', 'Atacama', 'Kalahari'] }
  ];
  var GOAL = 6;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function injectStyle() {
    if (document.getElementById('wg-reisen-style')) return;
    var s = document.createElement('style');
    s.id = 'wg-reisen-style';
    s.textContent = [
      '.wgr{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2b3a;max-width:520px;margin:0 auto;padding:16px;box-sizing:border-box;background:linear-gradient(#bfe6ff,#e9f7ff);border-radius:16px;border:3px solid #2b4a6b;user-select:none;-webkit-user-select:none}',
      '.wgr *{box-sizing:border-box}',
      '.wgr h2{margin:0 0 4px;font-size:22px;text-align:center}',
      '.wgr .wgr-sub{margin:0 0 12px;text-align:center;font-size:14px;color:#3b5570}',
      '.wgr .wgr-route{position:relative;height:44px;margin:0 6px 14px}',
      '.wgr .wgr-line{position:absolute;left:0;right:0;top:21px;border-top:3px dashed #2b4a6b;opacity:.5}',
      '.wgr .wgr-stop{position:absolute;top:12px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#fff;border:3px solid #2b4a6b;font-size:11px;line-height:16px;text-align:center;font-weight:700}',
      '.wgr .wgr-stop.done{background:#3fb56b;color:#fff;border-color:#23804a}',
      '.wgr .wgr-plane{position:absolute;top:0;font-size:26px;margin-left:-14px;transition:left .6s ease}',
      '.wgr .wgr-card{background:#fff;border:3px solid #2b4a6b;border-radius:12px;padding:14px;text-align:center;box-shadow:0 4px 0 #2b4a6b}',
      '.wgr .wgr-icon{font-size:52px;line-height:1.1}',
      '.wgr .wgr-q{font-size:18px;font-weight:600;margin:8px 0 14px;min-height:2.4em}',
      '.wgr .wgr-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '.wgr .wgr-opt{font:inherit;font-size:16px;padding:12px 8px;min-height:52px;border-radius:10px;border:3px solid #2b4a6b;background:#ffe9a8;color:#1d2b3a;cursor:pointer;touch-action:manipulation}',
      '.wgr .wgr-opt:hover,.wgr .wgr-opt.sel{background:#ffd45c}',
      '.wgr .wgr-opt:focus-visible{outline:3px solid #e2552f;outline-offset:2px}',
      '.wgr .wgr-opt .k{display:inline-block;font-size:12px;opacity:.6;margin-right:6px}',
      '.wgr .wgr-opt.right{background:#3fb56b;color:#fff;border-color:#23804a}',
      '.wgr .wgr-opt.wrong{background:#e2552f;color:#fff;border-color:#a3341a;animation:wgrShake .35s}',
      '.wgr .wgr-msg{min-height:24px;margin-top:12px;text-align:center;font-weight:600}',
      '.wgr .wgr-win{text-align:center;padding:18px 6px}',
      '.wgr .wgr-win .big{font-size:60px}',
      '@keyframes wgrShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}',
      '@media (max-width:380px){.wgr .wgr-opts{grid-template-columns:1fr}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function start(container, onWin) {
    injectStyle();
    var queue = shuffle(POOL).slice(0, GOAL);
    var correct = 0;
    var current = null;
    var options = [];
    var sel = 0;
    var locked = false;
    var won = false;
    var timer = null;

    var root = document.createElement('div');
    root.className = 'wgr';
    root.tabIndex = 0;
    root.innerHTML =
      '<h2>✈️ Weltreise</h2>' +
      '<p class="wgr-sub">Beantworte ' + GOAL + ' Reisefragen richtig. Falsche Antworten kommen später nochmal.</p>' +
      '<div class="wgr-route"><div class="wgr-line"></div><div class="wgr-plane">✈️</div></div>' +
      '<div class="wgr-body"></div>';
    container.innerHTML = '';
    container.appendChild(root);

    var route = root.querySelector('.wgr-route');
    var plane = root.querySelector('.wgr-plane');
    var body = root.querySelector('.wgr-body');
    var stops = [];
    for (var i = 0; i < GOAL; i++) {
      var st = document.createElement('div');
      st.className = 'wgr-stop';
      st.textContent = String(i + 1);
      st.style.left = ((i + 1) / GOAL * 100) + '%';
      route.appendChild(st);
      stops.push(st);
    }

    function updateRoute() {
      for (var i = 0; i < GOAL; i++) stops[i].classList.toggle('done', i < correct);
      plane.style.left = (correct / GOAL * 100) + '%';
    }

    function render() {
      updateRoute();
      if (correct >= GOAL) return finish();
      current = queue.shift();
      options = shuffle([current.a].concat(current.w));
      sel = 0;
      locked = false;
      var html = '<div class="wgr-card"><div class="wgr-icon">' + current.icon + '</div>' +
        '<div class="wgr-q">' + current.q + '</div><div class="wgr-opts">';
      options.forEach(function (o, i) {
        html += '<button type="button" class="wgr-opt" data-i="' + i + '"><span class="k">' + (i + 1) + '</span>' + o + '</button>';
      });
      html += '</div><div class="wgr-msg">Station ' + (correct + 1) + ' von ' + GOAL + '</div></div>';
      body.innerHTML = html;
      Array.prototype.forEach.call(body.querySelectorAll('.wgr-opt'), function (b) {
        b.addEventListener('click', function () { choose(+b.getAttribute('data-i')); });
      });
      highlight();
    }

    function highlight() {
      var btns = body.querySelectorAll('.wgr-opt');
      Array.prototype.forEach.call(btns, function (b, i) { b.classList.toggle('sel', i === sel); });
    }

    function choose(i) {
      if (locked || won || !current) return;
      locked = true;
      var btns = body.querySelectorAll('.wgr-opt');
      var msg = body.querySelector('.wgr-msg');
      var rightIdx = options.indexOf(current.a);
      btns[rightIdx].classList.add('right');
      if (i === rightIdx) {
        correct++;
        msg.textContent = 'Richtig! Weiter geht die Reise …';
      } else {
        btns[i].classList.add('wrong');
        msg.textContent = 'Leider falsch: ' + current.a + '. Die Frage kommt später nochmal.';
        queue.push(current);
      }
      timer = setTimeout(render, i === rightIdx ? 900 : 1800);
    }

    function finish() {
      if (won) return;
      won = true;
      body.innerHTML = '<div class="wgr-card wgr-win"><div class="big">🧳🌍</div>' +
        '<div class="wgr-q">Geschafft! Du bist einmal um die Welt gereist.</div></div>';
      document.removeEventListener('keydown', onKey);
      if (typeof onWin === 'function') onWin();
    }

    function onKey(e) {
      if (won || locked || !root.isConnected) return;
      var k = e.key;
      if (k >= '1' && k <= '4') { e.preventDefault(); choose(+k - 1); return; }
      if (k === 'ArrowRight' || k === 'ArrowDown') { sel = (sel + 1) % 4; highlight(); e.preventDefault(); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp') { sel = (sel + 3) % 4; highlight(); e.preventDefault(); }
      else if (k === 'Enter' || k === ' ') {
        if (document.activeElement && document.activeElement.classList.contains('wgr-opt')) return; // Button klickt selbst
        e.preventDefault(); choose(sel);
      }
    }
    document.addEventListener('keydown', onKey);

    render();

    return {
      stop: function () {
        clearTimeout(timer);
        document.removeEventListener('keydown', onKey);
        won = true;
      }
    };
  }

  window.WichtelGames = window.WichtelGames || {};
  window.WichtelGames.reisen = { title: 'Reisen: Weltreise-Quiz', start: start };
})();
