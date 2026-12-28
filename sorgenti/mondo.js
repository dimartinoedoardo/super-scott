// Regole del gioco: movimento, nemici, boss, power-up. Nessun disegno qui dentro.
const TL = CFG.TILE;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[Math.floor(Math.random() * a.length)];
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
const NOINPUT = { l: 0, r: 0, u: 0, d: 0, jump: 0, jumpP: 0, sprint: 0, fireP: 0, diceP: 0, torchP: 0, aim: null }; // aim = punto mirato col mouse, in coordinate del livello

const ENEMY = {
  cat: { w: 50, h: 50 }, hat: { w: 50, h: 56 }, dog: { w: 50, h: 50 }, mole: { w: 46, h: 44 }, moleT: { w: 52, h: 46 },
  fish: { w: 50, h: 34 }, squid: { w: 44, h: 60 }, shark: { w: 130, h: 52 }, robot: { w: 84, h: 100 },
};
const BOSS = { gatto: { w: 110, h: 118 }, talpa: { w: 130, h: 118 }, orca: { w: 250, h: 110 } };

// Sorteggio di un power-up: gli oggetti inutili nella zona sono esclusi.
function powerPool(zone, noPurple) {
  let l = ['wind', 'fire', 'frisbee', 'red'];
  if (!noPurple) l.push('purple');
  if (zone !== 'acqua') l.push('armor');
  if (zone === 'prateria') l.push('glasses');
  if (zone === 'sotto') l.push('torch');
  return l;
}
const randomPower = (zone, noPurple) => (Math.random() < CFG.STAR_CHANCE ? 'star' : pick(powerPool(zone, noPurple)));
const randomFood = () => { const r = Math.random(); return r < 0.4 ? 'biscotto' : r < 0.7 ? 'wurstel' : r < 0.9 ? 'pollo' : 'bistecca'; };

