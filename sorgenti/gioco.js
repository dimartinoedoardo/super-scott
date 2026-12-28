// Schermate, comandi e ciclo principale.
(() => {
  const cv = document.getElementById('gioco'), c = cv.getContext('2d'), W = CFG.VW, H = CFG.VH, D = CFG.DMG, F = CFG.FOOD, S = CFG.T;
  const G = window.GIOCO = { scr: 'load', t: 0, st: 0, sel: 0, m: 0, w: null, idx: 0, open: 1, pg: 0, back: 'title' };
  try { G.open = clamp(parseInt(localStorage.getItem('superscott-livelli')) || 1, 1, 6); } catch (e) { }
  G.sel = G.open - 1;
  const save = () => { try { localStorage.setItem('superscott-livelli', G.open); } catch (e) { } };
  let scale = 1; const fit = () => { const k = Math.min(innerWidth / W, innerHeight / H), d = Math.min(2, window.devicePixelRatio || 1); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; scale = clamp(k * d, 0.5, 3); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const r = clamp(Math.ceil(scale * 4) / 4, 0.75, 2); if (r !== RES) { RES = r; SPR.clear(); TERRE.clear(); } G.scale = scale; };
  const TERRE = new Map(); // terreni fissi delle schermate
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 120); }); fit();
  const film = document.getElementById('grana'); film.style.backgroundImage = grana();
  const go = s => { G.scr = s; G.st = 0; G.m = 0; film.hidden = s === 'credits'; };
  const start = i => { G.idx = i; G.w = new World(i); go(i < 0 ? 'play' : 'card'); };
  const manual = b => { G.back = b; G.pg = 0; go('manual'); }, ui = () => Sound.play('ui');
  // Schermo intero vero: sparisce anche la barra del browser. Esc esce; se si sta giocando, mette in pausa.
  const doc = document, FS = { t: -1e9, ok: !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled), on: () => !!(doc.fullscreenElement || doc.webkitFullscreenElement) };
  FS.cambia = () => { if (!FS.ok) return; FS.t = performance.now(); const el = doc.documentElement, f = FS.on() ? doc.exitFullscreen || doc.webkitExitFullscreen : el.requestFullscreen || el.webkitRequestFullscreen; try { const r = f.call(FS.on() ? doc : el); if (r && r.catch) r.catch(e => { FS.errore = String(e); }); } catch (e) { FS.errore = String(e); } };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) addEventListener(n, () => { fit(); if (!FS.on()) { const mio = performance.now() - FS.t < 1000; if (!mio) { FS.uscita = performance.now(); if (G.scr === 'play') go('pause'); } } }, true);
  const voceFS = () => (FS.ok ? [[FS.on() ? 'FINESTRA' : 'TUTTO SCHERMO', FS.cambia]] : []);
  const MENU = {
    title: () => [['GIOCA', () => go('map')], ['ALLENAMENTO', () => start(-1)], ['MANUALE', () => manual('title')], ['CREDITI', () => { G.back = 'title'; go('credits'); }], ['TASTI', () => apriTasti('title')], ...voceFS()],
    pause: () => [['CONTINUA', () => go('play')], ['MANUALE', () => manual('pause')], ['TASTI', () => apriTasti('pause')], ...voceFS(), ['RICOMINCIA', () => start(G.idx)], G.idx < 0 ? ['TITOLO', () => go('title')] : ['LIVELLI', () => go('map')]],
    over: () => [['RIPROVA', () => start(G.idx)], ['LIVELLI', () => go('map')]],
    done: () => (G.idx < 0 ? [['GIOCA', () => go('map')], ['MANUALE', () => manual('title')], ['TITOLO', () => go('title')]] : [G.idx === 5 ? ['FINALE', () => go('end')] : ['AVANTI', () => { G.sel = G.idx + 1; start(G.sel); }], ['LIVELLI', () => go('map')]]),
  };
  // K = tasti tenuti premuti, P = appena premuti, J = controller, M = mouse (coordinate dello schermo di gioco)
  const K = {}, P = {}, J = {}, M = { x: 0, y: 0, t: -1e9 };
  const NAV = { KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' }, DAMENU = /^(Arrow|Key[WASD]$|Enter|Space|Escape|Backspace|Delete)/; // nei menu questi tasti restano sempre gli stessi
  try { const s = localStorage.getItem('superscott-tasti'); if (s) leggiTasti(s); } catch (e) { }
  const ricorda = () => { try { localStorage.setItem('superscott-tasti', salvaTasti()); } catch (e) { } };
  const apriTasti = b => { G.back = b; G.kr = 0; G.kc = 0; G.asc = false; G.msg = ''; go('keys'); };
  const chi = (a, k) => { USO.pad = false; if (G.scr !== 'play') return; if ('lrud'.includes(a) && a) { const alt = TASTI[a][1] === k; if (alt && !USO.frecce && !USO.clic) USO.mouse = false; if (!alt && !USO.clic) USO.mouse = true; USO.frecce = alt; } else if (a === 'fire') USO.mouse = USO.clic = k.startsWith('Mouse'); }; // i suggerimenti seguono i tasti in uso
  function premi(k) { // tasto o pulsante del mouse appena premuto; vero se è stato usato dal gioco
    const a = azioneDi(k), gioca = G.scr === 'play'; chi(a, k); if (!gioca && DAMENU.test(k)) return false;
    if (a === 'audio') { Sound.toggle(); return true; } if (a === 'full') { FS.cambia(); return true; } if (a === 'pause' && (gioca || G.scr === 'pause')) { menuKey('Pausa'); return true; }
    if (!a || !gioca) return false; K[k] = 1; P[a] = 1; if (a === 'fire' && k.startsWith('Mouse')) P.mira = 1; return true;
  }
  const ascolta = (col, k, lettera) => { // la schermata Tasti aspetta un tasto per la casella scelta
    if (k === 'Escape') { G.asc = false; G.msg = ''; ui(); return; } if (/^(Shift|Control|Alt|Meta)/.test(k) && col === 2) return;
    if (G.kc === 2 && col < 2) { G.msg = 'Qui va un pulsante del mouse.'; return; } if (G.kc === 3 && col < 3) { G.msg = 'Qui va un pulsante del controller.'; return; } if (G.kc < 2 && col > 1) { G.asc = false; G.msg = ''; return; }
    G.msg = ''; const m = scriviTasto(AZ[G.kr][0], G.kc, k, lettera), no = m.includes('scegline un altro'); G.msg = m; G.asc = no; if (!no) ricorda(); ui(); // tasto vietato: resta in attesa
  };
  addEventListener('keydown', e => {
    if (G.scr === 'keys' && G.asc) { e.preventDefault(); if (!e.repeat) ascolta(0, e.code, e.key); return; }
    if (e.metaKey || e.ctrlKey) return; if (azioneDi(e.code) || ['Enter', 'Escape', 'Space'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); Sound.init(); if (e.repeat) return;
    if (e.code === 'Escape' && performance.now() - (FS.uscita || -1e9) < 400) return; // lo stesso Esc ha già chiuso lo schermo intero
    if (!premi(e.code)) menuKey(NAV[e.code] || e.code);
  });
  addEventListener('keyup', e => { K[e.code] = 0; });
  const giu = m => !!J[m] || TASTI[m].slice(0, 3).some(k => k && K[k]), mirando = () => !!(TASTI.fire[2] && K[TASTI.fire[2]]);
  addEventListener('blur', () => { for (const k in K) K[k] = 0; if (G.scr === 'play' && performance.now() - FS.t > 1000) go('pause'); });
  // Controller: disposizione standard dei browser (0 A, 1 B, 2 X, 3 Y, 6 LT, 7 RT, 9 Start, 12-15 croce)
  const PRIMA = {}, MENUDIR = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' }, MENUBTN = { 0: 'Enter', 9: 'Enter', 1: 'Escape' };
  function leggiPad() {
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.buttons.length > 9); if (!p) { for (const k in J) J[k] = 0; for (const k in PRIMA) PRIMA[k] = 0; return; }
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, B = p.buttons.map(q => q.pressed || q.value > 0.4), nuovi = B.map((q, i) => q && !PRIMA[i]), on = {}; B.forEach((q, i) => { PRIMA[i] = q; }); if (nuovi.some(Boolean)) { USO.pad = true; Sound.init(); }
    if (G.scr === 'keys' && G.asc) { const i = nuovi.indexOf(true); if (i >= 0) { if (G.kc === 3) ascolta(3, i); else ascolta(0, 'Escape'); for (const k in J) J[k] = 1; } return; }
    for (const a in TASTI) on[a] = TASTI[a][3].some(i => B[i]); if (ax < -0.4) on.l = true; if (ax > 0.4) on.r = true; if (ay < -0.55) on.u = true; if (ay > 0.55) on.d = true;
    const gioca = G.scr === 'play'; for (const a in on) { const nuovo = on[a] && !J[a]; J[a] = on[a] ? 1 : 0; if (!nuovo) continue; USO.pad = true; if (gioca) { if (a === 'pause') menuKey('Pausa'); else if (a === 'audio') Sound.toggle(); else if (a !== 'u') P[a] = 1; } else if (MENUDIR[a]) menuKey(MENUDIR[a]); }
    if (!gioca) for (const i in MENUBTN) if (nuovi[i]) { menuKey(MENUBTN[i]); break; }
  }
  addEventListener('gamepaddisconnected', () => { if (USO.pad) { USO.pad = false; if (G.scr === 'play') go('pause'); } });
  const ripristina = () => { tastiBase(); ricorda(); G.msg = 'Tasti originali ripristinati.'; ui(); };
  const MB = { title: 0, pause: 0, over: 0.5, done: 0.6 }; // attesa prima di accettare un tasto
  function menuKey(k) {
    const s = G.scr, ok = k === 'Enter' || k === 'Space', dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0, esc = k === 'Escape' || k === 'Backspace';
    if (MENU[s]) { const l = MENU[s](); if (dy) { G.m = (G.m + dy + l.length) % l.length; ui(); } if (ok && G.st >= MB[s]) { ui(); P.jump = 0; l[G.m][1](); } else if (s === 'pause' && (esc || k === 'Pausa')) go('play'); }
    else if (s === 'map') { const n = G.sel + dx + dy * 3; if (dx || dy) { if (n >= 0 && n < G.open) { G.sel = n; ui(); } } if (ok) { ui(); start(G.sel); } if (esc) go('title'); }
    else if (s === 'card') { if (ok && G.st > 0.3) { P.jump = 0; go('play'); } if (esc) go('map'); }
    else if (s === 'play') { if (k === 'Pausa' || esc) go('pause'); }
    else if (s === 'keys') {
      if (dy) { G.kr = (G.kr + dy + AZ.length + 1) % (AZ.length + 1); G.msg = ''; ui(); } if (dx) { G.kc = (G.kc + dx + 4) % 4; G.msg = ''; ui(); }
      if (G.kr === AZ.length) { if (ok) ripristina(); else if (k === 'Escape') { ui(); go(G.back); } }
      else if (ok) { if (casellaFissa(AZ[G.kr][0], G.kc)) G.msg = 'Questa casella non si cambia.'; else { G.asc = true; G.msg = ''; } ui(); } else if (k === 'Backspace' || k === 'Delete') { G.msg = svuotaTasto(AZ[G.kr][0], G.kc); ricorda(); ui(); } else if (k === 'Escape') { ui(); go(G.back); }
    }
    else if (s === 'manual') { if (dx) { G.pg = (G.pg + dx + PAGES.length) % PAGES.length; ui(); } if (esc || ok) { ui(); const b = G.back; go(b); } }
    else if (s === 'end') { if (ok && G.st > 1) { G.back = 'map'; go('credits'); } }
    else if (s === 'credits') { if (esc) go(G.back); else if (ok && G.st > 0.4) { if (G.st < ROLL) G.st = ROLL; else go(G.back); } }
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }, over = (x, y) => HOT.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
  const MIRINO = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><g fill="none" stroke-linecap="round"><g stroke="#14101c" stroke-width="6"><circle cx="16" cy="16" r="8.5"/><path d="M16 3v6M16 23v6M3 16h6M23 16h6"/></g><g stroke="#fff6e0" stroke-width="2.6"><circle cx="16" cy="16" r="8.5"/><path d="M16 3v6M16 23v6M3 16h6M23 16h6"/></g></g><circle cx="16" cy="16" r="2.4" fill="#d63a2c"/></svg>')}") 16 16, crosshair`;
  let cursore = ''; const puntatore = now => { const s = G.scr === 'play' ? (now - M.t > 2500 && !mirando() ? 'none' : MIRINO) : over(M.x, M.y) ? 'pointer' : 'default'; if (s !== cursore) document.body.style.cursor = cursore = s; }; // mirino in partita, nascosto se il mouse sta fermo
  const muovi = e => { [M.x, M.y] = pt(e); M.t = performance.now(); };
  addEventListener('pointermove', e => { muovi(e); const q = over(M.x, M.y); if (!q || q.i === undefined) return; if (MENU[G.scr]) G.m = q.i; else if (G.scr === 'map') G.sel = q.i; });
  addEventListener('mousedown', e => { // mousedown e non pointerdown: arriva per ogni pulsante, anche se un altro è già premuto
    muovi(e); Sound.init(); USO.pad = false; const k = 'Mouse' + e.button; if (e.button === 1 || e.button > 2) e.preventDefault();
    if (G.scr === 'keys' && G.asc) return ascolta(2, k); if (G.scr === 'play') { premi(k); return; } if (e.button !== 0) return;
    const q = over(M.x, M.y); if (q) { if (q.f) return q.f(); if (MENU[G.scr]) G.m = q.i; if (G.scr === 'map') G.sel = q.i; menuKey('Enter'); } else if (['card', 'end', 'credits'].includes(G.scr)) menuKey('Enter');
  });
  addEventListener('mouseup', e => { K['Mouse' + e.button] = 0; if (e.button > 2) e.preventDefault(); }); // i tasti laterali farebbero "indietro" e "avanti" nel browser
  addEventListener('auxclick', e => { if (e.button > 2) e.preventDefault(); });
  addEventListener('contextmenu', e => e.preventDefault());

  // ---------- pezzi comuni ----------
  const at = (x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, Math.abs(k)); f(); c.restore(); };
  function terra(key, zone, hard, s, dy, solid) { // striscia di terreno disegnata come nei livelli, ingrandita
    if (!TERRE.has(key)) { const n = Math.ceil(W / s / TL), w = { W: n + 4, zone, hard, tile: (x, y) => (solid(x, y) ? 1 : 0) }, q = (hard ? HARD : PAL)[zone]; TERRE.set(key, tela(W, H, g => { g.translate(0, dy); g.scale(s, s); for (let i = 0; i * CH < n + 2; i++) { g.save(); g.translate(i * CH * TL, 0); g.beginPath(); g.rect(-1, 0, CH * TL + 1, 720); g.clip(); drawChunk(g, w, q, i); g.restore(); } })); } c.drawImage(TERRE.get(key), 0, 0, W, H);
  }
  const boss = (type, x, y, k, t, o = {}) => at(x, y, k, () => (type === 'gatto' ? drawSorcerer(c, { t, cast: o.cast, dizzy: o.dizzy }) : type === 'talpa' ? drawMoleBoss(c, { t, flip: k < 0, throwing: o.cast, dizzy: o.dizzy }) : drawOrca(c, t, !!o.cast, o.dizzy)));
  const scott = (x, y, k, o) => at(x, y, k, () => drawScott(c, { t: G.t, blink: G.t % 3.6 < 0.12, ...o }));
  const foot = (l, col = UI.cream) => hints(c, l, W - 40, 688, col, 'right');

  // ---------- schermate ----------
  function load() { c.fillStyle = INK; c.fillRect(0, 0, W, H); pawMark(c, 640, 350, 3 + sin(G.t * 6) * 0.3, UI.yel); if (G.st > 0.05) { const n = G.ld || 0; if (n < 6) { thumb(n); G.ld = n + 1; } else if (document.fonts.check(`900 40px Jost`) || G.st > 4) go('title'); } }
  function title() {
    drawSky(c, 'prateria', false, 330 + G.t * 5, G.t); terra('titolo', 'prateria', false, 1.5, -166, (x, y) => y >= (x >= 9 ? 9 : 11)); veil(c, 0.88, 120, 760);
    scott(968, 483, 2.65, { happy: G.t % 9 < 3 }); logotitolo(c, 40, 34, 0.96);
    txt(c, 'Un cane. Sei livelli. Troppi gatti.', 70, 352, 21, { w: 500, col: UI.cream }); menuList(c, MENU.title().map(q => q[0]), G.m, 62, 378, 336, { h: 44, gap: 4 }); hints(c, [[['↑', '↓'], 'scegli'], [['INVIO'], 'conferma'], [[nomeTasto(TASTI.audio.find(Boolean))], Sound.muted ? 'accendi audio' : 'spegni audio'], ...(FS.ok ? [[[nomeTasto(TASTI.full.find(Boolean))], FS.on() ? 'torna in finestra' : 'tutto schermo']] : [])], 72, 688, UI.cream);
  }
  const panel = i => ({ x: 40 + (i % 3) * 408, y: 112 + Math.floor(i / 3) * 272, w: 384, h: 248 }), THUMB = [];
  function thumb(i) { const L = LEVELS[i], q = c; THUMB[i] = tela(384, 192, g => { const k = 0.44, hard = i > 2, z = L.zone; SCENA.key = ''; const r = RES; g.scale(k, k); g.translate(-(i * 90 % 300), -190); g.beginPath(); g.rect(0, 0, 1280, 720); g.save(); drawSky(g, z, hard, i * 260, 1); g.restore(); const P = (hard ? HARD : PAL)[z], w = { W: 40, zone: z, hard, tile: (x, y) => (y >= 12 ? 1 : 0) }; for (let n = 0; n < 3; n++) { g.save(); g.translate(n * CH * TL, 0); g.beginPath(); g.rect(-1, 0, CH * TL + 1, 720); g.clip(); drawChunk(g, w, P, n); g.restore(); } }, 1.5); }
  function map() {
    c.fillStyle = UI.night; c.fillRect(0, 0, W, H); retino(c, 0, 420, W, 300, 'rgba(214,58,44,.2)', 1, 16); heading(c, 'SCEGLI IL LIVELLO', 40, 76, 50, { rot: 0 });
    for (let i = 0; i < 6; i++) {
      const q = panel(i), L = LEVELS[i], on = i < G.open, s = i === G.sel; if (on) HOT.push({ ...q, i }); if (s) slab(c, q.x - 6, q.y - 6, q.w + 12, q.h + 12, { fill: UI.yel, cut: 22, sh: 8, free: 1 });
      slab(c, q.x, q.y, q.w, q.h, { fill: s ? UI.cream : UI.paperD, cut: 18, sh: s ? 0 : 6, name: L.name, tex: g => { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, 192); g.clip(); if (THUMB[i]) g.drawImage(THUMB[i], q.x, q.y, 384, 192); if (on) { const t = s ? G.t : 1; g.fillStyle = 'rgba(20,14,30,.16)'; g.fillRect(q.x, q.y, q.w, 192); if (L.boss === 'orca') boss('orca', q.x + 226, q.y + 94, -0.92, t, { cast: s }); else boss(L.boss, q.x + 270, q.y + (L.boss === 'gatto' ? 172 : 160), L.boss === 'gatto' ? -0.82 : -0.86, t, { cast: s ? '#c79bff' : null }); } else { g.fillStyle = 'rgba(20,14,30,.74)'; g.fillRect(q.x, q.y, q.w, 192); } g.restore(); line(g, [[q.x, q.y + 192], [q.x + q.w, q.y + 192]], 3); } });
      if (!on) { const X = q.x + q.w / 2, Y = q.y + 96; c.lineWidth = 12; c.strokeStyle = INK; c.beginPath(); c.arc(X, Y - 10, 17, Math.PI, 0); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#a7a1b2'; c.beginPath(); c.arc(X, Y - 10, 17, Math.PI, 0); c.stroke(); obj(c, [[X - 27, Y - 10, 1], [X + 27, Y - 10, 1], [X + 27, Y + 30, 1], [X - 27, Y + 30, 1]], '#e0a02a', '#5c1f1a', '#fff0a8', { k: 2, d: 6, w: 3 }); ell(c, X, Y + 6, 5, 5, INK); line(c, [[X, Y + 8], [X, Y + 18]], 5); }
      txt(c, i + 1, q.x + 22, q.y + 233, 34, { w: 900, col: on ? UI.red : UI.mut }); txt(c, L.name, q.x + 58, q.y + 229, 22, { w: 700, col: on ? INK : UI.mut, max: 304 });
    }
    foot([[['←', '↑', '↓', '→'], 'scegli'], [['INVIO'], 'gioca'], [['ESC'], 'titolo']]);
  }
  function card() {
    const L = LEVELS[G.idx], hard = G.idx > 2, z = L.zone, sea = z === 'acqua'; drawSky(c, z, hard, 500 + G.t * 14, G.t); terra('c' + G.idx, z, hard, 1.5, -300, (x, y) => y >= 12 || (z === 'sotto' && y < 5)); const k = Math.min(1, G.st * 3), e = 1 - Math.pow(1 - k, 3); veil(c, 0.9, 60, 860);
    if (sea) boss('orca', 950 + (1 - e) * 300, 330, -1.8, G.t, { cast: 1 }); else boss(L.boss, 1000 + (1 - e) * 300, 566, L.boss === 'gatto' ? -2.7 : -3, G.t, { cast: '#c79bff' });
    txt(c, 'LIVELLO ' + (G.idx + 1), 72, 168, 26, { w: 700, col: UI.yel, tr: 0.08 }); const words = L.name.split(' '); let lines = [L.name]; if (L.name.length > 12) for (let i = 1, b = 99; i < words.length; i++) { const q = [words.slice(0, i).join(' '), words.slice(i).join(' ')], n = Math.max(q[0].length, q[1].length); if (n <= b) { b = n; lines = q; } } let y = 252; for (const s of lines) { c.font = fnt(900, 72); const m = c.measureText(s).width; heading(c, s, 70, y, m > 600 ? 72 * 600 / m : 72, { rot: 0 }); y += 78; }
    txt(c, 'Boss: ' + SCONTRI[G.idx].nome[0] + SCONTRI[G.idx].nome.slice(1).toLowerCase(), 72, y - 20, 22, { w: 600, col: UI.cream }); const m = rich(c, L.tip, 0, 0, { size: 22, max: 500, dry: 1 }); slab(c, 72, y + 12, 548, m.h + 40, { fill: UI.cream, name: 'consiglio' }); rich(c, L.tip, 96, y + 32, { size: 22, max: 500 }); hints(c, [[['INVIO'], 'parti'], [['ESC'], 'livelli']], 72, 688, UI.cream);
  }
  function modal(t, col, sub, hero) { // finestra centrale con titolo, figura e menu
    veil(c, 0.62); const l = MENU[G.scr]().map(q => q[0]), h = 104 + (sub ? 40 : 0) + l.length * 56 + 24, y = 360 - h / 2, x = 640 - 320; slab(c, x, y, 640, h, { fill: UI.night, cut: 24, sh: 10, name: 'finestra', tex: g => { retino(g, x, y + h * 0.3, 640, h * 0.7, 'rgba(214,58,44,.26)', 1, 13); } }); heading(c, t, x + 40, y + 76, 54, { rot: 0, col }); if (sub) txt(c, sub, x + 40, y + 116, 20, { w: 500, col: UI.cream }); menuList(c, l, G.m, x + 32, y + 104 + (sub ? 40 : 0), 328); if (hero) hero(x + 484, y + h - 28);
  }
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function end() {
    drawSky(c, 'prateria', true, 500 + G.t * 6, G.t); terra('fine', 'prateria', true, 1.5, -260, (x, y) => y >= 12); c.fillStyle = vgrad(c, 0, 320, 'rgba(20,14,30,.6)', 'rgba(20,14,30,0)'); c.fillRect(0, 0, W, 320); heading(c, 'HAI VINTO!', 640, 136, 118, { align: 'center', col: UI.yel }); txt(c, 'Prateria, grotte e mare sono salvi. Bravo cane!', 640, 196, 26, { w: 600, col: UI.cream, align: 'center', out: 5 });
    [[190, 1.5], [345, 1.35], [930, -1.35], [1090, -1.5]].forEach(([x, k], i) => at(x, 602 - Math.abs(sin(G.t * 4.4 + i)) * 40, k, () => drawFakeCat(c, { t: G.t * 4, revealed: 1 }))); scott(620, 604, 2.3, { happy: 1 }); foot([[['INVIO'], 'crediti']]);
  }

  // ---------- manuale ----------
  const mole = o => () => drawMole(c, { t: 1, ...o });
  const PAGES = [['COMANDI', pComandi], ['COME SI VINCE', pRegole], ['POTERI E CIBO', pPoteri], ['NEMICI', pNemici], ['BOSS', pBoss]];
  const COLT = [[392, 200, 'TASTO'], [608, 200, 'ALTERNATIVO'], [824, 160, 'MOUSE'], [1000, 240, 'CONTROLLER']];
  function schermoTasti() { // ogni casella si cambia: Invio o clic, poi il tasto nuovo
    c.fillStyle = UI.paper; c.fillRect(0, 0, W, H); retino(c, 0, 520, W, 200, 'rgba(214,58,44,.13)', 1, 14); poly(c, [[0, 0], [W, 0], [W, 88], [0, 88]], UI.night); txt(c, 'TASTI', 40, 57, 34, { w: 900, col: UI.yel, tr: 0.02 });
    txt(c, G.asc && !G.msg ? (G.kc === 2 ? 'Premi un pulsante del mouse. Esc per annullare.' : G.kc === 3 ? 'Premi un pulsante del controller. Esc per annullare.' : 'Premi il tasto nuovo. Esc per annullare.') : G.msg || 'Scegli una casella e premi il tasto che vuoi.', 200, 52, 20, { w: 600, col: G.asc || G.msg ? UI.yel : UI.cream, max: 800 });
    slant(c, 1040, 24, 200, 40, G.kr === AZ.length ? UI.yel : UI.cream); mark(c, 'pannello', 1050, 24, 180, 40, 'ripristina'); txt(c, 'RIPRISTINA', 1140, 50, 17, { w: 700, align: 'center' }); HOT.push({ x: 1040, y: 16, w: 200, h: 56, f: ripristina });
    for (const [x, , n] of COLT) txt(c, n, x + 12, 116, 14, { w: 700, tr: 0.08, col: UI.mut });
    AZ.forEach(([a, n], i) => { const y = 126 + i * 44, Y = y + 22; if (i === G.kr) { c.fillStyle = 'rgba(242,182,50,.28)'; c.fillRect(40, y, 1200, 44); } c.fillStyle = 'rgba(20,16,28,.14)'; c.fillRect(40, y, 1200, 1.5); txt(c, n, 56, y + 30, 20, { w: 700 });
      COLT.forEach(([x, w], j) => { const fissa = casellaFissa(a, j), sel = i === G.kr && j === G.kc, v = j === 3 ? ('lrud'.includes(a) ? ['LEVETTA'] : TASTI[a][3].slice(0, 4).map(nomePad)) : [TASTI[a][j]].filter(Boolean).map(nomeTasto);
        if (sel) box(c, x, y + 3, w, 38, 8, G.asc ? UI.yel : UI.cream, 3); else if (!fissa) box(c, x, y + 4, w, 36, 8, 'rgba(255,246,224,.75)', 0); if (sel && G.asc) txt(c, '…', x + 12, y + 28, 26, { w: 800 }); else { c.save(); if (fissa) c.globalAlpha = 0.45; if (v.length) tastiInFila(c, v, x + 12, Y, 27, w - 24); else txt(c, '–', x + 14, y + 29, 20, { w: 600, col: UI.mut }); c.restore(); }
        HOT.push({ x, y, w, h: 44, f: () => { G.kr = i; G.kc = j; G.msg = ''; menuKey('Enter'); } }); }); });
    hints(c, [[['↑', '↓', '←', '→'], 'scegli'], [['INVIO'], 'cambia'], [['CANC'], 'svuota'], [['ESC'], 'chiudi']], 40, 688, INK);
  }
  function manuale() {
    c.fillStyle = UI.paper; c.fillRect(0, 0, W, H); retino(c, 0, 520, W, 200, 'rgba(214,58,44,.13)', 1, 14); poly(c, [[0, 0], [W, 0], [W, 88], [0, 88]], UI.night); txt(c, 'MANUALE', 40, 57, 34, { w: 900, col: UI.yel, tr: 0.02 }); let x = 268;
    PAGES.forEach(([n, f], i) => { c.font = fnt(700, 17); const w = c.measureText(n).width + 48, on = i === G.pg; if (on) { slant(c, x, 24, w, 40, UI.yel); mark(c, 'pannello', x, 24, w, 40, 'linguetta'); } txt(c, n, x + w / 2 + 4, 50, 17, { w: 700, col: on ? INK : UI.cream, align: 'center' }); HOT.push({ x, y: 16, w, h: 56, f: () => { G.pg = i; ui(); } }); x += w + 8; }); PAGES[G.pg][1]();
    hints(c, [[['←', '→'], 'cambia pagina'], [['ESC'], 'chiudi']], 40, 688, INK); txt(c, `${G.pg + 1} / ${PAGES.length}`, 1240, 694, 17, { w: 600, align: 'right' });
  }
  function pComandi() {
    const kb = (...a) => [0, 1].flatMap(i => a.map(q => TASTI[q][i])).filter(Boolean).map(nomeTasto).filter((q, i, l) => l.indexOf(q) === i), mo = (...a) => a.map(q => TASTI[q][2]).filter(Boolean).map(nomeTasto), pd = a => TASTI[a][3].slice(0, 2).map(nomePad);
    const L = [['Muoviti', 'In acqua nuoti in ogni direzione.', kb('l', 'r'), mo('l', 'r'), ['LEVETTA']], ['Salta', 'Tieni premuto: più in alto. Con le ali, plani.', kb('jump', 'u'), mo('jump', 'u'), pd('jump')], ['Sprint', `Dura ${CFG.STAMINA} secondi. Si ricarica camminando.`, kb('sprint'), mo('sprint'), pd('sprint')], ['Spara', 'Col mouse miri dove vuoi. Serve un oggetto da lanciare.', kb('fire'), mo('fire'), pd('fire')], ['Torcia', `Acceca le talpe per ${S.torch} secondi.`, kb('torch'), mo('torch'), pd('torch')], ['Dado', `Rotola ${S.dice} secondi, poi dà un oggetto a caso.`, kb('dice'), mo('dice'), pd('dice')], ['Scendi', 'Dalle piattaforme di legno.', kb('d'), mo('d'), ['↓']], ['Pausa', 'Da lì riapri questo manuale.', ['ESC', ...kb('pause')], mo('pause'), pd('pause')], ['Tutto schermo', 'Nasconde la barra del browser. Esc per uscire.', kb('full'), mo('full'), []], ['Audio', 'Accende e spegne musica ed effetti.', kb('audio'), mo('audio'), pd('audio')]];
    [['TASTIERA', 424], ['MOUSE', 620], ['CONTROLLER', 728]].forEach(([s, x]) => txt(c, s, x, 126, 14, { w: 700, tr: 0.08, col: UI.mut }));
    L.forEach(([n, d, k, m, p], i) => { const y = 138 + i * 52, Y = y + 26; c.fillStyle = 'rgba(20,16,28,.14)'; c.fillRect(40, y, 832, 1.5); txt(c, n, 40, y + 24, 20, { w: 700 }); txt(c, d, 40, y + 43, 15, { w: 500, col: '#3a3044', max: 368 }); tastiInFila(c, k, 424, Y, 32, 192); tastiInFila(c, m, 632, Y, 36, 84); tastiInFila(c, p, 728, Y, 32, 144); });
    slab(c, 912, 112, 328, 432, { fill: '#8fc6bd', cut: 20, name: 'figura', tex: g => { g.save(); g.translate(620, 30); g.scale(0.74, 0.74); g.drawImage(SCENA.key.startsWith('prateria0') ? SCENA.l[1][1] : layersFor('prateria', false)[1][1], 0, 0, LW, 720); g.restore(); g.fillStyle = PAL.prateria.top; g.fillRect(912, 490, 328, 60); g.fillStyle = PAL.prateria.topD; g.fillRect(912, 504, 328, 50); line(g, [[912, 490], [1240, 490]], 4); g.save(); g.setLineDash([10, 9]); g.lineCap = 'butt'; g.strokeStyle = UI.cream; g.lineWidth = 3.5; g.beginPath(); g.moveTo(1158, 344); g.lineTo(1179, 232); g.stroke(); g.restore(); } });
    scott(1034, 490, 1.2, { mode: 'idle', weapon: 'fire' }); at(1187, 190, 1, () => { for (const [q, w] of [[INK, 9], [UI.cream, 4]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 21, 0, 7); for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { c.moveTo(a * 17, b * 17); c.lineTo(a * 33, b * 33); } c.stroke(); } ell(c, 0, 0, 5, 5, UI.red); });
    keycap(c, 'CLIC', 936, 164, 44); txt(c, 'Mira e spara', 980, 171, 22, { w: 700 });
    txt(c, 'Su PlayStation', 912, 580, 17, { w: 700 }); txt(c, 'A croce, B cerchio, X quadrato, Y triangolo', 912, 604, 16, { w: 500, max: 328, col: '#3a3044' }); txt(c, 'Vuoi altri tasti?', 912, 640, 17, { w: 700 }); txt(c, 'Li cambi dalla voce Tasti del menu.', 912, 664, 16, { w: 500, max: 328, col: '#3a3044' });
  }
  function cell(x, y, w, h, n, d, art, o = {}) { // scheda: figura a sinistra, testo centrato in altezza a destra
    const aw = o.aw || 120, fs = o.fs || 17, X = x + aw + 20, mw = w - aw - 40; slab(c, x, y, w, h, { fill: UI.cream, cut: 14, sh: 5, name: n, tex: g => { g.fillStyle = o.bg || '#e9d9ba'; g.fillRect(x, y, aw, h); g.save(); g.beginPath(); g.rect(x, y, aw, h); g.clip(); retino(g, x, y + h * 0.5, aw, h * 0.5, 'rgba(20,16,28,.12)', 1, 8); g.translate(x + aw / 2 + (o.dx || 0), y + (o.ay || h / 2)); g.scale(o.k || 1, Math.abs(o.k || 1)); art(); g.restore(); line(g, [[x + aw, y], [x + aw, y + h]], 2.4); } });
    const m = rich(c, d, 0, 0, { size: fs, max: mw, dry: 1 }), Y = y + (h - m.h - 32) / 2; txt(c, n, X, Y + 18, 20, { w: 700, max: mw - (o.tag ? 58 : 0) }); if (o.tag) txt(c, o.tag, x + w - 20, Y + 19, 22, { w: 800, col: UI.red, align: 'right' }); rich(c, d, X, Y + 32, { size: fs, max: mw, col: '#3a3044' });
  }
  function pRegole() {
    const L = [['Vita e vite', `Hai ${CFG.HP} punti vita e ${CFG.LIVES} vite. Se cadi in un buco perdi ${CFG.PIT} punti.`, () => scottHead(c, { t: G.t }), { k: 1.35, dx: -12, ay: 92 }], ['Batti i gatti', "Saltagli in testa o usa un'arma. Alcuni sono cani travestiti: non fanno male.", () => drawFakeCat(c, { t: G.t * 3 }), { ay: 124, k: 1.1, dx: -4 }], ['I cani ringraziano', 'Finiti tutti i gatti, i cani travestiti si svelano e ti regalano un oggetto.', () => { drawFakeCat(c, { t: G.t * 4, revealed: 1 }); }, { ay: 124, k: 1.1, dx: -4 }], ['Il gatto robot', `Uno per livello. Vuole ${CFG.ROBOT_HP} salti in testa; dopo ogni colpo è protetto per ${S.robotShield} secondi.`, () => drawRobot(c, { t: 1, zone: 'prateria', hp: 3 }), { ay: 142, k: 0.94 }], ['Il boss', 'Ogni boss si batte in un modo diverso: segui il consiglio in alto. Se perdi una vita, i colpi già dati restano.', () => drawSorcerer(c, { t: 1, dizzy: 1 }), { ay: 150, k: 0.76 }], ['Le armi aiutano', 'Pallina e frisbee non tolgono vita al boss, ma quattro colpi lo stordiscono.', () => icon.fire(c, G.t), { k: 1.7, ay: 96 }]];
    L.forEach(([n, d, f, o], i) => cell(40 + (i % 2) * 608, 120 + Math.floor(i / 2) * 180, 592, 160, n, d, f, { aw: 152, fs: 20, ...o }));
  }
  function pPoteri() {
    const L = [['wind', 'Palla di vento', `Sprint infinito per ${S.wind} secondi.`], ['fire', 'Pallina infuocata', '[SPARA] per lanciarla. Un colpo, un nemico.'], ['frisbee', 'Osso-frisbee', '[SPARA] per lanciarlo: va poco lontano e torna.'], ['armor', 'Armatura alata', 'Tieni [SALTA] in aria per planare.'], ['red', 'Collare rosso', `Velocità +25% per ${S.red} secondi.`], ['purple', 'Collare con le pulci', `Attento: ti rallenta per ${S.purple} secondi.`], ['glasses', 'Occhiali', `Vedi le talpe in rosso per ${S.glasses} secondi.`], ['torch', 'Torcia', `[TORCIA] acceca le talpe per ${S.torch} secondi.`], ['dice', 'Dado', '[DADO] e speri: esce un oggetto a caso.'], ['star', 'Stella: Vulcane', `Un vulcano ti segue ${S.star} secondi. Danno doppio a robot e boss.`]];
    L.forEach(([k, n, d], i) => { const x = 40 + (i % 2) * 608, y = 112 + Math.floor(i / 2) * 84; slab(c, x, y, 592, 72, { fill: UI.cream, cut: 12, sh: 4, name: n }); c.save(); c.translate(x + 48, y + 37); c.scale(0.9, 0.9); icon[k](c, G.t); c.restore(); txt(c, n, x + 100, y + 42, 19, { w: 700, max: 186 }); const m = rich(c, d, 0, 0, { size: 16, max: 272, dry: 1 }); rich(c, d, x + 300, y + 36 - m.h / 2, { size: 16, max: 272, col: '#3a3044' }); });
    slab(c, 40, 540, 1200, 116, { fill: UI.night, cut: 14, sh: 4, name: 'cibo' }); txt(c, 'Cibo', 64, 592, 26, { w: 800, col: UI.yel }); rich(c, 'Ridà punti vita.', 64, 604, { size: 16, max: 150, col: UI.cream }); [['crocchette', "dall'aereo"], ['biscotto', 'comune'], ['wurstel', 'comune'], ['pollo', 'raro'], ['bistecca', 'rarissima']].forEach(([k, d], i) => { const x = 232 + i * 202; c.save(); c.translate(x + 30, 598); icon[k](c, 0, { landed: 1 }); c.restore(); txt(c, '+' + F[k], x + 68, 590, 23, { w: 800, col: UI.cream }); txt(c, { crocchette: 'Crocchette', biscotto: 'Biscotto', wurstel: 'Würstel', pollo: 'Pollo', bistecca: 'Bistecca' }[k], x + 68, 611, 16, { w: 600, col: UI.cream }); txt(c, d, x + 68, 630, 14, { w: 500, col: '#c9bfd0' }); });
  }
  function pNemici() {
    const B = '#dfe6c8', Z = '#d8c2b0', Q = '#a9d3d6', L = [['Gatto', D.cat, 'Graffia da vicino. Saltagli in testa.', () => drawCat(c, { kind: 'cat', t: G.t * 2 }), { ay: 116, k: 0.92, bg: B }], ['Gatto col cappello', D.hairball, 'Sputa palle di pelo da lontano.', () => drawCat(c, { kind: 'hat', t: G.t * 2 }), { ay: 122, k: 0.88, bg: B }], ['Talpa di prato', D.mole, 'Sbuca da sotto i piedi: se la terra trema, spostati.', mole({}), { ay: 118, dx: -2, k: 1, bg: B }], ['Talpa minatrice', D.dirt, 'Lancia terra. Accecala con la torcia, poi salta: resta sepolta un minuto.', mole({ helmet: 1 }), { ay: 122, dx: -2, k: 0.96, bg: Z }], ['Pesce', D.mussel, `Lancia cozze che ti rallentano per ${S.mussel} secondi.`, () => drawFish(c, G.t), { k: 1.15, bg: Q }], ['Calamaro', 0, `Spruzza inchiostro: non vedi quasi nulla per ${S.ink} secondi.`, () => drawSquid(c, G.t), { k: 0.95, ay: 74, bg: Q }], ['Squalo', D.shark, 'Morde solo in obliquo. Se gli stai davanti ti schiva.', () => drawShark(c, G.t, 1, 1), { k: 0.62, bg: Q }], ['Gatto robot', D.robotFire, `Palle di fuoco alte. Tre salti in testa, uno ogni ${S.robotShield} secondi.`, () => drawRobot(c, { t: 1, zone: 'sotto', hp: 3 }), { ay: 146, k: 0.86, bg: Z }], ['Cane travestito', 0, 'Ha le orecchie finte. È un amico: aspettalo!', () => drawFakeCat(c, { t: G.t * 3 }), { ay: 116, k: 0.88, dx: -4, bg: B }]];
    L.forEach(([n, d, s, f, o], i) => cell(40 + (i % 3) * 408, 120 + Math.floor(i / 3) * 180, 384, 160, n, s, f, { tag: d ? '−' + d : '', aw: 128, ...o }));
  }
  function pBoss() { // tre schede, due scontri ciascuna: come si vince e quanto fanno male
    const L = [['gatto', [[0, 'Salta sui gomitoli per rimandarglieli: resta stordito.', [['Gomitolo', D.bowl], ['Fulmine', D.bolt]]], [3, 'Saltagli in testa mentre guida la macchinina.', [['Macchinina', D.car], ['Fulmine', D.bolt]]]]], ['talpa', [[1, 'La terra trema dove sta per spuntare: colpiscila subito.', [['Roccia', D.rock], ['Terra', D.dirt]]], [4, 'Abbagliala con una torcia. Le trovi sulle piattaforme.', [['Trivella', D.drill], ['Terra', D.dirt]]]]], ['orca', [[2, 'Esci dalla corsia rossa: sbatte e resta stordita.', [['Carica', D.charge], ['Pesce', D.mussel]]], [5, 'Falle mordere un sottomarino, tu esci dal riquadro.', [['Morso', D.bite], ['Sottomarino', D.sub]]]]]];
    L.forEach(([b, due], i) => { const x = 40 + i * 408, y = 112, w = 384; slab(c, x, y, w, 544, { fill: UI.cream, cut: 18, name: b, tex: g => { g.fillStyle = ['#cfc0de', '#dcc3a6', '#9fcbd4'][i]; g.fillRect(x, y, w, 176); retino(g, x, y + 80, w, 96, 'rgba(20,16,28,.16)', 1, 10); g.save(); g.beginPath(); g.rect(x, y, w, 176); g.clip(); if (b === 'orca') boss('orca', x + 178, y + 96, 0.9, G.t, { cast: 1 }); else boss(b, x + 192, y + 168, b === 'gatto' ? 0.9 : 1, G.t, { cast: '#c79bff' }); g.restore(); line(g, [[x, y + 176], [x + w, y + 176]], 3); } });
      due.forEach(([n, come, colpi], j) => { const Y = y + 176 + j * 182; if (j) { c.fillStyle = 'rgba(20,16,28,.2)'; c.fillRect(x + 24, Y + 2, w - 48, 1.5); } txt(c, SCONTRI[n].nome, x + 24, Y + 38, 23, { w: 800, max: w - 48 }); txt(c, `Livello ${n + 1} · ${CFG.BOSS_HP[n]} colpi`, x + 24, Y + 61, 15, { w: 500, col: UI.mut }); rich(c, come, x + 24, Y + 74, { size: 17, max: w - 48, col: '#3a3044' }); let X = x + 24; for (const [q, d] of colpi) { X += txt(c, q, X, Y + 154, 16, { w: 600 }) + 8; X += txt(c, '−' + d, X, Y + 154, 18, { w: 800, col: UI.red }) + 26; } }); });
  }

  // ---------- crediti ----------
  const CAST = [['Scott', 'nel ruolo di se stesso', 170, y => scott(630, y, 1.2, { mode: 'run', phase: G.t * 9 })], ['Gatto e Gatto col cappello', 'graffi e palle di pelo', 130, y => { at(560, y, 1, () => drawCat(c, { kind: 'cat', t: G.t * 3 })); at(720, y, -1, () => drawCat(c, { kind: 'hat', t: G.t * 3 })); }], ['I cani travestiti', 'agenti sotto copertura', 130, y => { at(560, y, 1, () => drawFakeCat(c, { t: G.t * 4 })); at(720, y, -1, () => drawFakeCat(c, { t: G.t * 4, revealed: 1 })); }], ['Le talpe', 'scavi e movimento terra', 110, y => { at(575, y, 1.1, () => drawMole(c, { t: G.t })); at(705, y, -1.1, () => drawMole(c, { t: G.t, helmet: 1 })); }], ['Pesce, Calamaro e Squalo', 'servizio in camera, reparto mare', 130, y => { at(470, y - 50, 1.1, () => drawFish(c, G.t)); at(610, y - 56, 1, () => drawSquid(c, G.t)); at(800, y - 50, 0.95, () => drawShark(c, G.t, 0, 0)); }], ['Gatto robot', 'effetti speciali', 200, y => at(640, y, 1.15, () => drawRobot(c, { t: G.t, zone: 'acqua', hard: 1, hp: 3 }))], ['Gatto evocatore', 'illuminazione', 200, y => boss('gatto', 640, y, 1.25, G.t, { cast: '#c79bff' })], ['Talpa gigante', 'canestro da tre', 180, y => boss('talpa', 640, y, 1.35, G.t, { cast: 1 })], ['Orca assassina', 'catering', 170, y => boss('orca', 640, y - 80, 1, G.t, { cast: G.t % 2 < 1 })], ['Vulcane', 'riscaldamento', 200, y => at(640, y, 1, () => drawVulcane(c, G.t))]];
  const TOT = CAST.reduce((a, q) => a + q[2] + 140, 0) + 330, V = 92, ROLL = (TOT + 740) / V;
  function credits() {
    c.fillStyle = '#111111'; c.fillRect(0, 0, W, H); if (G.st < ROLL) { let y = 720 - G.st * V; const vis = (a, b) => b > -20 && a < H + 20; if (vis(y - 60, y + 80)) heading(c, 'CON LA PARTECIPAZIONE DI', 640, y + 40, 44, { rot: 0, align: 'center' }); y += 130; for (const [n, d, h, f] of CAST) { if (vis(y - 60, y + h + 90)) { f(y + h); txt(c, n, 640, y + h + 46, 28, { w: 700, col: UI.cream, align: 'center' }); txt(c, d, 640, y + h + 74, 18, { w: 400, col: '#b9b0c2', align: 'center' }); } y += h + 140; }
      if (vis(y - 30, y + 110)) { txt(c, 'Carattere Jost*, The Jost Project Authors', 640, y + 20, 18, { w: 500, col: UI.cream, align: 'center' }); txt(c, 'Licenza SIL Open Font 1.1', 640, y + 46, 16, { w: 400, col: '#b9b0c2', align: 'center' }); } hints(c, [[['INVIO'], 'salta']], W - 40, 688, UI.cream, 'right'); return; }
    const k = clamp((G.st - ROLL) * 1.2, 0, 1); c.save(); c.globalAlpha = k; const h = CFG.LOGO === 'A' ? 200 : 130; logo(c, 640, 330 - h / 2 - 40, h, '#ffffff'); txt(c, 'Designed by Edo', 640, 330 + h / 2 + 60, 44, { w: 500, col: '#ffffff', align: 'center' }); c.restore(); if (G.st > ROLL + 1.5) hints(c, [[['INVIO'], 'fine']], W - 40, 688, '#ffffff', 'right');
  }
  function draw() {
    HOT = []; c.setTransform(scale, 0, 0, scale, 0, 0); c.lineCap = c.lineJoin = 'round'; if (AUDIT) { AUDIT.c = c; AUDIT.k = scale; AUDIT.l = []; } const s = G.scr, f = { load, title, map, card, manual: manuale, keys: schermoTasti, end, credits }[s]; if (f) return f();
    drawWorld(c, G.w, G.t, s === 'play'); if (s === 'pause') modal('PAUSA', UI.yel, '', (x, y) => scott(x, y, 1.25, {})); if (s === 'over') modal('FINE DELLE VITE', '#ff7a66', 'Riprova: Scott non molla mai.', (x, y) => scott(x, y, 0.98, { hurt: 1 })); if (s === 'done') modal(G.idx < 0 ? 'SEI PRONTO!' : 'LIVELLO SUPERATO!', '#a6e07a', G.idx < 0 ? 'Allenamento finito in ' + mmss(G.w.t) : `Tempo ${mmss(G.w.t)}   ·   Vite rimaste ${G.w.lives} su ${CFG.LIVES}`, (x, y) => scott(x, y, G.idx < 0 ? 1.15 : 0.98, { happy: 1 }));
  }
  G.step = dt => {
    const w = G.w; const su = giu('u'); w.step(dt, { l: giu('l'), r: giu('r'), u: su, d: giu('d'), jump: giu('jump') || (!w.water && !J.u && su), jumpP: P.jump || (!w.water && P.u), sprint: giu('sprint'), fireP: P.fire || giu('fire'), aim: mirando() || P.mira ? { x: M.x + w.cam, y: M.y } : null, diceP: P.dice, torchP: P.torch }); for (const k in P) P[k] = 0;
    for (const s of new Set(w.events)) Sound.play(s); w.events.length = 0;
    if (w.state === 'over') go('over'); if (w.state === 'complete') { if (G.idx >= 0 && G.idx + 2 > G.open) { G.open = Math.min(6, G.idx + 2); save(); } go('done'); }
  };
  Object.assign(G, { draw, start, go, manual, ROLL, PAGES, USO, FS }); Object.defineProperty(G, 'audit', { set(v) { AUDIT = v ? { l: [], c, k: scale } : null; }, get() { return AUDIT && AUDIT.l; } }); let last = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; leggiPad(); puntatore(now); if (!G.freeze) { G.t += dt; G.st += dt; }
    if (G.scr === 'play' && !G.hold) { acc += dt; while (acc >= 1 / 60 && G.scr === 'play') { G.step(1 / 60); acc -= 1 / 60; } } else { acc = 0; for (const k in P) P[k] = 0; }
    Sound.music(G.scr === 'play' ? (G.w.boss ? 'boss' : G.w.zone) : null); draw(); requestAnimationFrame(frame);
  }
  if (document.fonts && document.fonts.load) Promise.all([400, 500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Jost`))).catch(() => { }); requestAnimationFrame(frame);
})();
