// I sei boss. Ognuno si batte in un modo suo; qui ci sono solo le regole, i disegni stanno in scena.js.
const SCONTRI = [
  { nome: 'GATTO EVOCATORE', mossa: 'gomitoli', tip: 'Salta sui gomitoli: tornano indietro e lo stordiscono. Poi saltagli in testa!' },
  { nome: 'TALPA GIGANTE', mossa: 'buche', tip: 'Guarda dove trema la terra. Appena la talpa spunta, saltale in testa!' },
  { nome: 'ORCA ASSASSINA', mossa: 'carica', tip: 'Esci dalla corsia rossa: sbatte contro la roccia. Poi piombale addosso dall\'alto!' },
  { nome: 'GATTO AL VOLANTE', mossa: 'macchinina', tip: 'Non aspettare che si fermi: saltagli in testa mentre guida!' },
  { nome: 'TALPA TRIVELLA', mossa: 'trivella', tip: 'Prendi la torcia sulle piattaforme e accendila con [TORCIA]: la abbagli. Poi saltale in testa!' },
  { nome: "ORCA DELL'ABISSO", mossa: 'ingoia', tip: 'Portala a mordere un sottomarino, ma esci dal riquadro rosso. Poi piombale addosso!' },
];
const BUCHE = [3, 10, 17, 24]; // centri delle buche nell'arena, in caselle

