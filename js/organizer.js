"use strict";
function parseInput(text){
  const people = [], matrix = []; let inMatrix = false;
  for (const raw of text.split(/\r?\n/)){
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (/^(matrix|matrize|ausschl(ü|ue)sse)\s*:?\s*$/i.test(line)){ inMatrix = true; continue; }
    if (inMatrix){
      const row = line.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (row.length && row.every(n => n === 0 || n === 1)) matrix.push(row);
      continue;
    }
    const parts = line.split(/[,;\t]/).map(s => s.trim());
    const name = parts[0];
    if (!name || /^name$/i.test(name)) continue;
    const email = (parts.find((p,i) => i>0 && p.includes("@")) || "");
    people.push({name, email});
  }
  return {people, matrix};
}

function findDraw(n, blocked){
  for (let tries = 0; tries < 50000; tries++){
    const p = [...Array(n).keys()];
    for (let i = n-1; i > 0; i--){ const j = randInt(i+1); [p[i],p[j]] = [p[j],p[i]]; }
    if (p.every((t,i) => !blocked(i,t))) return p;
  }
  return null;
}

async function verifyDraw(perm, names, links, blocked, room){
  const n = names.length, give = Array(n).fill(0), get = Array(n).fill(0);
  if (perm.length !== n || links.length !== n) return {ok:false, reason:"falsche Anzahl"};
  for (let i = 0; i < n; i++){
    let d;
    try { d = await unseal(links[i].url.split("#w=")[1]); } catch { return {ok:false, reason:`Link ${i + 1} nicht lesbar`}; }
    if (d.m !== i || d.r !== room) return {ok:false, reason:`Link ${i + 1} gehört nicht zur richtigen Person`};
    if (!Number.isInteger(d.t) || d.t < 0 || d.t >= n) return {ok:false, reason:`Link ${i + 1} ohne gültiges Los`};
    if (d.t !== perm[i]) return {ok:false, reason:`Link ${i + 1} passt nicht zur Auslosung`};
    if (d.t === i) return {ok:false, reason:`${names[i]} hat sich selbst gezogen`};
    if (blocked(i, d.t)) return {ok:false, reason:`${names[i]} hat einen ausgeschlossenen Partner gezogen`};
    if (JSON.stringify(d.n) !== JSON.stringify(names)) return {ok:false, reason:`Namensliste in Link ${i + 1} weicht ab`};
    give[i]++; get[d.t]++;
  }
  if (!give.every(c => c === 1)) return {ok:false, reason:"jemand verschenkt nicht genau 1 Geschenk"};
  if (!get.every(c => c === 1)) return {ok:false, reason:"jemand bekommt nicht genau 1 Geschenk"};
  return {ok:true};
}

