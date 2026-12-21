/* Wichtel-Aufgabe: Schach – drei „Matt in 1“-Rätsel. Keine Abhängigkeiten. */
(function () {
  "use strict";

  // Alle Stellungen mit python-chess geprüft: genau ein Mattzug, "moves" = alle legalen Züge von Weiß.
  var PUZZLES = [{"fen":"6k1/5ppp/8/8/8/8/5PPP/R5K1","tipp":"Die eigenen Bauern versperren dem König den Weg.","moves":{"g1":["h1","f1"],"a1":["a8","a7","a6","a5","a4","a3","a2","f1","e1","d1","c1","b1"],"h2":["h3","h4"],"g2":["g3","g4"],"f2":["f3","f4"]},"mate":["a1a8"]},{"fen":"7k/8/5K2/8/8/8/8/6Q1","tipp":"Der weiße König deckt die Fluchtfelder.","moves":{"f6":["f7","e7","g6","e6","g5","f5","e5"],"g1":["g8","g7","a7","g6","b6","g5","c5","g4","d4","g3","e3","h2","g2","f2","h1","f1","e1","d1","c1","b1","a1"]},"mate":["g1g7"]},{"fen":"6rk/6pp/8/6N1/8/8/8/6K1","tipp":"Der König hat keinen Platz zum Atmen.","moves":{"g5":["h7","f7","e6","e4","h3","f3"],"g1":["h2","g2","f2","h1","f1"]},"mate":["g5f7"]},{"fen":"5rk1/5p1p/5PpQ/8/8/8/8/6K1","tipp":"Der Bauer auf f6 hilft mit.","moves":{"h6":["f8","h7","g7","g6","h5","g5","h4","f4","h3","e3","h2","d2","h1","c1"],"g1":["h2","g2","f2","h1","f1"]},"mate":["h6g7"]},{"fen":"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR","tipp":"Ein Klassiker aus der Eröffnung: f7 ist schwach.","moves":{"h5":["h7","f7","h6","g6","g5","f5","e5","h4","g4","h3","f3","e2","d1"],"c4":["f7","e6","a6","d5","b5","d3","b3","e2","f1"],"g1":["h3","f3","e2"],"e1":["e2","f1","d1"],"b1":["c3","a3"],"h2":["h3","h4"],"g2":["g3","g4"],"f2":["f3","f4"],"d2":["d3","d4"],"c2":["c3"],"b2":["b3","b4"],"a2":["a3","a4"]},"mate":["h5f7"]}];
  var COUNT = 3;

  var GLYPH = { k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
  var NAME = { k: "König", q: "Dame", r: "Turm", b: "Läufer", n: "Springer", p: "Bauer" };
  var MIT = { k: "dem König", q: "der Dame", r: "dem Turm", b: "dem Läufer", n: "dem Springer", p: "dem Bauern" };
  var FILES = "abcdefgh";

  var CSS =
    ".wg-schach{font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#2b1d14;max-width:420px;margin:0 auto;text-align:center;user-select:none;-webkit-user-select:none}" +
    ".wg-schach h3{margin:0 0 4px;font-size:1.25rem}" +
    ".wg-schach .wg-sub{margin:0 0 10px;color:#7a6656;font-size:.95rem}" +
    ".wg-schach .wg-dots{display:flex;gap:6px;justify-content:center;margin:0 0 10px}" +
    ".wg-schach .wg-dot{width:12px;height:12px;border-radius:50%;background:#d8cbb8}" +
    ".wg-schach .wg-dot.on{background:#2f7d52}.wg-schach .wg-dot.cur{background:#f2c14e}" +
    ".wg-schach .wg-wrap{position:relative;width:min(92vw,380px);margin:0 auto}" +
    ".wg-schach .wg-board{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:100%;aspect-ratio:1/1;border:4px solid #5a3b26;border-radius:6px;overflow:hidden;outline:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
    ".wg-schach .wg-board:focus-visible{box-shadow:0 0 0 3px #f2c14e,0 4px 14px rgba(0,0,0,.25)}" +
    ".wg-schach .wg-sq{position:relative;min-width:0;min-height:0;overflow:hidden;border:0;padding:0;margin:0;display:flex;align-items:center;justify-content:center;font-size:min(8.5vw,36px);line-height:1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
    ".wg-schach .wg-l{background:#f0d9b5}.wg-schach .wg-d{background:#b58863}" +
    ".wg-schach .wg-sq.sel{background:#f2c14e}" +
    ".wg-schach .wg-sq.last{box-shadow:inset 0 0 0 100px rgba(242,193,78,.45)}" +
    ".wg-schach .wg-sq.cursor{box-shadow:inset 0 0 0 3px #1f5e3b}" +
    ".wg-schach .wg-sq.hint{animation:wgPulse 1s ease-in-out 3}" +
    ".wg-schach .wg-sq.bad{background:#d9434a}.wg-schach .wg-sq.good{background:#4fae6f}" +
    ".wg-schach .wg-sq.tgt::after{content:'';position:absolute;width:30%;height:30%;border-radius:50%;background:rgba(31,94,59,.45)}" +
    ".wg-schach .wg-sq.tgt.cap::after{width:84%;height:84%;background:transparent;border:4px solid rgba(31,94,59,.5);box-sizing:border-box}" +
    ".wg-schach .wg-pc{position:relative;z-index:1;pointer-events:none}" +
    ".wg-schach .wg-w{color:#fff;text-shadow:0 0 1px #000,0 0 1px #000,1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000}" +
    ".wg-schach .wg-b{color:#1b1410}" +
    ".wg-schach .wg-co{position:absolute;font-size:9px;font-weight:700;opacity:.7;pointer-events:none}" +
    ".wg-schach .wg-co.f{right:2px;bottom:1px}.wg-schach .wg-co.r{left:2px;top:1px}" +
    ".wg-schach .wg-msg{min-height:2.6em;margin:10px 0 6px;font-weight:600}" +
    ".wg-schach .wg-msg.ok{color:#1f5e3b}.wg-schach .wg-msg.no{color:#b3262d}" +
    ".wg-schach .wg-btn{font:inherit;font-weight:600;border:0;border-radius:999px;padding:8px 16px;margin:2px;background:#1f5e3b;color:#fff;cursor:pointer}" +
    ".wg-schach .wg-btn.alt{background:#e9dcc7;color:#2b1d14}" +
    ".wg-schach .wg-help{font-size:.8rem;color:#7a6656;margin-top:8px}" +
    "@keyframes wgPulse{50%{box-shadow:inset 0 0 0 100px rgba(242,193,78,.85)}}";

  function injectCss() {
    if (document.getElementById("wg-schach-css")) return;
    var s = document.createElement("style");
    s.id = "wg-schach-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function parseFen(fen) {
    var b = {}, rows = fen.split("/");
    for (var r = 0; r < 8; r++) {
      var f = 0;
      for (var i = 0; i < rows[r].length; i++) {
        var c = rows[r][i];
        if (/\d/.test(c)) { f += +c; continue; }
        b[FILES[f] + (8 - r)] = { t: c.toLowerCase(), w: c === c.toUpperCase() };
        f++;
      }
    }
    return b;
  }

  function pick(n) {
    // n zufällige Rätsel, Reihenfolge nach Schwierigkeit (Index) beibehalten.
    var idx = PUZZLES.map(function (_, i) { return i; });
    for (var i = idx.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = idx[i]; idx[i] = idx[j]; idx[j] = t;
    }
    return idx.slice(0, n).sort(function (a, b) { return a - b; }).map(function (i) { return PUZZLES[i]; });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function start(container, onWin) {
    injectCss();
    container.innerHTML = "";
    var won = false, timers = [];
    var list = pick(COUNT), cur = 0, misses = 0;
    var pos, puzzle, sel = null, locked = false, cursor = "e4", last = null;

    var root = el("div", "wg-schach");
    root.appendChild(el("h3", null, "♞ Schach-Aufgabe"));
    var sub = el("p", "wg-sub", "Weiß ist am Zug und setzt in einem Zug matt.");
    root.appendChild(sub);
    var dots = el("div", "wg-dots");
    root.appendChild(dots);
    var wrap = el("div", "wg-wrap");
    var board = el("div", "wg-board");
    board.tabIndex = 0;
    board.setAttribute("role", "grid");
    board.setAttribute("aria-label", "Schachbrett");
    wrap.appendChild(board);
    root.appendChild(wrap);
    var msg = el("div", "wg-msg");
    msg.setAttribute("aria-live", "polite");
    root.appendChild(msg);
    var hintBtn = el("button", "wg-btn alt", "💡 Tipp");
    hintBtn.type = "button";
    root.appendChild(hintBtn);
    root.appendChild(el("div", "wg-help", "Tippe eine weiße Figur an, dann das Zielfeld. Tastatur: Pfeiltasten + Enter, Esc zum Abwählen."));
    container.appendChild(root);

    var squares = {};
    for (var r = 8; r >= 1; r--) {
      for (var f = 0; f < 8; f++) {
        var sq = FILES[f] + r;
        var b = el("button", "wg-sq " + ((f + r) % 2 ? "wg-d" : "wg-l"));
        b.type = "button";
        b.tabIndex = -1;
        b.dataset.sq = sq;
        squares[sq] = b;
        board.appendChild(b);
      }
    }

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function say(text, kind) { msg.textContent = text; msg.className = "wg-msg" + (kind ? " " + kind : ""); }

    function render() {
      var targets = sel ? (puzzle.moves[sel] || []) : [];
      Object.keys(squares).forEach(function (sq) {
        var b = squares[sq], p = pos[sq];
        b.classList.remove("good", "bad");
        b.classList.toggle("sel", sq === sel);
        b.classList.toggle("tgt", targets.indexOf(sq) >= 0);
        b.classList.toggle("cap", targets.indexOf(sq) >= 0 && !!p);
        b.classList.toggle("last", !!last && (sq === last[0] || sq === last[1]));
        b.classList.toggle("cursor", kbMode && sq === cursor);
        b.innerHTML = "";
        if (p) b.appendChild(el("span", "wg-pc " + (p.w ? "wg-w" : "wg-b"), GLYPH[p.t] + "\uFE0E"));
        if (sq[1] === "1") b.appendChild(el("span", "wg-co f", sq[0]));
        if (sq[0] === "a") b.appendChild(el("span", "wg-co r", sq[1]));
        b.setAttribute("aria-label", sq + (p ? ", " + (p.w ? "weißer " : "schwarzer ") + NAME[p.t] : ""));
      });
      dots.innerHTML = "";
      for (var i = 0; i < list.length; i++) dots.appendChild(el("span", "wg-dot" + (i < cur ? " on" : i === cur ? " cur" : "")));
    }

    function load() {
      puzzle = list[cur];
      pos = parseFen(puzzle.fen);
      sel = null; last = null; locked = false; misses = 0;
      hintBtn.disabled = false;
      Object.keys(squares).forEach(function (q) { squares[q].classList.remove("hint"); });
      sub.textContent = "Rätsel " + (cur + 1) + " von " + list.length + ": Weiß zieht und setzt matt.";
      say("");
      render();
    }

    function doMove(from, to) {
      var p = pos[from];
      delete pos[from];
      pos[to] = p;
      // Rochade (kommt in den Rätseln nicht als Lösung vor, aber falls jemand sie spielt)
      if (p.t === "k" && Math.abs(FILES.indexOf(from[0]) - FILES.indexOf(to[0])) === 2) {
        var rank = from[1], kingside = to[0] === "g";
        var rf = (kingside ? "h" : "a") + rank, rt = (kingside ? "f" : "d") + rank;
        pos[rt] = pos[rf]; delete pos[rf];
      }
    }

    function tryMove(from, to) {
      locked = true;
      sel = null;
      doMove(from, to);
      last = [from, to];
      render();
      if (puzzle.mate.indexOf(from + to) >= 0) {
        squares[to].classList.add("good");
        var done = cur + 1 >= list.length;
        say(done ? "Schachmatt! 🎉 Alle Rätsel gelöst!" : "Schachmatt! ✓ Weiter geht's …", "ok");
        later(function () {
          cur++;
          if (!done) { load(); return; }
          render();
          hintBtn.disabled = true;
          if (!won) { won = true; if (typeof onWin === "function") onWin(); }
        }, 1300);
      } else {
        misses++;
        squares[to].classList.add("bad");
        say(misses >= 2 ? "Leider kein Matt. Schau mal auf den Tipp! 💡" : "Leider kein Matt – der König kann noch entkommen. Nochmal!", "no");
        later(function () { pos = parseFen(puzzle.fen); last = null; locked = false; render(); }, 1100);
      }
    }

    function activate(sq) {
      if (locked || won) return;
      var p = pos[sq];
      if (sel && (puzzle.moves[sel] || []).indexOf(sq) >= 0) { tryMove(sel, sq); return; }
      if (p && p.w && puzzle.moves[sq]) { sel = sq === sel ? null : sq; }
      else if (p && p.w) { sel = null; say("Diese Figur kann gerade nicht ziehen."); }
      else { sel = null; }
      render();
    }

    var kbMode = false;
    board.addEventListener("click", function (e) {
      var t = e.target.closest(".wg-sq");
      if (!t) return;
      kbMode = false;
      cursor = t.dataset.sq;
      activate(t.dataset.sq);
    });
    board.addEventListener("keydown", function (e) {
      var f = FILES.indexOf(cursor[0]), r = +cursor[1];
      var k = e.key;
      if (k === "ArrowLeft") f = Math.max(0, f - 1);
      else if (k === "ArrowRight") f = Math.min(7, f + 1);
      else if (k === "ArrowUp") r = Math.min(8, r + 1);
      else if (k === "ArrowDown") r = Math.max(1, r - 1);
      else if (k === "Enter" || k === " ") { e.preventDefault(); kbMode = true; activate(cursor); return; }
      else if (k === "Escape") { sel = null; render(); return; }
      else return;
      e.preventDefault();
      kbMode = true;
      cursor = FILES[f] + r;
      render();
    });
    board.addEventListener("focus", function () {
      if (!kbMode) { kbMode = true; if (sel) cursor = sel; render(); }
    });
    board.addEventListener("blur", function () { kbMode = false; render(); });

    hintBtn.addEventListener("click", function () {
      if (locked || won) return;
      var from = puzzle.mate[0].slice(0, 2);
      say("Tipp: " + puzzle.tipp + " Zieh mit " + MIT[pos[from].t] + ".");
      var b = squares[from];
      b.classList.remove("hint"); void b.offsetWidth; b.classList.add("hint");
    });

    load();

    return function cleanup() { timers.forEach(clearTimeout); container.innerHTML = ""; };
  }

  window.WichtelGames = window.WichtelGames || {};
  window.WichtelGames.schach = { title: "Schach", start: start };
})();
