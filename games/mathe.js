/* Wichtel-Minispiel: Mathematik
   window.WichtelGames.mathe = { title, start(container, onWin) }
   5 zufällige Aufgaben (Rechnen, Zahlenfolge, Symbol-Rätsel, Textaufgabe).
   Ein falsches Ergebnis zeigt die Lösung und bringt eine neue Aufgabe; gewonnen bei 5 richtigen.
   start() gibt eine Aufräum-Funktion zurück (optional zu benutzen). */
(function () {
  "use strict";
  var NEED = 5;

  var CSS = "" +
    ".wm-math{--r:#b3262d;--g:#2f7d52;--gold:#f2c14e;--cream:#fff8ec;--ink:#2b1d14;--mut:#7a6656;" +
    "font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:var(--ink);background:var(--cream);" +
    "border:4px solid var(--ink);border-radius:16px;box-shadow:0 6px 0 rgba(0,0,0,.3);padding:16px 16px 14px;" +
    "max-width:380px;width:100%;margin:0 auto;box-sizing:border-box;text-align:center;user-select:none;-webkit-user-select:none}" +
    ".wm-math *{box-sizing:border-box}" +
    ".wm-math h2{margin:0 0 2px;font-size:20px}" +
    ".wm-math .wm-sub{margin:0 0 10px;color:var(--mut);font-size:13.5px}" +
    ".wm-math .wm-dots{display:flex;justify-content:center;gap:7px;margin:0 0 10px}" +
    ".wm-math .wm-dot{width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);background:#fff}" +
    ".wm-math .wm-dot.on{background:var(--gold)}" +
    ".wm-math .wm-kind{display:inline-block;background:var(--g);color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;margin-bottom:8px;letter-spacing:.3px}" +
    ".wm-math .wm-q{font-size:19px;line-height:1.45;min-height:58px;display:flex;align-items:center;justify-content:center;margin:0 0 10px;white-space:pre-line}" +
    ".wm-math .wm-q.big{font-size:26px;font-weight:700;letter-spacing:.5px}" +
    ".wm-math .wm-ans{height:52px;border:3px solid var(--ink);border-radius:10px;background:#fff;font-size:28px;font-weight:800;" +
    "display:flex;align-items:center;justify-content:center;margin:0 0 10px;font-variant-numeric:tabular-nums}" +
    ".wm-math .wm-ans.empty{color:#c9b9a6}" +
    ".wm-math .wm-ans.bad{animation:wmshake .35s;border-color:var(--r)}" +
    ".wm-math .wm-ans.good{border-color:var(--g);background:#e1f1e3}" +
    "@keyframes wmshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}" +
    ".wm-math .wm-msg{min-height:22px;font-size:14.5px;font-weight:600;margin:0 0 8px}" +
    ".wm-math .wm-msg.ok{color:var(--g)}.wm-math .wm-msg.err{color:var(--r)}" +
    ".wm-math .wm-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}" +
    ".wm-math .wm-pad button{font:inherit;font-size:22px;font-weight:700;height:50px;border:3px solid var(--ink);border-radius:10px;" +
    "background:#fff;color:var(--ink);box-shadow:0 4px 0 var(--ink);cursor:pointer;touch-action:manipulation;padding:0}" +
    ".wm-math .wm-pad button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}" +
    ".wm-math .wm-pad .ok{background:var(--r);color:#fff}" +
    ".wm-math .wm-pad .del{background:#efe3d2}" +
    ".wm-math .wm-pad button[disabled]{opacity:.5;cursor:default}" +
    ".wm-math .wm-win{font-size:44px;margin:6px 0 4px}";

  function injectCss() {
    if (document.getElementById("wm-math-css")) return;
    var s = document.createElement("style");
    s.id = "wm-math-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ---------- Aufgaben-Generatoren: { kind, q, a, big?, how } ---------- */
  function genRechnen() {
    var t = ri(0, 3), a, b, c;
    if (t === 0) { a = ri(3, 9); b = ri(4, 9); c = ri(2, 20);
      return { kind: "Kopfrechnen", q: a + " × " + b + " + " + c + " = ?", a: a * b + c, big: true, how: a + "×" + b + " = " + a * b + ", plus " + c }; }
    if (t === 1) { a = ri(4, 9); b = ri(3, 9); c = ri(2, a * b - 1);
      return { kind: "Kopfrechnen", q: a + " × " + b + " − " + c + " = ?", a: a * b - c, big: true, how: a + "×" + b + " = " + a * b + ", minus " + c }; }
    if (t === 2) { b = ri(3, 9); var q = ri(3, 12); c = ri(2, 15);
      return { kind: "Kopfrechnen", q: (b * q) + " : " + b + " + " + c + " = ?", a: q + c, big: true, how: (b * q) + ":" + b + " = " + q + ", plus " + c }; }
    a = ri(12, 49); b = ri(12, 49);
    return { kind: "Kopfrechnen", q: a + " + " + b + " = ?", a: a + b, big: true, how: a + " + " + b };
  }

  function genFolge() {
    var t = ri(0, 4), s = [], i, d, x;
    if (t === 0) { x = ri(1, 15); d = ri(3, 9); for (i = 0; i < 5; i++) s.push(x + i * d);
      return fol(s, x + 5 * d, "immer +" + d); }
    if (t === 1) { x = ri(1, 4); for (i = 0; i < 5; i++) s.push(x * Math.pow(2, i));
      return fol(s, x * 32, "immer ×2"); }
    if (t === 2) { x = ri(1, 10); d = ri(1, 2); s.push(x); for (i = 1; i < 5; i++) s.push(s[i - 1] + d + i - 1);
      return fol(s, s[4] + d + 4, "der Abstand wächst jedes Mal um 1"); }
    if (t === 3) { var a = ri(1, 3), b = ri(2, 4); s = [a, b]; for (i = 2; i < 6; i++) s.push(s[i - 1] + s[i - 2]);
      return fol(s, s[4] + s[5], "jede Zahl ist die Summe der zwei davor"); }
    x = ri(80, 99); d = ri(4, 9); for (i = 0; i < 5; i++) s.push(x - i * d);
    return fol(s, x - 5 * d, "immer −" + d);
  }
  function fol(s, a, how) { return { kind: "Zahlenfolge", q: s.join(", ") + ", ?", a: a, big: true, how: how }; }

  function genSymbol() {
    var sy = pick([["🎁", "⭐"], ["🎄", "🔔"], ["⛄", "🍪"], ["🦌", "🕯️"]]);
    var A = ri(2, 9), B = ri(2, 9);
    var t = ri(0, 1);
    if (t === 0) return { kind: "Symbol-Rätsel",
      q: sy[0] + " + " + sy[0] + " = " + 2 * A + "\n" + sy[0] + " + " + sy[1] + " = " + (A + B) + "\n" + sy[1] + " = ?",
      a: B, how: sy[0] + " = " + A + ", also " + sy[1] + " = " + B };
    return { kind: "Symbol-Rätsel",
      q: sy[0] + " + " + sy[0] + " + " + sy[0] + " = " + 3 * A + "\n" + sy[1] + " − " + sy[0] + " = " + (B) + "\n" + sy[1] + " = ?",
      a: A + B, how: sy[0] + " = " + A + ", also " + sy[1] + " = " + (A + B) };
  }

  function genText() {
    var t = ri(0, 4), a, b, c;
    if (t === 0) { a = ri(2, 6); b = ri(2, 5);
      return { kind: "Knobelei", q: a + " Rentiere und " + b + " Wichtel stehen im Schnee. Wie viele Beine sind das zusammen?",
        a: a * 4 + b * 2, how: a + "×4 + " + b + "×2" }; }
    if (t === 1) { b = ri(3, 6); c = ri(3, 8); a = b * c;
      return { kind: "Knobelei", q: a + " Plätzchen werden gerecht auf " + b + " Personen verteilt. Wie viele bekommt jede Person?",
        a: c, how: a + " : " + b }; }
    if (t === 2) { a = ri(3, 8); b = ri(2, 5);
      return { kind: "Knobelei", q: "Ein Wichtel packt " + a + " Geschenke pro Stunde. Wie viele schafft er in " + b + " Stunden?",
        a: a * b, how: a + " × " + b }; }
    if (t === 3) { a = ri(4, 7); c = ri(2, 4);
      return { kind: "Knobelei", q: "Beim Wichteln sind " + a + " Leute. Jede Person bringt " + c + " Kerzen mit. Wie viele Kerzen gibt es?",
        a: a * c, how: a + " × " + c }; }
    a = ri(2, 9); b = ri(5, 15);
    return { kind: "Knobelei", q: "Ein Lebkuchenhaus hat " + a + " Fenster mit je 2 Fensterläden. Dazu kommen " + b + " Zuckerperlen. Wie viele Fensterläden und Zuckerperlen sind das zusammen?",
      a: a * 2 + b, how: a + "×2 + " + b };
  }

  var GENS = [genRechnen, genFolge, genSymbol, genText];

  function plan() {
    // jeder Typ mindestens einmal, dazu ein zufälliger fünfter
    var p = GENS.slice();
    p.push(pick([genRechnen, genFolge]));
    for (var i = p.length - 1; i > 0; i--) { var j = ri(0, i), t = p[i]; p[i] = p[j]; p[j] = t; }
    return p;
  }

  function start(container, onWin) {
    injectCss();
    var won = false, solved = 0, cur = null, input = "", locked = false, queue = plan(), qi = 0, timers = [];
    container.innerHTML = "";
    var root = document.createElement("div");
    root.className = "wm-math";
    root.innerHTML =
      '<h2>🔢 Mathe-Wichtel</h2>' +
      '<p class="wm-sub">Löse ' + NEED + ' Aufgaben richtig.</p>' +
      '<div class="wm-dots"></div>' +
      '<div class="wm-kind"></div>' +
      '<div class="wm-q"></div>' +
      '<div class="wm-ans empty">?</div>' +
      '<div class="wm-msg"></div>' +
      '<div class="wm-pad"></div>';
    container.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var dots = $(".wm-dots"), kindEl = $(".wm-kind"), qEl = $(".wm-q"), ansEl = $(".wm-ans"), msgEl = $(".wm-msg"), pad = $(".wm-pad");

    for (var i = 0; i < NEED; i++) { var d = document.createElement("span"); d.className = "wm-dot"; dots.appendChild(d); }
    ["7", "8", "9", "4", "5", "6", "1", "2", "3", "⌫", "0", "OK"].forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = k; b.dataset.k = k;
      if (k === "OK") b.className = "ok";
      if (k === "⌫") { b.className = "del"; b.setAttribute("aria-label", "Löschen"); }
      pad.appendChild(b);
    });
    pad.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      press(b.dataset.k);
    });

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function render() {
      ansEl.textContent = input || "?";
      ansEl.classList.toggle("empty", !input);
    }
    function next() {
      var g = queue[qi % queue.length]; qi++;
      if (qi % queue.length === 0) queue = plan();
      cur = g();
      kindEl.textContent = cur.kind;
      qEl.textContent = cur.q;
      qEl.classList.toggle("big", !!cur.big);
      input = ""; locked = false;
      ansEl.classList.remove("bad", "good");
      msgEl.textContent = ""; msgEl.className = "wm-msg";
      render();
    }
    function press(k) {
      if (won || locked) return;
      if (k === "⌫") { input = input.slice(0, -1); render(); return; }
      if (k === "OK") { check(); return; }
      if (/^\d$/.test(k) && input.length < 4) { input = (input === "0" ? "" : input) + k; render(); }
    }
    function check() {
      if (!input) return;
      locked = true;
      if (parseInt(input, 10) === cur.a) {
        solved++;
        dots.children[solved - 1].classList.add("on");
        ansEl.classList.add("good");
        msgEl.className = "wm-msg ok";
        msgEl.textContent = pick(["Richtig! 🎉", "Super! ⭐", "Genau! 🎄", "Stimmt! 👏"]);
        if (solved >= NEED) later(win, 700); else later(next, 800);
      } else {
        ansEl.classList.remove("bad"); void ansEl.offsetWidth; ansEl.classList.add("bad");
        msgEl.className = "wm-msg err";
        msgEl.textContent = "Leider nicht. Richtig wäre " + cur.a + (cur.how ? " (" + cur.how + ")" : "") + ". Neue Aufgabe!";
        later(next, 2600);
      }
    }
    function win() {
      if (won) return;
      won = true;
      cleanupKeys();
      root.innerHTML = '<div class="wm-win">🏆</div><h2>Geschafft!</h2><p class="wm-sub">Alle ' + NEED + ' Mathe-Aufgaben gelöst.</p>';
      try { if (typeof onWin === "function") onWin(); } catch (e) { setTimeout(function () { throw e; }); }
    }

    function onKey(e) {
      if (won) return;
      var t = e.target;
      if (t && t !== document.body && !root.contains(t) && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!root.isConnected) { cleanupKeys(); return; }
      var k = e.key;
      if (/^\d$/.test(k)) press(k);
      else if (k === "Backspace" || k === "Delete") press("⌫");
      else if (k === "Enter") press("OK");
      else return;
      e.preventDefault(); e.stopPropagation();
    }
    function cleanupKeys() { document.removeEventListener("keydown", onKey, true); }
    document.addEventListener("keydown", onKey, true);

    next();
    return function cleanup() {
      cleanupKeys();
      timers.forEach(clearTimeout);
      won = true;
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.WichtelGames = window.WichtelGames || {};
  window.WichtelGames.mathe = { title: "Mathematik", icon: "🔢", start: start };
})();