class World {
  constructor(idx) {
    const L = idx < 0 ? buildTraining() : buildLevel(idx);
    this.idx = idx; this.L = L; this.zone = L.zone; this.water = L.zone === 'acqua'; this.hard = idx >= 3;
    this.W = L.W; this.grid = L.grid; this.t = 0; this.events = []; this.fx = []; this.shots = []; this.pshots = [];
    this.enemies = []; this.items = []; this.vulcane = null; this.boss = null; this.shake = 0; this.plane = null;
    this.airT = rnd(22, 32); this.state = 'play'; this.stateT = 0; this.lives = CFG.LIVES; this.deaths = 0;
    this.gateOpen = false; this.inArena = false; this.bossDead = false; this.revealed = false; this.warns = [];
    this.movers = L.movers.map(m => ({ ox: m.x * TL, oy: m.y * TL, x: m.x * TL, y: m.y * TL, w: m.w * TL, h: 18, range: m.range * TL, axis: m.axis, dx: 0, dy: 0 }));
    for (const e of L.ents) this.spawn(e.type, (e.x + 0.5) * TL, (e.gy - e.h) * TL, e.h > 0);
    for (const it of L.items) {
      if (it.type === 'cibo' && Math.random() > 0.65) continue;
      this.addItem(it.type === 'cibo' ? randomFood() : it.type, (it.x + 0.5) * TL, it.y * TL + 24);
    }
    this.catsTotal = this.enemies.filter(e => e.type === 'cat' || e.type === 'hat').length;
    this.cats = this.catsTotal;
    this.spawnPt = { x: 3 * TL, y: (this.water ? 8 : L.tops[3]) * TL - 50 };
    this.cpHit = false;
    this.p = {
      x: this.spawnPt.x, y: this.spawnPt.y, w: 50, h: 48, vx: 0, vy: 0, face: 1, hp: CFG.HP, st: CFG.STAMINA, tired: false, ground: false,
      inv: 0, weapon: null, armor: false, wind: 0, red: 0, purple: 0, glasses: 0, torch: 0, slow: 0, ink: 0,
      dice: 0, torches: 0, rolling: 0, diceRes: null, coy: 0, buf: 0, cd: 0, phase: 0, sprinting: false, gliding: false, shootT: 0, hurtT: 0,
    };
    this.safe = { ...this.spawnPt }; this.cam = 0; this.lesson = 0; this.did = { sprint: 0, kill: 0 };
    if (L.lessons) { this.gateOpen = true; this.airT = 1e9; }
  }
  snd(n) { this.events.push(n); }
  tile(x, y) { if (x < 0 || x >= this.W) return 1; if (y < 0 || y >= 15) return 0; return this.grid[y * this.W + x]; }
  solidT(v) { return v && v !== 2; }
  solidAt(px, py) { return this.solidT(this.tile(Math.floor(px / TL), Math.floor(py / TL))); }
  groundBelow(px, py) {
    const x = Math.floor(px / TL);
    for (let y = Math.max(0, Math.floor(py / TL)); y < 15; y++) if (this.solidT(this.tile(x, y))) return y * TL;
    return CFG.VH;
  }
  // --- effetti -------------------------------------------------------------
  text(s, x, y, col = '#ffe14d', size = 26) { // le scritte non si sovrappongono: la nuova sale sopra le altre
    const T = this.fx.filter(f => f.k === 'text' && f.t < 0.75); if (T.some(f => f.s === s)) return; for (let i = 0; i < 8; i++) { const f = T.find(f => Math.abs(f.x - x) < 360 && Math.abs(f.y - y) < (f.size + size) * 0.62); if (!f) break; y = f.y - (f.size + size) * 0.64; }
    this.fx.push({ k: 'text', s, x, y, t: 0, life: 0.9, col, size, rot: rnd(-0.15, 0.15) }); }
  puff(x, y, n = 8, col = '#fff') { for (let i = 0; i < n; i++) this.fx.push({ k: 'puff', x, y, vx: rnd(-150, 150), vy: rnd(-170, 60), t: 0, life: rnd(0.35, 0.7), r: rnd(7, 17), col }); }
  boom(x, y, s) { this.fx.push({ k: 'boom', x, y, t: 0, life: 0.35, s: s || 46 }); }
  // --- creazione -----------------------------------------------------------
  spawn(type, x, y, floating, opt) {
    const d = ENEMY[type];
    const e = { type, x: x - d.w / 2, y: floating ? y - d.h / 2 : y - d.h, w: d.w, h: d.h, vx: 0, vy: 0, dir: -1, t: rnd(1), st: 'walk', cd: rnd(0.8, 1.8), hx: x, hy: y, phase: rnd(6), ...opt };
    if (type === 'mole') { e.st = 'hide'; e.base = y; this.moleRange(e); }
    if (type === 'moleT') { e.st = 'under'; e.base = y; e.cd = rnd(0.3, 1); }
    if (type === 'robot') { e.hp = CFG.ROBOT_HP; e.shield = 0; e.cd = 2; e.x0 = this.L.robotX * TL + 60; e.x1 = this.L.gate1 * TL - d.w - 30; }
    if (type === 'shark' || type === 'fish' || type === 'squid') e.st = 'swim';
    this.enemies.push(e); return e;
  }
  moleRange(e) {
    const c = Math.floor(cx(e) / TL), row = Math.round(e.base / TL);
    const ok = x => this.solidT(this.tile(x, row)) && !this.solidT(this.tile(x, row - 1));
    let a = c, b = c; while (a > 0 && ok(a - 1)) a--; while (b < this.W - 1 && ok(b + 1)) b++;
    e.x0 = a * TL + 4; e.x1 = (b + 1) * TL - e.w - 4;
  }
  addItem(type, x, y, opt) { const it = { type, x: x - 20, y: y - 20, w: 40, h: 40, t: rnd(6), ...opt }; this.items.push(it); return it; }
  shot(type, x, y, vx, vy, o) { const s = { type, x, y, vx, vy, r: 14, g: 0, dmg: 0, life: 6, t: 0, ...o }; this.shots.push(s); return s; }
  lob(type, x, y, tx, ty, t, g, o) { return this.shot(type, x, y, (tx - x) / t, (ty - y - 0.5 * g * t * t) / t, { g, ...o }); }
  // --- fisica --------------------------------------------------------------
  move(e, dt, plats = true) {
    e.wall = 0; e.head = null; e.onMover = null; const wasG = e.ground; e.ground = false;
    e.x += e.vx * dt;
    const y0 = Math.floor((e.y + 2) / TL), y1 = Math.floor((e.y + e.h - 2) / TL);
    for (let y = y0; y <= y1; y++) {
      const xr = Math.floor((e.x + e.w) / TL), xl = Math.floor(e.x / TL);
      if (e.vx >= 0 && this.solidT(this.tile(xr, y))) { e.x = xr * TL - e.w - 0.01; e.wall = 1; e.vx = 0; }
      else if (e.vx <= 0 && this.solidT(this.tile(xl, y))) { e.x = (xl + 1) * TL + 0.01; e.wall = -1; e.vx = 0; }
    }
    const oldB = e.y + e.h; e.y += e.vy * dt;
    const x0 = Math.floor((e.x + 3) / TL), x1 = Math.floor((e.x + e.w - 3) / TL);
    if (e.vy >= 0) {
      const r = Math.floor((e.y + e.h) / TL);
      for (let x = x0; x <= x1; x++) {
        const v = this.tile(x, r);
        if (this.solidT(v) || (v === 2 && plats && oldB <= r * TL + 2)) { e.y = r * TL - e.h; e.vy = 0; e.ground = true; }
      }
      if (plats) for (const m of this.movers) {
        if (e.x + e.w > m.x + 4 && e.x < m.x + m.w - 4 && oldB <= m.y - m.dy + 6 && e.y + e.h >= m.y - (wasG ? 4 : 0)) { e.y = m.y - e.h; e.vy = 0; e.ground = true; e.onMover = m; }
      }
    } else {
      const r = Math.floor(e.y / TL);
      for (let x = x0; x <= x1; x++) if (this.solidT(this.tile(x, r))) {
        e.y = (r + 1) * TL + 0.01; e.vy = 0;
        if (!e.head || Math.abs((x + 0.5) * TL - cx(e)) < Math.abs((e.head[0] + 0.5) * TL - cx(e))) e.head = [x, r];
      }
    }
  }
  // --- danni ---------------------------------------------------------------
  hurt(d, o = {}) {
    const p = this.p;
    if (this.state !== 'play' || (p.inv > 0 && !o.force)) return false;
    if (d > 0) {
      p.hp = Math.max(0, p.hp - d); p.inv = CFG.INV; p.hurtT = 0.35; this.snd('hurt'); this.shake = 0.25;
      this.text('-' + d, cx(p), p.y - 16, '#ff5a4d', 32); this.boom(cx(p), cy(p), 40);
      if (p.weapon || p.armor) { p.weapon = null; p.armor = false; this.text('POWER-UP PERSO', cx(p), p.y - 46, '#fff', 18); }
      if (o.from !== undefined && !this.water) { p.vy = -330; p.vx = o.from < cx(p) ? 260 : -260; }
    }
    if (o.slow) p.slow = o.slow;
    if (p.hp <= 0) this.die();
    return true;
  }
  die() { if (this.state !== 'play') return; this.p.hp = 0; this.state = 'dead'; this.stateT = 0; if (!this.L.lessons) this.lives--; this.deaths++; this.snd('die'); this.p.vy = -620; }
  respawn() {
    const p = this.p; Object.assign(p, { ...this.spawnPt, vx: 0, vy: 0, hp: CFG.HP, st: CFG.STAMINA, tired: false, inv: 2.2, weapon: null, armor: false, wind: 0, red: 0, purple: 0, slow: 0, ink: 0, glasses: 0, torch: 0, rolling: 0, face: 1, buf: 0 });
    this.shots = []; this.warns = []; this.vulcane = null; this.state = 'play'; this.safe = { ...this.spawnPt };
    if (this.inArena) { this.inArena = false; this.boss = null; this.enemies = this.enemies.filter(e => !e.summoned); this.setGate(this.L.gate2, 0); }
  }
  setGate(x, v) { for (let y = this.zone === 'sotto' ? 1 : 0; y < this.L.base; y++) this.grid[y * this.W + x] = v; }
  kill(e, how) {
    if (e.dead) return;
    e.dead = true; this.did.kill++; this.puff(cx(e), cy(e), 9); this.boom(cx(e), cy(e), 44); this.text(how || pick(['SBAM!', 'POW!', 'BAU!', 'STONK!']), cx(e), e.y - 10); this.snd('stomp');
    if ((e.type === 'cat' || e.type === 'hat') && !e.summoned) {
      this.cats--;
      if (this.cats === 0 && !this.revealed) {
        this.revealed = true; const dogs = this.enemies.filter(d => d.type === 'dog' && !d.dead);
        if (dogs.length) { this.text('TUTTI I GATTI SCONFITTI!', cx(this.p), this.p.y - 70, '#8dff7a', 30); this.snd('power'); }
        dogs.forEach((d, i) => { d.st = 'gift'; d.t = -i * 0.8; if (Math.abs(d.x - this.p.x) > 700) { d.x = this.cam - 80 - i * 70; d.y = this.p.y; } });
      }
    }
  }
  power() { return this.vulcane ? 2 : 1; }
  // --- power-up ------------------------------------------------------------
  give(type) {
    const p = this.p, T = CFG.T;
    if (CFG.FOOD[type]) { p.hp = Math.min(CFG.HP, p.hp + CFG.FOOD[type]); this.text('+' + CFG.FOOD[type] + ' ' + NAMES[type], cx(p), p.y - 20, '#8dff7a', 24); this.snd('eat'); return; }
    if (type === 'wind') p.wind = T.wind; else if (type === 'red') p.red = T.red; else if (type === 'purple') p.purple = T.purple;
    else if (type === 'glasses') p.glasses = T.glasses; else if (type === 'torch') p.torches++; else if (type === 'dice') p.dice++;
    else if (type === 'fire' || type === 'frisbee') p.weapon = type; else if (type === 'armor') p.armor = true;
    else if (type === 'star') { this.vulcane = { t: T.star, x: cx(p) - p.face * 120, y: p.y + p.h, cd: 0.8, born: 0, face: p.face }; this.shake = 0.6; this.snd('volcano'); }
    this.text(NAMES[type], cx(p), p.y - 24, type === 'purple' ? '#d69bff' : '#ffe14d', 24); this.snd(type === 'purple' ? 'bad' : 'power');
  }
  // --- ciclo ---------------------------------------------------------------
  step(dt, inp = NOINPUT) {
    this.t += dt; this.stateT += dt; this.shake = Math.max(0, this.shake - dt);
    for (const f of this.fx) { f.t += dt; if (f.k === 'puff') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.96; } else if (f.k === 'text') f.y -= 46 * dt; else if (f.k === 'pup') this.stepPup(f, dt); }
    this.fx = this.fx.filter(f => f.t < f.life);
    if (this.state === 'dead') {
      this.p.vy += 1500 * dt; this.p.y += this.p.vy * dt;
      if (this.stateT > 1.7) { if (this.lives > 0) this.respawn(); else this.state = 'over'; }
      return;
    }
    if (this.state === 'over' || this.state === 'complete') return;
    for (const m of this.movers) { const o = Math.sin(this.t * 1.1) * m.range, nx = m.ox + (m.axis === 'x' ? o : 0), ny = m.oy + (m.axis === 'y' ? o : 0); m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny; }
    this.stepPlayer(dt, inp);
    if (this.state !== 'play') return;
    for (const e of this.enemies) if (!e.dead && (Math.abs(e.x - this.p.x) < 1300 || e.st === 'gift' || e.st === 'buried')) this.stepEnemy(e, dt);
    this.enemies = this.enemies.filter(e => !e.dead);
    this.stepShots(dt); this.stepItems(dt); this.stepAir(dt); this.stepVulcane(dt); this.stepArena(dt);
    const lock = this.inArena, a = this.L.arena * TL + 8;
    const goal = lock ? a : clamp(cx(this.p) - 500 + this.p.face * 40, 0, (this.gateOpen ? this.W * TL : (this.L.gate1 + 1) * TL) - CFG.VW);
    this.cam += (goal - this.cam) * Math.min(1, dt * (lock ? 3 : 6));
  }
  stepPlayer(dt, inp) {
    const p = this.p;
    for (const k of ['inv', 'wind', 'red', 'purple', 'glasses', 'torch', 'slow', 'ink', 'cd', 'shootT', 'hurtT', 'coy', 'buf']) p[k] = Math.max(0, p[k] - dt);
    const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), dy = (inp.d ? 1 : 0) - (inp.u || (this.water && inp.jump) ? 1 : 0), moving = this.water ? dx || dy : dx;
    if (p.aimT > 0) p.aimT -= dt; else if (dx) p.face = dx; // dopo un tiro mirato Scott resta girato verso il bersaglio
    // stamina: 8 secondi di sprint, si ricarica camminando
    p.sprinting = !!(inp.sprint && moving && (p.wind > 0 || (p.st > 0 && !p.tired)));
    if (p.sprinting) this.did.sprint += dt;
    if (p.sprinting && !p.wind) { p.st = Math.max(0, p.st - dt); if (p.st === 0) p.tired = true; }
    else if (!p.sprinting) { p.st = Math.min(CFG.STAMINA, p.st + dt * (moving ? CFG.REC_WALK : CFG.REC_IDLE)); if (p.st > 1) p.tired = false; }
    const k = (p.red ? CFG.RED : 1) * (p.purple ? CFG.PURPLE : 1) * (p.slow ? CFG.MUSSEL_SLOW : 1);
    p.phase += dt * (Math.abs(p.vx) + (this.water ? Math.abs(p.vy) + 60 : 0)) * 0.045;
    if (this.water) {
      const s = (p.sprinting ? CFG.SWIM_SPRINT : CFG.SWIM) * k, n = dx && dy ? 0.8 : 1, a = Math.min(1, dt * 9);
      p.vx += (dx * s * n - p.vx) * a; p.vy += (dy * s * n - p.vy) * a;
      this.move(p, dt, false); if (p.y < TL * 1.1) { p.y = TL * 1.1; p.vy = Math.max(0, p.vy); }
      if (p.head) this.bump(p.head);
      if (p.ground) { const c = [Math.floor(cx(p) / TL), Math.floor((p.y + p.h + 4) / TL)]; this.bump(c); }
    } else {
      const s = dx * (p.sprinting ? CFG.SPRINT : CFG.WALK) * k, acc = (p.ground ? 2400 : 1700) * dt;
      p.vx += clamp(s - p.vx, -acc, acc);
      if (inp.jumpP) p.buf = 0.12;
      if (p.ground) p.coy = 0.1;
      if (p.buf > 0 && p.coy > 0) { p.vy = -CFG.JUMP; p.buf = p.coy = 0; p.ground = false; this.snd('jump'); this.puff(cx(p), p.y + p.h, 3, '#f4ead2'); }
      if (!inp.jump && p.vy < -300 && !p.bounce) p.vy = -300;
      if (p.vy >= 0) p.bounce = false;
      p.vy = Math.min(p.vy + CFG.GRAV * dt, 950);
      p.gliding = p.armor && inp.jump && p.vy > 0 && !p.ground; if (p.gliding) p.vy = Math.min(p.vy, 95);
      const m = p.onMover; if (m && this.movers.includes(m)) { p.x += m.dx; if (m.dy > 0) p.y += m.dy; }
      p.drop = Math.max(0, (p.drop || 0) - dt); if (inp.d && p.ground && this.tile(Math.floor(cx(p) / TL), Math.floor((p.y + p.h + 4) / TL)) === 2) { p.drop = 0.18; this.did.drop = true; }
      this.move(p, dt, p.drop <= 0);
      if (p.head) this.bump(p.head);
      if (p.ground && !p.onMover) {
        const c = Math.floor(cx(p) / TL), r = Math.floor((p.y + p.h + 4) / TL);
        if ([-1, 0, 1].every(i => this.tile(c + i, r) === 1)) this.safe = { x: c * TL, y: p.y };
      }
      if (p.y > CFG.VH + 40) { this.hurt(CFG.PIT, { force: true }); if (this.state === 'play') { p.x = this.safe.x; p.y = this.safe.y - 4; p.vx = p.vy = 0; p.inv = 1.8; } else return; }
    }
    if (inp.fireP && p.weapon && p.cd <= 0) {
      let ux = p.face, uy = 0; const aim = inp.aim; if (aim) { const ax = aim.x - cx(p), ay = aim.y - p.y - 14, l = Math.hypot(ax, ay); if (l > 8) { ux = ax / l; uy = ay / l; if (Math.abs(ax) > 6) p.face = Math.sign(ax); } }
      const n = this.pshots.length;
      if (p.weapon === 'fire' && this.pshots.filter(s => s.type === 'fire').length < 3) { this.pshots.push({ type: 'fire', x: cx(p) + ux * 34, y: p.y + 14 + Math.min(uy * 34, 18), vx: ux * 520, vy: aim ? uy * 520 : this.water ? 0 : 60, r: 12, t: 0, life: 1.8, straight: aim ? 0.7 : 0 }); p.cd = 0.28; p.shootT = 0.2; this.snd('shoot'); }
      else if (p.weapon === 'frisbee' && !this.pshots.some(s => s.type === 'frisbee')) { this.pshots.push({ type: 'frisbee', x: cx(p) + ux * 30, y: p.y + 16 + Math.min(uy * 30, 16), vx: ux * 620, vy: uy * 620, r: 20, t: 0, life: 4, d: 0, back: false, hitl: [] }); p.cd = 0.3; p.shootT = 0.2; this.snd('throw'); }
      if (aim && this.pshots.length > n) p.aimT = 0.25;
    }
    if (inp.diceP && p.dice > 0 && !p.rolling) { p.dice--; p.rolling = CFG.T.dice; this.did.dice = true; this.snd('dice'); }
    if (p.rolling > 0) { p.rolling = Math.max(0, p.rolling - dt); if (p.rolling === 0) this.give(randomPower(this.zone)); }
    if (inp.torchP && p.torches > 0 && p.torch <= 0) { p.torches--; p.torch = CFG.T.torch; this.text('TALPE ACCECATE!', cx(p), p.y - 24, '#ffb23e'); this.snd('torch'); }
    if (!this.cpHit && cx(p) > (this.L.cp + 1.5) * TL) { this.cpHit = true; this.setSpawn(this.L.cp + 1.5); }
  }
  setSpawn(col) { this.spawnPt = { x: col * TL, y: (this.water ? 8 : this.L.tops[Math.floor(col)]) * TL - 50 }; this.text('CHECKPOINT!', cx(this.p), this.p.y - 40, '#8dff7a', 28); this.snd('check'); }
  bump([x, r]) {
    if (this.tile(x, r) !== 3) return;
    this.grid[r * this.W + x] = 4; let it = this.L.blocks[x + ',' + r]; if (it === 'casuale') it = Math.random() < 0.25 ? 'dice' : randomPower(this.zone);
    this.addItem(it, (x + 0.5) * TL, r * TL - 24, { pop: 0.35, vx: 0, vy: 0, roll: this.water ? 0 : [this.p.face, -this.p.face].find(d => this.groundBelow((x + 0.5 + d * 1.3) * TL, r * TL) < CFG.VH) || 0 }); this.snd('block'); this.puff((x + 0.5) * TL, r * TL, 4, '#ffe9a8');
  }
  stompable(e, h) {
    const p = this.p; if (!hit(p, e)) return false;
    if (this.water) return p.vy > 30 && p.y + p.h * 0.6 < e.y + e.h * 0.5;
    return p.vy > 40 && p.y + p.h - e.y < (h || 30) + p.vy / 60;
  }
  bounce(big) { const p = this.p; p.vy = this.water ? -320 : big ? -760 : -560; p.bounce = true; p.ground = false; }
  // --- nemici --------------------------------------------------------------
  stepEnemy(e, dt) {
    const p = this.p, dx = cx(p) - cx(e), dy = cy(p) - cy(e), D = CFG.DMG, h = this.hard ? 1.2 : 1;
    e.t += dt; e.cd -= dt; e.phase += dt * (2 + Math.abs(e.vx) * 0.04);
    switch (e.type) {
      case 'cat': case 'dog': {
        if (e.type === 'dog' && e.st === 'gift') return this.stepGift(e, dt);
        const near = e.type === 'cat' && Math.abs(dx) < 340 && Math.abs(dy) < 110;
        if (e.st === 'walk') {
          if (near && Math.abs(dx) > 30) e.dir = Math.sign(dx);
          e.vx = e.dir * (near ? 125 * h : 55);
          const fx = e.dir > 0 ? e.x + e.w + 4 : e.x - 4;
          if (e.ground && !this.solidAt(fx, e.y + e.h + 10)) { e.vx = 0; if (!near) e.dir *= -1; }
          if (e.wall) e.dir = -e.wall;
          if (near && Math.abs(dx) < 74 && Math.abs(dy) < 62 && e.cd <= 0) { e.st = 'wind'; e.t = 0; e.vx = 0; }
        } else if (e.st === 'wind') { e.vx = 0; if (e.t > 0.42 / h) { e.st = 'claw'; e.t = 0; this.snd('claw'); } }
        else if (e.st === 'claw') {
          const z = { x: e.dir > 0 ? cx(e) : cx(e) - 74, y: e.y - 6, w: 74, h: e.h + 6 };
          if (e.t < 0.16 && hit(z, p) && !this.stompable(e)) this.hurt(D.cat, { from: cx(e) });
          if (e.t > 0.3) { e.st = 'walk'; e.cd = 1.2 / h; }
        }
        e.vy = Math.min(e.vy + CFG.GRAV * dt, 900); this.move(e, dt);
        if (e.y > CFG.VH + 60) { this.kill(e); return; }
        if (this.stompable(e)) { this.bounce(); if (e.type === 'cat') this.kill(e); else { this.text('BAU? SONO UN AMICO!', cx(e), e.y - 14, '#fff', 20); this.snd('bark'); } }
        break;
      }
      case 'hat':
        e.dir = Math.sign(dx) || 1; e.vx = 0;
        if (e.st === 'walk' && e.cd <= 0 && Math.abs(dx) < 620) { e.st = 'wind'; e.t = 0; }
        else if (e.st === 'wind' && e.t > 0.65) { e.st = 'walk'; e.cd = 2.5 / h; this.lob('hairball', cx(e) + e.dir * 24, e.y + 16, cx(p), cy(p), clamp(Math.abs(dx) / 420, 0.6, 1.2), 900, { dmg: D.hairball, r: 16 }); this.snd('spit'); }
        e.vy = Math.min(e.vy + CFG.GRAV * dt, 900); this.move(e, dt);
        if (this.stompable(e)) { this.bounce(); this.kill(e); }
        break;
      case 'mole': {
        const feet = p.y + p.h, same = Math.abs(feet - e.base) < 170 && cx(p) > e.x0 - 20 && cx(p) < e.x1 + e.w + 20;
        if (e.st === 'hide') { e.y = e.base + 14; if (e.cd <= 0 && Math.abs(dx) < 380 && same) { e.st = 'dig'; e.t = 0; this.snd('dig'); } }
        else if (e.st === 'dig') {
          e.x = clamp(e.x + clamp(dx, -160 * h * dt, 160 * h * dt), e.x0, e.x1); e.dir = Math.sign(dx) || 1;
          if (Math.abs(dx) < 16) { e.st = 'warn'; e.t = 0; } else if (e.t > 3.2) { e.st = 'hide'; e.cd = 1; }
        } else if (e.st === 'warn') { if (e.t > 0.6 / h) { e.st = 'up'; e.t = 0; this.puff(cx(e), e.base, 8, '#8a5a34'); this.snd('pop'); } }
        else if (e.st === 'up') {
          e.y = e.base - e.h * Math.min(1, e.t * 9);
          if (this.stompable(e, 26) && e.t > 0.1) { this.bounce(); this.kill(e); return; }
          if (e.t < 0.8 && hit(e, p)) this.hurt(D.mole, { from: cx(e) });
          if (e.t > 1) { e.st = 'hide'; e.cd = 1.7; this.puff(cx(e), e.base, 5, '#8a5a34'); }
        }
        break;
      }
      case 'moleT': {
        const blind = p.torch > 0 && Math.abs(dx) < 760;
        e.dir = Math.sign(dx) || 1;
        if (e.st === 'buried') { e.y = e.base + 6; if (e.t > CFG.T.buried) { e.st = 'under'; e.cd = 0.6; } break; }
        if (e.st === 'under') { e.y = e.base + 6; if (e.cd <= 0 && Math.abs(dx) < 680 && (blind || Math.abs(dx) > 112)) { e.st = 'up'; e.t = 0; e.cd = 0.7; } }
        else {
          e.y = e.base - e.h * Math.min(1, e.t * 6);
          if (!blind && Math.abs(dx) < 92 && Math.abs(dy) < 200) { e.st = 'under'; e.cd = 0.8; this.puff(cx(e), e.base, 4, '#7a5136'); break; }
          if (!blind && e.cd <= 0 && Math.abs(dx) < 640) { this.lob('dirt', cx(e), e.y + 6, cx(p), cy(p), clamp(Math.abs(dx) / 430, 0.55, 1.15), 1000, { dmg: D.dirt, r: 13 }); e.cd = rnd(1.4, 2) / h; e.thr = e.t; this.snd('throw'); }
          if (blind && this.stompable(e)) { this.bounce(); e.st = 'buried'; e.t = 0; this.text('SEPOLTA!', cx(e), e.base - 40); this.puff(cx(e), e.base, 8, '#7a5136'); this.snd('stomp'); }
        }
        break;
      }
      case 'fish':
        e.dir = Math.abs(dx) < 620 ? Math.sign(dx) || 1 : Math.cos(e.t * 0.7) > 0 ? 1 : -1;
        e.x = e.hx - e.w / 2 + Math.sin(e.t * 0.7) * 80; e.y = e.hy - e.h / 2 + Math.sin(e.t * 1.6) * 26;
        if (e.cd <= 0 && Math.abs(dx) < 600) { const l = Math.hypot(dx, dy) || 1; this.shot('mussel', cx(e) + e.dir * 26, cy(e), dx / l * 255 * h, dy / l * 255 * h, { dmg: D.mussel, slow: CFG.T.mussel, r: 13, life: 3.4 }); e.cd = 2.7 / h; this.snd('spit'); }
        if (this.stompable(e)) { this.bounce(); this.kill(e); }
        break;
      case 'squid':
        e.dir = Math.sign(dx) || 1; e.y = e.hy - e.h / 2 + Math.sin(e.t * 1.3) * 60;
        if (e.st === 'swim' && e.cd <= 0 && Math.abs(dx) < 470) { e.st = 'wind'; e.t0 = e.t; }
        else if (e.st === 'wind' && e.t - e.t0 > 0.7) { const l = Math.hypot(dx, dy) || 1; this.shot('ink', cx(e), cy(e), dx / l * 190 * h, dy / l * 190 * h, { ink: CFG.T.ink, r: 24, life: 2.8 }); e.st = 'swim'; e.cd = 3.2 / h; this.snd('ink'); }
        if (this.stompable(e)) { this.bounce(); this.kill(e); }
        break;
      case 'shark': this.stepShark(e, dt, dx, dy, h); break;
      case 'robot': this.stepRobot(e, dt, dx); break;
    }
  }
  stepShark(e, dt, dx, dy, h) {
    const p = this.p, dist = Math.hypot(dx, dy), front = Math.abs(dy) < 42;
    const edge = () => { e.y = clamp(e.y, TL * 1.2, 13 * TL - e.h); if (this.solidAt(e.dir > 0 ? e.x + e.w : e.x, cy(e))) return true; return false; };
    if (e.st === 'swim') {
      e.x += e.dir * 70 * dt; if (Math.abs(e.x - (e.hx - 65)) > 210) e.dir = Math.sign(e.hx - 65 - e.x) || 1; if (edge()) e.dir *= -1;
      if (dist < 430) {
        e.dir = Math.sign(dx) || 1;
        if (front) { if (dist < 260) { e.st = 'dodge'; e.t = 0; e.vy = e.y > 6 * TL ? -240 : 240; this.text('TI SCHIVA!', cx(e), e.y - 12, '#fff', 20); } }
        else if (e.cd <= 0 && Math.abs(dy) > 55) { e.st = 'aim'; e.t = 0; this.snd('warn'); }
      }
    } else if (e.st === 'dodge') { e.y += e.vy * dt; e.x -= e.dir * 90 * dt; edge(); if (e.t > 0.7) { e.st = 'swim'; e.cd = 1.4; e.vy = 0; } }
    else if (e.st === 'aim') {
      e.dir = Math.sign(dx) || 1; if (e.t < 0.55) { const l = dist || 1; e.ax = dx / l; e.ay = dy / l; }
      if (front && e.t < 0.55) { e.st = 'dodge'; e.t = 0; e.vy = e.y > 6 * TL ? -240 : 240; }
      else if (e.t > 0.8 / h) { e.st = 'bite'; e.t = 0; this.snd('bite'); }
    } else if (e.st === 'bite') {
      e.x += e.ax * 600 * dt; e.y += e.ay * 600 * dt; edge();
      const m = { x: cx(e) + e.dir * 38 - 30, y: cy(e) - 28, w: 60, h: 56 };
      if (hit(m, p)) this.hurt(CFG.DMG.shark, { from: cx(e) });
      if (e.t > 0.65) { e.st = 'swim'; e.cd = 2.6 / h; e.hx = clamp(cx(e), e.hx - 160, e.hx + 160); }
    }
    if (e.st !== 'bite' && this.stompable(e)) { this.bounce(); this.kill(e); }
  }
  stepRobot(e, dt, dx) {
    const p = this.p, lv = this.idx; e.shield = Math.max(0, e.shield - dt); e.flash = Math.max(0, (e.flash || 0) - dt);
    const act = p.x > (this.L.robotX - 4) * TL;
    e.vx = e.dir * (50 + lv * 14); e.x += e.vx * dt; if (e.x < e.x0) { e.x = e.x0; e.dir = 1; } if (e.x > e.x1) { e.x = e.x1; e.dir = -1; }
    if (act && !e.seen) { e.seen = true; e.cd = 1.5; this.text('GATTO ROBOT!', cx(e), e.y - 60, '#ff5a4d', 34); this.snd('warn'); this.airT = Math.min(this.airT, 18); }
    if (act && e.cd <= 0) {
      const v = 1 + lv * 0.09, tx = clamp(cx(p) + p.vx * 0.35, (this.L.robotX - 5) * TL, this.L.gate1 * TL);
      this.lob('fire', cx(e), e.y + 8, tx, cy(p), 1.5 / v, this.water ? 520 : 900, { dmg: CFG.DMG.robotFire, r: 16 }); e.cd = (2.3 - lv * 0.2); e.flash = 0.2; this.snd('shoot');
    }
    if (this.stompable(e, 34)) {
      this.bounce(true);
      if (e.shield > 0) { this.text('CLANG!', cx(e), e.y - 20, '#cfd8e6'); this.snd('clang'); }
      else {
        e.hp -= this.power(); e.shield = CFG.T.robotShield; this.boom(cx(e), e.y, 70); this.text(this.vulcane ? 'DOPPIO SBAM!' : 'SBAM!', cx(e), e.y - 24); this.snd('bosshit'); this.shake = 0.3;
        if (e.hp <= 0) { this.kill(e, 'KABOOM!'); for (let i = 0; i < 4; i++) this.boom(cx(e) + rnd(-50, 50), cy(e) + rnd(-50, 50), 60); this.gateOpen = true; this.setGate(this.L.gate1, 0); this.setSpawn(this.L.bossCp + 1.5); this.shots = []; }
      }
    } else if (hit(e, p)) { const s = Math.sign(dx) || 1; p.x = clamp(s > 0 ? e.x + e.w + 1 : e.x - p.w - 1, TL, this.L.gate1 * TL - p.w - 1); p.vx = s * 200; }
  }
  stepGift(e, dt) {
    const p = this.p; if (e.t < 0) return;
    e.revealed = true; const dx = cx(p) - cx(e);
    if (!e.gave) {
      e.dir = Math.sign(dx) || 1; e.x += clamp(dx, -470 * dt, 470 * dt); e.vx = e.dir * 300;
      const gy = Math.min(p.y + p.h, this.groundBelow(cx(e), p.y)) - e.h; e.y += (gy - e.y) * Math.min(1, dt * 8);
      if (Math.abs(dx) < 80 && Math.abs(cy(p) - cy(e)) < 90) { e.gave = true; e.t = 0; e.vx = 0; const g = randomPower(this.zone, true); this.text('BAU! GRAZIE!', cx(e), e.y - 16, '#fff', 24); this.snd('bark'); this.give(g); }
    } else if (e.t > 1.6) { e.dead = true; this.puff(cx(e), cy(e), 7); }
  }
  // --- proiettili ----------------------------------------------------------
  stepShots(dt) {
    const p = this.p;
    for (const s of this.shots) {
      s.t += dt; s.life -= dt; s.vy += s.g * dt;
      if (s.roll) { const b = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2, vx: s.vx, vy: s.vy + CFG.GRAV * dt }; this.move(b, dt, false); s.x = b.x + s.r; s.y = b.y + s.r; s.vy = b.vy; if (b.wall) s.life = 0; }
      else { s.x += s.vx * dt; s.y += s.vy * dt; if (s.type !== 'sub' && s.t > 0.08 && this.solidAt(s.x, s.y)) s.life = 0; }
      if (s.type === 'rock' && s.life <= 0) { this.shake = 0.35; this.boom(s.x, s.y, 80); this.snd('rock'); }
      const v = this.vulcane; if (v && s.type !== 'sub' && s.type !== 'rock' && Math.min(Math.hypot(s.x - v.x, s.y - v.y + 50), Math.hypot(s.x - cx(p), s.y - cy(p))) < 115) { s.life = 0; this.puff(s.x, s.y, 4, '#ffb23e'); }
      const nx = clamp(s.x, p.x + 6, p.x + p.w - 6), ny = clamp(s.y, p.y + 4, p.y + p.h - 2), rx = s.hw || s.r;
      if (s.life > 0 && Math.abs(nx - s.x) < rx && Math.hypot((nx - s.x) * s.r / rx, ny - s.y) < s.r) {
        if (s.ink) { if (p.inv <= 0) { p.ink = s.ink; this.text('SPLAT!', cx(p), p.y - 20, '#b08cff'); this.snd('ink'); s.life = 0; } }
        else if (this.hurt(s.dmg, { from: s.x, slow: s.slow })) s.life = 0;
      }
      if (s.life <= 0) this.puff(s.x, s.y, 4, s.type === 'ink' ? '#3a2a55' : s.type === 'fire' ? '#ff9a3e' : '#cdbfae');
    }
    this.shots = this.shots.filter(s => s.life > 0 && s.y < CFG.VH + 80);
    for (const s of this.pshots) {
      s.t += dt; s.life -= dt;
      if (s.type === 'fire') {
        if (s.straight > 0) s.straight -= dt; else if (!this.water) { s.vy += 1500 * dt; }
        s.x += s.vx * dt; if (this.solidAt(s.x, s.y) || (s.vy < 0 && this.solidAt(s.x, s.y - s.r))) s.life = 0;
        else { s.y += s.vy * dt; if (this.solidAt(s.x, s.y + s.r)) { s.y = Math.floor((s.y + s.r) / TL) * TL - s.r - 0.1; s.vy = -390; s.straight = 0; } }
      } else {
        if (!s.back) { s.x += s.vx * dt; s.y += s.vy * dt; s.d += Math.hypot(s.vx, s.vy) * dt; if (s.d >= CFG.FRISBEE || this.solidAt(s.x, s.y)) { s.back = true; s.hitl = []; } }
        else { const dx = cx(p) - s.x, dy = cy(p) - s.y, l = Math.hypot(dx, dy) || 1; s.x += dx / l * 680 * dt; s.y += dy / l * 680 * dt; if (l < 34) s.life = 0; }
      }
      const b = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
      for (const e of this.enemies) {
        if (e.dead || s.life <= 0 || !hit(b, e) || e.type === 'dog') continue;
        if ((e.type === 'mole' && e.st !== 'up') || (e.type === 'moleT' && e.st !== 'up') || (s.hitl && s.hitl.includes(e))) continue;
        if (e.type === 'robot') { this.text('CLANG!', s.x, s.y - 20, '#cfd8e6', 20); this.snd('clang'); } else this.kill(e);
        if (s.hitl) s.hitl.push(e); else s.life = 0;
      }
      const o = this.boss; if (o && !o.dead && s.life > 0 && hit(b, o) && !(s.hitl && s.hitl.includes(o))) {
        if (s.hitl) s.hitl.push(o); else s.life = 0;
        if (o.st !== 'tired' && o.st !== 'intro') { o.wear = (o.wear || 0) + this.power(); if (o.wear >= 3) { o.wear -= 3; o.count++; this.text('SI STANCA!', cx(o), o.y - 16, '#fff', 22); } }
        this.boom(s.x, s.y, 30); this.snd('stomp');
      }
      if (s.life <= 0 && s.type === 'fire') this.puff(s.x, s.y, 3, '#ff9a3e');
    }
    this.pshots = this.pshots.filter(s => s.life > 0);
  }
  stepItems(dt) {
    for (const it of this.items) {
      it.t += dt; if (it.pop > 0) { it.pop -= dt; continue; }
      if (it.roll !== undefined && !this.water) { // scivola giù dal blocco e si posa a terra
        const on = [2, 38].some(k => [3, 4].includes(this.tile(Math.floor((it.x + k) / TL), Math.floor((it.y + it.h + 6) / TL)))); it.vx = it.done ? 0 : it.roll * 110; it.vy = Math.min(it.vy + 1500 * dt, 700); this.move(it, dt); if (it.ground && !on) it.done = true;
      }
      if (it.fall) { const g = this.groundBelow(it.x + 20, it.y); it.y = Math.min(it.y + 105 * dt, g - it.h); it.landed = it.y >= g - it.h - 1; }
      if (hit(it, this.p)) { it.dead = true; if (it.crate) this.did.crate = true; this.give(it.type); }
    }
    this.items = this.items.filter(i => !i.dead && i.y < CFG.VH + 50);
  }
  // Rifornimento aereo di crocchette col paracadute
  stepAir(dt) {
    if (!this.plane) { this.airT -= dt; if (this.airT <= 0) { this.plane = { x: this.cam - 160, drop: false, y: this.zone === 'prateria' ? 74 : 96 }; this.airT = rnd(32, 46); this.snd('plane'); } return; }
    const a = this.plane; a.x += 380 * dt; const s = this.L.lessons && this.L.lessons[this.lesson], tx = s ? (s.x0 + s.x1) / 2 * TL : clamp(cx(this.p) + 130, this.cam + 80, this.cam + CFG.VW - 80);
    if (!a.drop && a.x > tx) { a.drop = true; let x = a.x; for (let i = 0; i < 12 && this.groundBelow(x, 60) >= CFG.VH; i++) x -= 24; this.addItem('crocchette', x, a.y + 40, { y0: a.y + 20, fall: true, crate: true, h: 46, w: 46 }); }
    if (a.x > this.cam + CFG.VW + 200) this.plane = null;
  }
  stepVulcane(dt) {
    const v = this.vulcane, p = this.p; if (!v) return;
    v.t -= dt; v.born += dt; v.cd -= dt; v.face = p.face;
    v.x += (cx(p) - p.face * 115 - v.x) * Math.min(1, dt * 4.5); v.y += (p.y + p.h - v.y) * Math.min(1, dt * 7);
    if (v.cd <= 0) {
      const l = this.enemies.filter(e => !e.dead && !e.aim && !['dog', 'robot'].includes(e.type) && e.st !== 'buried' && e.st !== 'hide' && e.st !== 'under' && cx(e) > this.cam - 20 && cx(e) < this.cam + CFG.VW + 20);
      l.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
      const e = l[0]; v.cd = e ? 0.4 : 0.55; if (e) e.aim = true;
      this.fx.push({ k: 'pup', x: v.x, y: v.y - 110, sx: v.x, sy: v.y - 110, e, tx: v.x + rnd(-320, 320), ty: v.y - 20, t: 0, life: 0.75 }); this.snd('pup');
    }
    if (v.t <= 0) { this.puff(v.x, v.y - 40, 14, '#b9a79a'); this.vulcane = null; for (const e of this.enemies) e.aim = false; }
  }
  stepPup(f, dt) {
    const tx = f.e && !f.e.dead ? cx(f.e) : f.tx, ty = f.e && !f.e.dead ? f.e.y : f.ty, k = Math.min(1, f.t / 0.7);
    f.x = f.sx + (tx - f.sx) * k; f.y = f.sy + (ty - f.sy) * k - Math.sin(k * Math.PI) * 170;
    if (k >= 1 && !f.done) { f.done = true; if (f.e && !f.e.dead) this.kill(f.e, 'CUCCIOLO!'); }
  }
  // --- arena e boss --------------------------------------------------------
  stepLessons() {
    const S = this.L.lessons, s = S[this.lesson]; if (!s) return; if (!s.on) { s.on = true; if (s.go) s.go(this); } if (!s.ok(this, s)) return;
    this.lesson++; this.snd('check'); const n = S[this.lesson]; if (!n) { this.state = 'complete'; this.snd('win'); return; }
    this.text('BRAVO!', cx(this.p), this.p.y - 34, '#8dff7a', 34); this.setGate(s.x1, 0); this.puff((s.x1 + 0.5) * TL, 9 * TL, 8); this.spawnPt = { x: (n.x0 + 1) * TL, y: this.L.base * TL - 50 };
  }
  stepArena(dt) {
    const L = this.L, p = this.p; if (L.lessons) return this.stepLessons();
    if (!this.inArena && !this.bossDead && this.gateOpen && p.x > (L.arena + 2.2) * TL) {
      this.inArena = true; this.setGate(L.gate2, 5); const d = BOSS[L.boss], fy = L.base * TL;
      this.boss = { type: L.boss, x: (L.arena + 20) * TL, y: this.water ? 6 * TL : fy - d.h, w: d.w, h: d.h, hp: CFG.BOSS_HP[this.idx], max: CFG.BOSS_HP[this.idx], st: 'intro', t: 0, count: 0, dir: -1, vy: 0, last: '', phase: 0, fy };
      this.snd('boss'); this.shake = 0.5;
    }
    if (this.boss) this.stepBoss(this.boss, dt);
    for (const w of this.warns) {
      w.t += dt;
      if (w.k === 'bolt' && w.t > w.at && !w.fired) { w.fired = true; this.snd('bolt'); this.shake = 0.15; }
      if (w.k === 'bolt' && w.fired && w.t < w.at + 0.18 && Math.abs(cx(p) - w.x) < 34 + p.w / 2 - 8) this.hurt(CFG.DMG.bolt, {});
    }
    this.warns = this.warns.filter(w => w.t < w.life);
    if (this.bossDead) { this.bossT += dt; if (this.bossT > 3) { this.state = 'complete'; this.snd('win'); } }
  }
  bossGo(b, st) { b.st = st; b.t = 0; b.n = 0; }
  bossNext(b) {
    if (b.count >= CFG.ATTACKS) { b.count = 0; b.wear = 0; this.bossGo(b, 'tired'); this.text('È STANCO! SALTAGLI IN TESTA!', cx(b), b.y - 40, '#8dff7a', 28); this.snd('tired'); return; }
    const al = this.enemies.filter(e => e.summoned && !e.dead), hard = this.hard; let l;
    if (b.type === 'gatto') l = ['bowl', 'bolt', ...(al.length < 2 ? ['summon'] : []), ...(hard ? ['car', 'car'] : [])];
    else if (b.type === 'talpa') l = ['shot', 'shot', 'dirt', ...(al.length < 2 ? ['summon'] : []), ...(hard ? ['drill', 'drill'] : [])];
    else l = ['swallow', 'swallow', ...(al.length < 3 ? ['summon'] : []), ...(hard ? ['subs', 'subs'] : [])];
    const o = l.filter(a => a !== b.last); const a = pick(o.length ? o : l); b.last = a; b.count++; this.bossGo(b, a);
  }
  stepBoss(b, dt) {
    const p = this.p, dx = cx(p) - cx(b), A = this.L.arena * TL, x0 = A + 20, x1 = A + 27 * TL - b.w - 20, D = CFG.DMG, h = this.hard ? 1.2 : 1;
    b.t += dt; b.phase += dt * 5; b.hurtT = Math.max(0, (b.hurtT || 0) - dt);
    const face = () => { b.dir = Math.sign(dx) || 1; }, idle = () => { this.bossGo(b, 'idle'); b.wait = rnd(0.7, 1.1) / h; };
    const toGround = () => { if (!this.water) { b.vy += CFG.GRAV * dt; b.y = Math.min(b.y + b.vy * dt, b.fy - b.h); if (b.y >= b.fy - b.h) b.vy = 0; } };
    const alive = this.enemies.filter(e => e.summoned && !e.dead);
    switch (b.st) {
      case 'intro': face(); toGround(); if (b.t > 1.8) idle(); break;
      case 'idle':
        face(); toGround();
        if (this.water) { const ty = clamp(cy(p) - b.h / 2 + Math.sin(b.t * 2) * 60, 2 * TL, 9 * TL), tx = dx > 0 ? x0 : x1; b.x += clamp(tx - b.x, -260 * dt, 260 * dt); b.y += clamp(ty - b.y, -120 * dt, 120 * dt); }
        else if (Math.abs(dx) < 300) b.x = clamp(b.x - b.dir * 90 * dt, x0, x1); else b.x = clamp(b.x + b.dir * 50 * dt, x0, x1);
        if (b.t > b.wait) this.bossNext(b); break;
      case 'tired': toGround(); if (!this.water && b.t < 0.8) { const g = clamp(b.x, A + 9 * TL, A + 18 * TL - b.w); if (!b.n) { b.n = 1; b.vy = g === b.x ? 0 : -520; } b.x += clamp(g - b.x, -700 * dt, 700 * dt); } if (this.water) b.y += (7 * TL - b.y) * dt; if (b.t > CFG.T.tired) idle(); break;
      case 'hit': toGround(); if (b.t > 0.9) idle(); break;
      case 'bowl': face(); toGround(); { const n = this.hard ? 2 : 1; if (b.n < n && b.t > 0.65 + b.n * 0.75) { b.n++; this.shot('bowl', cx(b) + b.dir * 60, b.fy - 28, b.dir * 360 * h, 0, { r: 26, dmg: D.bowl, roll: true, life: 5 }); this.snd('bowl'); } if (b.t > 0.65 + n * 0.75 + 0.3) idle(); } break;
      case 'bolt': face(); toGround(); if (!b.n) { b.n = 1; const n = this.hard ? 5 : 3; for (let i = 0; i < n; i++) this.warns.push({ k: 'bolt', x: i ? rnd(A + 90, A + 26 * TL) : cx(p), t: -i * 0.22, at: 1.1, life: 1.45 }); this.snd('warn'); } if (b.t > 2.3) idle(); break;
      case 'summon':
        face(); toGround();
        if (!b.n && b.t > 0.8) {
          b.n = 1; this.snd('summon');
          if (b.type === 'gatto') for (let i = alive.length; i < 2; i++) { const x = i ? A + 25 * TL : A + 90; this.spawn('cat', x, b.fy - 80, false, { summoned: true, cd: 1 }); this.puff(x, b.fy - 80, 8, '#c79bff'); }
          else if (b.type === 'talpa') for (let i = alive.length; i < 2; i++) { const x = A + (i ? 22 : 5) * TL + rnd(-60, 60); this.spawn('moleT', x, b.fy, false, { summoned: true }); }
          else { const kinds = ['shark', 'fish', 'squid'].filter(k => !alive.some(e => e.type === k)); for (const k of kinds.slice(0, this.hard ? 2 : 1)) { const x = A + (dx > 0 ? 18 : 8) * TL; this.spawn(k, x, rnd(3, 10) * TL, true, { summoned: true, cd: 1.5 }); this.puff(x, 6 * TL, 6, '#bff'); } }
          // una torcia per la seconda ondata di talpe
          if (b.type === 'talpa' && !this.p.torches && !this.items.some(i => i.type === 'torch')) this.addItem('torch', A + 13 * TL, b.fy - 24);
        }
        if (b.t > 1.4) idle(); break;
      case 'car': case 'drill': {
        const w = b.st === 'car' ? 1.0 : 1.15; if (b.t < w) { face(); toGround(); if (!b.n) { b.n = 1; this.snd(b.st === 'car' ? 'honk' : 'drill'); } break; }
        b.x += b.dir * (b.st === 'car' ? 560 : 610) * dt;
        const z = { x: b.x + 14, y: b.fy - 84, w: b.w - 28, h: 84 };
        if (hit(z, p)) this.hurt(b.st === 'car' ? D.car : D.drill, { from: cx(b) });
        if (b.x < x0 || b.x > x1) { b.x = clamp(b.x, x0, x1); this.shake = 0.3; this.snd('rock'); this.puff(cx(b), b.fy, 8, '#cdbfae'); idle(); }
        break;
      }
      case 'shot':
        face(); if (b.t < 0.9) { toGround(); break; }
        if (!b.n) { b.n = 1; b.vy = -760; b.tx = cx(p); this.warns.push({ k: 'mark', x: b.tx, t: 0, life: 1.45 }); }
        toGround(); if (b.n === 1 && b.t > 1.22) { b.n = 2; this.lob('rock', cx(b), b.y - 30, b.tx, b.fy, 1.1, 1100, { r: 38, dmg: D.rock }); this.snd('throw'); }
        if (b.t > 2.1) idle(); break;
      case 'dirt': face(); toGround(); if (b.n < 3 && b.t > 0.5 + b.n * 0.32) { b.n++; this.lob('dirt', cx(b), b.y + 20, cx(p) + (b.n - 2) * 110, cy(p), 0.95, 1000, { dmg: D.dirt, r: 15 }); this.snd('throw'); } if (b.t > 1.8) idle(); break;
      case 'swallow': {
        const w = 1.5 / h;
        if (!b.n) { b.n = 1; b.z = { x: clamp(cx(p) - 230, A, A + 27 * TL - 460), y: clamp(cy(p) - 125, TL, 13 * TL - 250), w: 460, h: 250 }; this.warns.push({ k: 'zone', ...b.z, t: 0, life: w + 0.35, at: w }); this.snd('danger'); face(); }
        const sx = b.dir > 0 ? b.z.x - b.w - 60 : b.z.x + b.z.w + 60;
        if (b.t < w) { b.x += (clamp(sx, x0 - 200, x1 + 200) - b.x) * Math.min(1, dt * 4); b.y += (b.z.y + b.z.h / 2 - b.h / 2 - b.y) * Math.min(1, dt * 4); }
        else { if (b.n === 1) { b.n = 2; this.snd('bite'); this.shake = 0.4; if (hit(b.z, { x: p.x + 14, y: p.y + 14, w: p.w - 28, h: p.h - 28 })) { this.text('GNAM!', cx(p), p.y - 20, '#ff5a4d', 60); this.p.eaten = true; this.die(); return; } } b.x += b.dir * 1500 * dt * (b.t < w + 0.33 ? 1 : 0); }
        if (b.t > w + 0.7) { b.x = clamp(b.x, x0, x1); idle(); } break;
      }
      case 'subs': face(); if (b.n < 3 && b.t > 0.9 + b.n * 0.55) { const s = -Math.sign(b.dir), L = b.n ? b.ys : (b.ys = []); let y = b.n === 1 ? cy(p) : rnd(2.7, 12) * TL; for (let i = 0; b.n === 2 && i < 40 && L.some(q => Math.abs(q - y) < 3.2 * TL); i++) y = rnd(2.7, 12.4) * TL; if (b.n === 2 && L.some(q => Math.abs(q - y) < 3.2 * TL)) y = L[0]; L.push(y); b.n++; /* il terzo non chiude mai il varco fra i primi due */ this.shot('sub', s > 0 ? A + 27 * TL + 40 : A - 40, y, -s * 330, 0, { dmg: D.sub, r: 24, hw: 48, life: 5 }); this.snd('sub'); } if (b.t > 2.9) idle(); break;
    }
    // contatto e colpi in testa
    const box = this.water ? b : { x: b.x + 8, y: b.y + (b.st === 'tired' ? 26 : 0), w: b.w - 16, h: b.h - (b.st === 'tired' ? 26 : 0) };
    if (b.st === 'tired' && (this.stompable(box, 44) || (this.water && p.vy > 20 && hit(p, box) && cy(p) < cy(b) - 10))) {
      b.hp = Math.max(0, b.hp - this.power()); this.bounce(true); if (this.water) p.vy = -420; b.hurtT = 0.6; this.boom(cx(b), b.y, 90); this.text(this.vulcane ? 'DOPPIO SBAM!' : 'SBAM!', cx(b), b.y - 30, '#ffe14d', 44); this.snd('bosshit'); this.shake = 0.4; this.bossGo(b, 'hit'); p.inv = Math.max(p.inv, 1);
      if (b.hp <= 0) {
        b.dead = true; for (let i = 0; i < 9; i++) { this.boom(b.x + rnd(b.w), b.y + rnd(b.h), 80); this.puff(b.x + rnd(b.w), b.y + rnd(b.h), 6); }
        this.boss = null; this.bossDead = true; this.bossT = 0; this.shots = []; this.warns = []; for (const e of this.enemies) if (e.summoned) this.kill(e); this.text('VITTORIA!', this.cam + CFG.VW / 2, 300, '#ffe14d', 70); this.snd('bossdie'); this.shake = 0.8;
      }
    } else if (!this.water && !['car', 'drill', 'tired', 'hit'].includes(b.st) && hit(p, box)) {
      if (this.stompable(box, 34)) { this.bounce(true); this.text('NON È STANCO!', cx(b), b.y - 20, '#fff', 20); } else { const s = Math.sign(dx) || 1; p.vx = s * 380; p.x = clamp(p.x + s * 5, x0, A + 27 * TL - p.w); }
    }
  }
}