Object.assign(World.prototype, {
  bossGo(b, st) { b.st = st; b.t = 0; b.n = 0; },
  startBoss() {
    const L = this.L, p = this.p, d = BOSS[L.boss], fy = L.base * TL, max = CFG.BOSS_HP[this.idx]; this.inArena = true; this.setGate(L.gate2, 5);
    // dopo una vita persa il boss riparte dai colpi che gli restavano
    this.boss = { type: L.boss, x: (L.arena + (this.idx % 3 ? 20 : 24)) * TL, y: this.water ? 6 * TL : fy - d.h, w: d.w, h: d.h, hp: this.bossHp || max, max, st: 'intro', t: 0, n: 0, giro: 0, dir: -1, lato: 1, vy: 0, phase: 0, wear: 0, fermo: 0, vita: 0, fy };
    if (p.hp < CFG.HP) { p.hp = CFG.HP; this.text('VITA PIENA!', cx(p), p.y - 30, '#8dff7a', 28); } this.snd('boss'); this.shake = 0.5;
  },
  stepBoss(b, dt) {
    const p = this.p, A = this.L.arena * TL, dx = cx(p) - cx(b), o = { A, dx, x0: A + 20, x1: A + 27 * TL - b.w - 20, k: b.hp <= b.max / 2 ? 1.15 : 1 };
    b.t += dt; b.phase += dt * 5; b.vita += dt; b.fermo += dt; b.hurtT = Math.max(0, (b.hurtT || 0) - dt); b.open = b.st === 'tired'; b.rage = o.k > 1;
    o.face = () => { b.dir = Math.sign(dx) || 1; };
    o.ground = () => { if (this.water) return; b.vy += CFG.GRAV * dt; b.y = Math.min(b.y + b.vy * dt, b.fy - b.h); if (b.y >= b.fy - b.h) b.vy = 0; };
    if (b.st === 'intro') { o.face(); o.ground(); if (b.t > 2) this.bossGo(b, 'idle'); }
    else if (b.st === 'tired') {
      o.ground(); // a terra si porta con un salto verso il centro, lontano da pareti e piattaforme
      if (!this.water && this.idx !== 1 && b.t < 0.8) { const g = clamp(b.x, A + 9 * TL, A + 18 * TL - b.w); if (!b.n) { b.n = 1; b.vy = g === b.x ? 0 : -520; } b.x += clamp(g - b.x, -700 * dt, 700 * dt); }
      if (b.t > CFG.T.tired) this.bossGo(b, 'idle');
    } else if (b.st === 'hit') { o.ground(); if (b.t > 1) { b.lato = dx > 0 ? -1 : 1; this.bossGo(b, 'idle'); } }
    else if (b.st === 'idle' && b.fermo > 30 && this.idx !== 1 && this.idx !== 3) { b.fermo = 0; this.bossStun(b, 'È STANCO!'); } // chi non riesce a stordirlo ha comunque la sua occasione
    else this[SCONTRI[this.idx].mossa](b, dt, o);
    if (this.state === 'play') this.bossTouch(b, o);
  },
  bossStun(b, s) { b.wear = 0; this.bossGo(b, 'tired'); this.shots = this.shots.filter(q => q.type !== 'bowl' || q.back); this.warns = this.warns.filter(w => w.k !== 'zone'); this.text(s, cx(b), b.y - 40, '#8dff7a', 30); this.snd('tired'); this.shake = 0.35; },
  bossTouch(b, o) {
    const p = this.p, low = b.st === 'tired' && !this.water ? 26 : 0, box = this.water ? b : { x: b.x + 8, y: b.y + low, w: b.w - 16, h: b.h - low };
    if (b.open && (this.stompable(box, 50) || (this.water && p.vy > 20 && hit(p, box) && cy(p) < cy(b) - 10))) return this.bossHit(b);
    if (this.water || b.corre || b.st === 'hit' || b.st === 'tired' || b.st === 'under' || !hit(p, box)) return;
    if (this.stompable(box, 34)) { this.bounce(true); this.text('NON COSÌ!', cx(b), b.y - 20, '#fff', 22); } else { const s = Math.sign(o.dx) || 1; p.vx = s * 380; p.x = clamp(p.x + s * 5, o.A + 20, o.A + 27 * TL - p.w); }
  },
  bossHit(b) {
    const p = this.p; b.hp = Math.max(0, b.hp - this.power()); b.fermo = 0; b.corre = false; this.bounce(true); if (this.water) p.vy = -420; b.hurtT = 0.6; this.boom(cx(b), b.y, 90); this.text(this.vulcane ? 'DOPPIO SBAM!' : 'SBAM!', cx(b), b.y - 30, '#ffe14d', 44); this.snd('bosshit'); this.shake = 0.4; this.bossGo(b, 'hit'); p.inv = Math.max(p.inv, 1.2); this.shots = []; this.warns = [];
    if (b.hp > 0) { this.addItem(b.hp * 2 <= b.max && !b.pollo ? (b.pollo = 'pollo') : 'biscotto', clamp(cx(b), this.L.arena * TL + 60, (this.L.arena + 26) * TL), b.y - 30, { fall: true }); return; }
    b.dead = true; for (let i = 0; i < 9; i++) { this.boom(b.x + rnd(b.w), b.y + rnd(b.h), 80); this.puff(b.x + rnd(b.w), b.y + rnd(b.h), 6); }
    this.boss = null; this.bossDead = true; this.bossT = 0; for (const e of this.enemies) if (e.summoned) this.kill(e); this.text('VITTORIA!', this.cam + CFG.VW / 2, 300, '#ffe14d', 70); this.snd('bossdie'); this.shake = 0.8;
  },
  fulmini(b, n, o) { const l = [cx(this.p)]; for (let i = 0; l.length < n && i < 60; i++) { const x = rnd(o.A + 60, o.A + 26 * TL); if (l.every(q => Math.abs(q - x) > 190)) l.push(x); } l.forEach((x, i) => this.warns.push({ k: 'bolt', x, t: -i * 0.18, at: 1.15, life: 1.5 })); this.snd('warn'); },
  // Livello 1: tennis coi gomitoli
  gomitoli(b, dt, o) {
    o.ground(); o.face(); const tx = b.lato > 0 ? o.x1 - 50 : o.x0 + 50;
    if (b.st === 'idle') {
      if (Math.abs(b.x - tx) > 30) { this.puff(cx(b), b.y + 60, 8, '#c79bff'); b.x = tx; this.puff(cx(b), b.y + 60, 8, '#c79bff'); this.snd('summon'); } // cambia lato in una nuvola
      else if (Math.abs(o.dx) < 220 && b.t > 0.3) b.lato *= -1;
      if (b.t > 0.9 / o.k) this.bossGo(b, ['ball', 'ball', 'bolt'][b.giro++ % 3]);
    } else if (b.st === 'ball') {
      const n = b.rage ? 2 : 1; if (b.n < n && b.t > 0.8 + b.n * 1.3) { b.n++; this.shot('bowl', cx(b) + b.dir * 66, b.fy - 32, b.dir * 250 * o.k, 0, { r: 30, dmg: CFG.DMG.bowl, roll: true, life: 6 }); this.snd('bowl'); } if (b.t > 0.8 + n * 1.3 + 0.5) this.bossGo(b, 'idle');
    } else { if (!b.n) { b.n = 1; this.fulmini(b, b.rage ? 4 : 3, o); if (b.rage && !this.enemies.some(e => e.summoned)) { const x = o.A + 13 * TL; this.spawn('cat', x, b.fy - 80, false, { summoned: true, cd: 1.5 }); this.puff(x, b.fy - 80, 8, '#c79bff'); this.snd('summon'); } } if (b.t > 2.2) this.bossGo(b, 'idle'); }
  },
  // Livello 2: acchiappa la talpa
  buche(b, dt, o) {
    const p = this.p; b.dir = Math.sign(o.dx) || 1;
    if (b.st === 'idle') { this.puff(cx(b), b.fy, 10, '#8a5a34'); this.snd('dig'); this.bossGo(b, 'under'); b.y = b.fy + 20; }
    else if (b.st === 'under') { b.y = b.fy + 20; if (b.t > 0.6) { const l = BUCHE.map(q => o.A + q * TL).filter(x => x !== b.buca), d = x => Math.abs(x - cx(p)), v = l.filter(x => d(x) > 170 && d(x) < 620); b.buca = v.length ? pick(v) : l.sort((x, y) => Math.abs(d(x) - 400) - Math.abs(d(y) - 400))[0]; b.x = b.buca - b.w / 2; this.bossGo(b, 'trema'); this.snd('warn'); } }
    else if (b.st === 'trema') { b.y = b.fy + 20; if (Math.floor(b.t * 8) !== b.n) { b.n = Math.floor(b.t * 8); this.puff(b.buca + rnd(-50, 50), b.fy, 1, '#8a5a34'); } if (b.t > 1) { this.bossGo(b, 'su'); this.snd('pop'); this.puff(b.buca, b.fy, 10, '#8a5a34'); } }
    else {
      b.y = b.fy - b.h * Math.min(1, b.t * 6); b.open = b.t > 0.1; if (b.t < 0.2 && p.vy >= 0 && p.y + p.h > b.fy - 20 && hit(p, b)) this.hurt(CFG.DMG.mole, { from: cx(b) });
      if (!b.n && b.t > 0.7) { b.n = 1; const x = cx(p); this.warns.push({ k: 'mark', x, t: 0, life: 1.15 }); this.lob('rock', cx(b), b.y - 30, x, b.fy, 1.15, 1100, { r: 34, dmg: CFG.DMG.rock }); this.snd('throw'); }
      if (b.n === 1 && b.rage && b.t > 1.2) { b.n = 2; for (const q of [-120, 120]) this.lob('dirt', cx(b), b.y + 20, cx(p) + q, cy(p), 0.95, 1000, { dmg: CFG.DMG.dirt, r: 15 }); this.snd('throw'); }
      if (b.t > 2.5 / o.k) this.bossGo(b, 'idle');
    }
  },
  // Livello 3: la carica dell'orca, che finisce contro la roccia
  carica(b, dt, o) {
    const p = this.p, casa = b.lato > 0 ? o.x1 : o.x0;
    if (b.st === 'idle') {
      b.dir = -b.lato; b.x += clamp(casa - b.x, -500 * dt, 500 * dt); b.y += clamp(cy(p) - b.h / 2 - b.y, -200 * dt, 200 * dt); b.y = clamp(b.y, 1.5 * TL, 10 * TL);
      if (b.rage && !b.pesce) { b.pesce = 1; this.spawn('fish', o.A + 13 * TL, 3 * TL, true, { summoned: true, cd: 2 }); this.puff(o.A + 13 * TL, 3 * TL, 6, '#bff'); }
      if (b.t > 1.1 && Math.abs(b.x - casa) < 5) this.bossGo(b, 'mira');
    } else if (b.st === 'mira') {
      if (!b.n) { b.n = 1; b.z = { k: 'zone', x: o.A, y: 0, w: 27 * TL, h: 130, t: 0, at: 1.5, life: 1.55 }; this.warns.push(b.z); this.snd('danger'); }
      if (b.t < 0.55) b.z.y = clamp(cy(p) - 65, 1.1 * TL, 12 * TL - 130); b.y += (b.z.y + 65 - b.h / 2 - b.y) * Math.min(1, dt * 8); if (b.t > 1.5) { this.bossGo(b, 'corsa'); this.snd('bite'); }
    } else {
      b.x += b.dir * 1050 * dt; if (hit(p, { x: b.x + 20, y: b.y + 18, w: b.w - 40, h: b.h - 36 })) this.hurt(CFG.DMG.charge, { from: cx(b) });
      if (b.x < o.x0 || b.x > o.x1) { b.x = clamp(b.x, o.x0, o.x1); b.lato *= -1; this.shake = 0.5; this.snd('rock'); this.puff(b.dir > 0 ? b.x + b.w : b.x, cy(b), 12, '#cdbfae'); if (b.rage && !b.doppia) { b.doppia = true; b.dir = -b.lato; this.bossGo(b, 'mira'); } else { b.doppia = false; this.bossStun(b, 'HA SBATTUTO!'); } }
    }
  },
  // Corsa a terra, da una parete all'altra: la usano macchinina e trivella
  corsa(b, dt, o, avviso, v, dmg) {
    b.avviso = avviso; if (b.t < avviso) { o.ground(); b.dir = cx(b) < o.A + 13.5 * TL ? 1 : -1; if (!b.n) { b.n = 1; this.snd(this.idx === 3 ? 'honk' : 'drill'); } return false; }
    b.corre = true; b.x += b.dir * v * dt; const p = this.p, z = { x: b.x + 14, y: b.fy - 72, w: b.w - 28, h: 72 }; if (hit(z, p) && !(b.open && p.vy > 40 && p.y + p.h < b.y + 60)) this.hurt(dmg, { from: cx(b) });
    if (b.x > o.x0 && b.x < o.x1) return false; b.x = clamp(b.x, o.x0, o.x1); b.corre = false; this.shake = 0.3; this.snd('rock'); this.puff(cx(b), b.fy, 8, '#cdbfae'); return true;
  },
  // Livello 4: il gatto in macchinina, si colpisce al volo
  macchinina(b, dt, o) {
    b.open = true; if (b.st === 'idle') { o.ground(); if (b.t > 0.5) { b.giro++; this.bossGo(b, b.giro % 3 ? 'car' : 'bolt'); } }
    else if (b.st === 'car') { if (b.corre && b.rage && Math.floor((b.t - b.avviso) / 0.75) >= b.n) { b.n++; this.warns.push({ k: 'bolt', x: cx(b), t: 0, at: 0.95, life: 1.3 }); } if (this.corsa(b, dt, o, 0.95, 430 * o.k, CFG.DMG.car)) this.bossGo(b, 'idle'); }
    else { o.ground(); if (!b.n) { b.n = 1; this.fulmini(b, 3, o); } if (b.t > 2) this.bossGo(b, 'idle'); }
  },
  // Livello 5: la trivella nel buio, da abbagliare con la torcia
  trivella(b, dt, o) {
    const p = this.p; if (p.torch > 0 && b.vista !== p.accese && Math.abs(o.dx) < 900) { // ogni torcia accesa vale una volta sola
      b.vista = p.accese; b.corre = false; this.bossStun(b, 'ABBAGLIATA!'); return; }
    if (!p.torches && p.torch <= 0 && !this.items.some(i => i.type === 'torch' && i.x > o.A)) { // quelle dimenticate nel livello non contano
      b.buio = (b.buio || 0) + dt; if (b.buio > 3.5) { b.buio = 0; b.torce = (b.torce || 0) + 1; const x = o.A + [6, 21].sort((q, r) => Math.abs(o.A + q * TL - cx(p)) - Math.abs(o.A + r * TL - cx(p)))[0] * TL; this.addItem('torch', x, 9 * TL - 26); this.puff(x, 9 * TL - 26, 6, '#ffb23e'); this.snd('power'); } }
    if (b.st === 'idle') { o.ground(); o.face(); if (b.t > 1 / o.k) this.bossGo(b, b.giro++ % 2 ? 'dirt' : 'drill'); }
    else if (b.st === 'drill') { if (this.corsa(b, dt, o, 1.2, 460 * o.k, CFG.DMG.drill)) this.bossGo(b, 'idle'); }
    else { o.ground(); o.face(); if (b.n < (b.rage ? 3 : 2) && b.t > 0.6 + b.n * 0.5) { this.lob('dirt', cx(b), b.y + 20, cx(p), cy(p), 1.05, 1000, { dmg: CFG.DMG.dirt, r: 15 }); b.n++; this.snd('throw'); } if (b.t > 2) this.bossGo(b, 'idle'); }
  },
  // Livello 6: l'orca ingoia tutto, anche i sottomarini
  ingoia(b, dt, o) {
    const p = this.p, subs = this.shots.filter(s => s.type === 'sub'); b.subT = (b.subT === undefined ? 0.3 : b.subT) - dt;
    if (b.subT <= 0 && subs.length < 3) { b.subT = b.rage ? 2.8 : 2.4; const s = b.daDove = -(b.daDove || 1), y = clamp(cy(p) + rnd(-150, 150), 2.4 * TL, 11 * TL); this.shot('sub', s > 0 ? o.A - 40 : o.A + 27 * TL + 40, y, s * 135, 0, { dmg: CFG.DMG.sub, r: 24, hw: 48, life: 11 }); this.snd('sub'); }
    if (b.st === 'idle') { o.face(); const tx = o.dx > 0 ? o.x0 : o.x1; b.x += clamp(tx - b.x, -300 * dt, 300 * dt); b.y += clamp(cy(p) - b.h / 2 - b.y, -140 * dt, 140 * dt); b.y = clamp(b.y, 1.5 * TL, 10 * TL); if (b.t > 1.5 / o.k) this.bossGo(b, 'swallow'); return; }
    const w = 2 / o.k; if (!b.n) { b.n = 1; o.face(); b.z = { k: 'zone', x: 0, y: 0, w: 440, h: 250, t: 0, at: w, life: w + 0.3 }; this.warns.push(b.z); this.snd('danger'); }
    const z = b.z; if (b.t < 0.7) { z.x = clamp(cx(p) - 220, o.A, o.A + 27 * TL - 440); z.y = clamp(cy(p) - 125, TL, 12 * TL - 250); }
    if (b.t < w) { b.x += (z.x + 220 - b.dir * 330 - b.w / 2 - b.x) * Math.min(1, dt * 4); b.y += (z.y + 125 - b.h / 2 - b.y) * Math.min(1, dt * 4); return; }
    if (b.n === 1) {
      b.n = 2; this.snd('bite'); this.shake = 0.4; const preso = subs.filter(s => s.x > z.x - 20 && s.x < z.x + z.w + 20 && s.y > z.y - 10 && s.y < z.y + z.h + 10);
      if (hit(z, { x: p.x + 14, y: p.y + 14, w: p.w - 28, h: p.h - 28 })) { this.text('GNAM!', cx(p), p.y - 20, '#ff5a4d', 60); this.hurt(CFG.DMG.bite, { from: cx(b) }); }
      if (preso.length && this.state === 'play') { for (const s of preso) { s.life = 0; this.boom(s.x, s.y, 90); } b.x = clamp(z.x + 220 - b.w / 2, o.x0, o.x1); this.bossStun(b, 'BOOM! INDIGESTIONE!'); return; }
    }
    if (b.t < w + 0.3) b.x += b.dir * 1500 * dt; else if (b.t > w + 0.6) { b.x = clamp(b.x, o.x0, o.x1); this.bossGo(b, 'idle'); }
  },
});