function initOrganizer(){
  $("#org").classList.remove("hidden");
  const input = $("#input"), peopleEl = $("#people"), parseMsg = $("#parseMsg");
  const drawBtn = $("#drawBtnOrg"), redrawBtn = $("#redrawBtn"), drawMsg = $("#drawMsg");
  let state = {people:[], matrix:[], valid:false};
  let links = null, backupText = null;
  const base = location.href.split("#")[0];

  function msg(el, kind, html){ el.innerHTML = html ? `<div class="msg ${kind}">${html}</div>` : ""; }
  const esc = s => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function blockedFn(matrix){ return (i,j) => i === j || (matrix[i] && matrix[i][j] === 1) ; }

  function refresh(){
    state = {...parseInput(input.value), valid:false};
    const {people, matrix} = state;
    peopleEl.innerHTML = people.map((p,i) => {
      const c = colorOf(i);
      return `<span class="chip"><span class="dot" style="background:${c.body};box-shadow:inset 0 -6px 0 ${c.hat}"></span>${esc(p.name)}${p.email ? ` <small>✉︎</small>` : ""}</span>`;
    }).join("");
    if (!people.length){ msg(parseMsg, "", ""); drawBtn.disabled = true; return; }
    const names = people.map(p => p.name.toLowerCase());
    const dup = names.find((n,i) => names.indexOf(n) !== i);
    if (dup){ msg(parseMsg, "err", `Der Name <b>${esc(dup)}</b> kommt doppelt vor. Bitte mach die Namen eindeutig.`); drawBtn.disabled = true; return; }
    if (people.length < 3){ msg(parseMsg, "err", "Für eine geheime Auslosung braucht ihr mindestens 3 Personen."); drawBtn.disabled = true; return; }
    if (matrix.length && (matrix.length !== people.length || matrix.some(r => r.length !== people.length))){
      msg(parseMsg, "err", `Die Matrix muss ${people.length}×${people.length} groß sein (eine Zeile und Spalte pro Person).`); drawBtn.disabled = true; return;
    }
    const bl = blockedFn(matrix);
    const pairs = [];
    for (let i=0;i<people.length;i++) for (let j=i+1;j<people.length;j++)
      if (bl(i,j) || bl(j,i)) pairs.push(`${esc(people[i].name)} &amp; ${esc(people[j].name)}`);
    if (!findDraw(people.length, bl)){ msg(parseMsg, "err", "Mit diesen Ausschlüssen ist keine Auslosung möglich. Bitte lockere die Matrix etwas."); drawBtn.disabled = true; return; }
    state.valid = true;
    msg(parseMsg, "ok", `<b>${people.length} Personen</b> machen mit. Niemand kann sich selbst ziehen.` +
      (pairs.length ? `<br>Ziehen sich nicht gegenseitig: ${pairs.join(", ")}.` : ""));
    drawBtn.disabled = !!links;
  }

  input.addEventListener("input", () => { if (!links) refresh(); });
  $("#file").addEventListener("change", async e => {
    const f = e.target.files[0]; if (!f) return;
    input.value = await f.text(); e.target.value = "";
    if (links){ msg(drawMsg, "warn", "Es gibt schon eine Auslosung. Klick auf <b>Neu auslosen</b>, wenn du mit der neuen Liste losen willst."); }
    else refresh();
  });

  drawBtn.addEventListener("click", async () => {
    refresh(); if (!state.valid) return;
    const {people, matrix} = state;
    const perm = findDraw(people.length, blockedFn(matrix));
    if (!perm){ msg(drawMsg, "err", "Das hat nicht geklappt, bitte nochmal versuchen."); return; }
    const names = people.map(p => p.name);
    const room = b64u(crypto.getRandomValues(new Uint8Array(12)));
    links = [];
    for (let i=0;i<people.length;i++){
      const token = await seal({v:2, n:names, m:i, t:perm[i], r:room});
      links.push({name:people[i].name, email:people[i].email, url:`${base}#w=${token}`});
    }
    // Prüfung: jede Person verschenkt genau einmal und bekommt genau einmal, niemand sich selbst, keine ausgeschlossenen Paare.
    // Geprüft wird an den fertigen Links selbst (sie werden wieder entschlüsselt), nicht nur an der Rohauslosung.
    const check = await verifyDraw(perm, names, links, blockedFn(matrix), room);
    if (!check.ok){
      links = null; backupText = null; perm.fill(-1);
      msg(drawMsg, "err", `Die Prüfung der Auslosung ist fehlgeschlagen (${esc(check.reason)}). Es wurden keine Links erzeugt. Bitte nochmal auslosen.`);
      return;
    }
    // Klartext nur für die Notfall-Datei im Speicher halten (wird nirgends angezeigt)
    backupText = "NOTFALL-DATEI: WER WICHTELT WEN\n" +
      "Achtung: Diese Datei verrät die komplette Zuordnung. Nicht ansehen, wenn du dich überraschen lassen willst!\n" +
      "Nur öffnen, wenn ein Link verloren gegangen ist oder etwas nicht funktioniert.\n\n" +
      names.map((n, i) => `${n}  →  beschenkt  →  ${names[perm[i]]}`).join("\n") + "\n";
    // forget the raw result: only the sealed links (and the sealed backup text) remain
    perm.fill(-1);
    input.readOnly = true; drawBtn.disabled = true; redrawBtn.classList.remove("hidden");
    msg(drawMsg, "ok", `Fertig ausgelost! 🎉 Geprüft: Alle ${names.length} Personen verschenken genau 1 Geschenk und bekommen genau 1, niemand zieht sich selbst oder den Partner, und alle ${names.length} Links lassen sich korrekt öffnen.<br>Niemand außer den Beschenkenden erfährt das Ergebnis.`);
    renderLinks();
  });

  let redrawArmed = false;
  redrawBtn.addEventListener("click", () => {
    if (!redrawArmed){
      redrawArmed = true; redrawBtn.textContent = "⚠️ Wirklich? Alte Links werden ungültig – nochmal klicken";
      setTimeout(() => { redrawArmed = false; redrawBtn.textContent = "↺ Neu auslosen"; }, 5000);
      return;
    }
    redrawArmed = false; redrawBtn.textContent = "↺ Neu auslosen";
    links = null; backupText = null; input.readOnly = false; redrawBtn.classList.add("hidden");
    $("#linksCard").classList.add("hidden"); msg(drawMsg,"",""); refresh();
  });

  function renderLinks(){
    $("#linksCard").classList.remove("hidden");
    const greet = n => `Hallo ${n}! 🎄 Hier ist dein persönlicher Wichtel-Link. Im Домик warten 6 Aufgaben auf dich, danach darfst du dein Los aus dem Topf ziehen. Der Link ist nur für dich! 🤫\n\n`;
    $("#links").innerHTML = links.map((l,i) => {
      const c = colorOf(i);
      const wa = `https://wa.me/?text=${encodeURIComponent(greet(l.name) + l.url)}`;
      const mail = l.email ? `mailto:${encodeURIComponent(l.email)}?subject=${encodeURIComponent("Dein Wichtel-Los 🎁")}&body=${encodeURIComponent(greet(l.name) + l.url)}` : "";
      return `<div class="lrow"><div class="who"><span class="dot" style="background:${c.body};box-shadow:inset 0 -6px 0 ${c.hat}"></span>${esc(l.name)}</div>
        <div class="acts">
          <a class="btn small green" data-i="${i}" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>
          ${mail ? `<a class="btn small" data-i="${i}" href="${mail}">✉︎ E-Mail</a>` : ""}
          <button class="btn small" data-copy="${i}">🔗 Kopieren</button>
        </div></div>`;
    }).join("");
    $("#links").querySelectorAll("[data-i]").forEach(a => a.addEventListener("click", () => a.classList.add("done")));
    $("#links").querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
      const l = links[+b.dataset.copy];
      try { await navigator.clipboard.writeText(greet(l.name) + l.url); b.textContent = "✓ Kopiert"; b.classList.add("done"); }
      catch { msg($("#linkMsg"), "warn", `Kopieren hat nicht geklappt. Hier der Link für ${esc(l.name)}:<br><code style="word-break:break-all">${esc(l.url)}</code>`); }
    }));
    if (location.protocol === "file:")
      msg($("#linkMsg"), "warn", "Achtung: Du hast die Seite als Datei geöffnet. Die Links funktionieren nur, wenn die Seite im Internet liegt (z.&nbsp;B. GitHub Pages).");
  }

  let dlArmed = false;
  $("#backupBtn").addEventListener("click", () => {
    if (!backupText) return;
    const b = $("#backupBtn");
    if (!dlArmed){
      dlArmed = true; b.textContent = "⚠️ Die Datei verrät alles! Wirklich? Nochmal klicken";
      setTimeout(() => { dlArmed = false; b.textContent = "🆘 Notfall-Datei: wer wichtelt wen"; }, 6000);
      return;
    }
    dlArmed = false; b.textContent = "🆘 Notfall-Datei: wer wichtelt wen";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([backupText], {type:"text/plain;charset=utf-8"}));
    a.download = "wichtel-notfall-zuordnung.txt"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  $("#saveBtn").addEventListener("click", () => {
    if (!links) return;
    const txt = "Wichtel-Links (jeden Link nur an die genannte Person schicken!)\n\n" + links.map(l => `${l.name}:\n${l.url}\n`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], {type:"text/plain"}));
    a.download = "wichtel-links.txt"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  $("#demoBtn").addEventListener("click", async () => {
    const real = parseInput(input.value).people.map(p => p.name).slice(0, 9);
    const names = ["Du (Test)", ...(real.length ? real : ["Oma","Opa","Mama","Papa","Lena"])];
    const token = await seal({v:2, n:names, m:0, t:-1, demo:1, r:"demo"});
    $("#org").classList.add("hidden"); window.scrollTo(0,0);
    initGame(token);
  });

  const live = window.WICHTEL_CONFIG && window.WICHTEL_CONFIG.firebase;
  msg($("#liveMsg"), live ? "ok" : "warn", live
    ? "Live-Modus ist eingerichtet: Alle sehen sich im Haus gegenseitig herumlaufen."
    : "Live-Modus ist noch nicht eingerichtet (config.js). Das Spiel läuft dann nur für jede Person allein.");
  refresh();
}
