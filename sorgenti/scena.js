// Disegno del mondo: personaggi, effetti, pannello in alto. Sfondi e terreno stanno in sfondi.js.
const bandiera = (c, x, y, t, on, col) => { form(c, [[x - 3.4, y + 2, 1], [x - 2.6, y - 100, 1], [x + 2.6, y - 100, 1], [x + 3.4, y + 2, 1]], { fill: '#a8713f', sh: '#2a1220', hi: '#ffd9a0', w: 2.4, d: 2.6, k: 2, hatch: 0 }); ell(c, x, y - 103, 5, 5, '#e8b33a', 2.2); const k = i => sin(t * 4 - i) * 4; form(c, [[x + 3, y - 97, 1], [x + 26, y - 95 + k(1)], [x + 62, y - 92 + k(2.4), 1], [x + 50, y - 78 + k(2)], [x + 62, y - 62 + k(2.4), 1], [x + 26, y - 60 + k(1)], [x + 3, y - 58, 1]], { fill: on ? col || '#4f9a52' : '#8a8494', sh: '#141028', hi: on ? '#d6ffb0' : '#d8d4de', w: 2.6, d: 7 }); pawMark(c, x + 26, y - 79 + k(1.2), 0.95, on ? '#fff6e0' : '#c4bfca'); };
function caption(c, s, x, y, maxW) { // didascalia da fumetto
  const m = rich(c, s, 0, 0, { size: 19, max: maxW, dry: 1 }), w = m.w + 40, h = m.h + 24; const L = x - w / 2; slab(c, L, y, w, h, { fill: UI.cream, cut: 12, sh: 5, name: 'didascalia', tex: q => { q.fillStyle = UI.red; q.fillRect(L, y, 8, h); } }); rich(c, s, x + 3, y + 12, { size: 19, max: maxW, align: 'center' }); return h;
}
function drawEnemy(c, e, w) {
  const f = e.dir || 1, x = cx(e), p = w.p, P = w.pal, md = [P.dirt, P.dk]; c.save();
  if (e.type === 'mole') {
    const red = () => { c.save(); c.globalAlpha = 0.92; const g = c.createRadialGradient(0, -24, 6, 0, -24, 52); g.addColorStop(0, 'rgba(255,60,40,.75)'); g.addColorStop(1, 'rgba(255,30,30,0)'); c.fillStyle = g; c.fillRect(-54, -78, 108, 108); c.scale(f, 1); drawMole(c, { t: e.t * 3, col: '#ff4a3c' }); c.restore(); };
    if (e.st === 'dig' || e.st === 'hide') { if (p.glasses > 0) { c.translate(x, e.base + 62); red(); } c.restore(); return; }
    if (e.st === 'warn') { const s = sin(e.t * 60) * 3; if (p.glasses > 0) { c.save(); c.translate(x, e.base + 62); red(); c.restore(); } c.translate(x + s, e.base); mound(c, 34, ...md); label(c, '!', 0, -40, 40, '#ffd23e', { weight: 900, it: 1 }); for (let i = 0; i < 6; i++) { const q = (e.t * 90 + i * 11) % 32; form(c, disc(4, -28 + i * 11, -12 - q, 5).map(a => [...a, 1]), { fill: P.dirt, sh: P.dk, w: 1.6, d: 2, k: 2, hatch: 0 }); } c.restore(); return; }
    c.beginPath(); c.rect(x - 70, e.base - 140, 140, 141); c.clip(); c.translate(x, e.y + e.h); c.scale(f, 1); drawMole(c, { t: e.t }); c.restore(); c.save(); c.translate(x, e.base); mound(c, 34, ...md); c.restore(); return;
  }
  if (e.type === 'moleT') {
    if (e.st === 'buried') { c.translate(x, e.base); mound(c, 38, ...md); for (let i = 0; i < 3; i++) star(c, cos(e.t * 3 + i * 2.1) * 28, -30 + sin(e.t * 3 + i * 2.1) * 7, 8, 5, 0.45, '#ffd23e', 2); txt(c, Math.ceil(CFG.T.buried - e.t) + ' s', 0, 24, 14, { w: 700, col: UI.cream, align: 'center', out: 3.4 }); c.restore(); return; }
    if (e.st === 'up') { c.save(); c.beginPath(); c.rect(x - 80, e.base - 140, 160, 141); c.clip(); c.translate(x, e.y + e.h); c.scale(f, 1); const bl = p.torch > 0; drawMole(c, { t: e.t, helmet: !bl, blind: bl, throwing: e.t - (e.thr || -9) < 0.25 }); c.restore(); } c.translate(x, e.base); mound(c, 38, ...md); c.restore(); return;
  }
  c.translate(x, e.y + e.h + 1); if (e.type !== 'robot') c.scale(f, 1); const walk = Math.abs(e.vx) > 5, wt = e.phase * 4;
  if (e.type === 'cat') drawCat(c, { kind: 'cat', t: walk ? wt : e.t * 2, walk, claw: e.st === 'claw', wind: e.st === 'wind' });
  else if (e.type === 'hat') drawCat(c, { kind: 'hat', t: e.t * 2, puff: e.st === 'wind', tilt: e.st === 'wind' ? -0.15 : 0 });
  else if (e.type === 'dog') drawFakeCat(c, { t: walk ? wt : e.t * 4, walk, revealed: e.revealed });
  else if (e.type === 'fish') { c.translate(0, -e.h / 2); drawFish(c, e.t); }
  else if (e.type === 'squid') { c.translate(0, -e.h / 2 + 4); drawSquid(c, e.t, e.st === 'wind'); }
  else if (e.type === 'shark') { c.translate(0, -e.h / 2); if (e.st === 'aim') { c.save(); c.scale(f, 1); const a = Math.atan2(e.ay || 0, e.ax || 0); c.rotate(a); for (let i = 0; i < 7; i++) { const X = 70 + i * 46 + (e.t * 120) % 46; c.globalAlpha = 0.9 - i * 0.1; poly(c, [[X, -11], [X + 20, 0], [X, 11], [X + 7, 0]], '#ff4a3c', 2.4); } c.restore(); } if (e.st === 'bite') c.rotate(Math.atan2(e.ay, Math.abs(e.ax)) * 0.8); drawShark(c, e.t, e.st === 'bite' || e.st === 'aim', e.st === 'aim' || e.st === 'bite'); }
  else if (e.type === 'robot') drawRobot(c, { t: e.t, zone: w.zone, hard: w.hard, hp: e.hp, shield: e.shield, flash: e.flash });
  c.restore();
}
function drawBoss(c, b, w) {
  if (w.idx === 1) { // buche della talpa gigante: la terra copre quello che sta sotto
    const gy = b.fy; for (const q of BUCHE) { const x = (w.L.arena + q) * TL, tr = b.st === 'trema' && Math.abs(x - b.buca) < 2, j = tr ? sin(b.t * 50) * 3 : 0; form(c, [[x - 84 + j, gy + 3, 1], [x - 66 + j, gy - 9], [x - 30 + j, gy - (tr ? 34 : 15)], [x + 28 + j, gy - (tr ? 36 : 14)], [x + 64 + j, gy - 8], [x + 84 + j, gy + 3, 1]], { fill: '#7a4a2c', sh: '#2a1420', hi: '#c98f5c', w: 3, d: 6 }); ell(c, x + j, gy - 8, 58, 7, '#1d1220', 2.6); }
    if (b.st === 'under' || b.st === 'trema') { if (b.st === 'trema') freccia(c, b.buca, gy - 74 + sin(b.t * 12) * 6, '#ffb23e'); return; }
    c.save(); c.beginPath(); c.rect(0, 0, w.W * TL, gy - 5); c.clip();
  }
  c.save(); const tired = b.st === 'tired', wob = b.hurtT > 0 ? sin(b.t * 60) * 5 : 0, ph = b.phase * 0.2, dz = tired || b.st === 'hit'; c.translate(cx(b) + wob, b.y + b.h + 1); c.save(); c.scale(b.dir, 1);
  if (b.type === 'gatto') { if (w.idx === 3) drawCar(c, b.t, b.corre); else { if (tired) c.rotate(0.04 + sin(b.t * 4) * 0.04); drawSorcerer(c, { t: ph * 2, cast: b.st === 'summon' ? '#c79bff' : b.st === 'bolt' ? '#ffe14d' : b.st === 'ball' ? '#ff9a6a' : null, dizzy: dz }); } }
  else if (b.type === 'talpa') { if (w.idx === 4) drawDrill(c, b.t, b.corre, b.dir < 0); else { if (tired) c.rotate(sin(b.t * 4) * 0.05); drawMoleBoss(c, { t: ph * 2, flip: b.dir < 0, dizzy: dz, throwing: b.st === 'su' && b.t < 1.1 }); if (b.st === 'su' && b.t < 0.7) { c.translate(74, -132); drawShot(c, { type: 'rock', x: 0, y: 0, t: b.t, r: 34 }); } } }
  else { c.translate(0, -b.h / 2); if (tired) c.rotate(sin(b.t * 3) * 0.07); drawOrca(c, ph * 2, b.st === 'swallow' || b.st === 'corsa', dz); }
  c.restore(); if (tired) { const top = b.type === 'orca' ? b.h + 34 : b.type === 'gatto' ? 158 : 138; for (let i = 0; i < 5; i++) star(c, cos(b.t * 4 + i * 1.257) * 62, -top + sin(b.t * 4 + i * 1.257) * 13, 11, 5, 0.45, '#ffd23e', 2.6); freccia(c, 0, -top - 60 + sin(b.t * 8) * 8); } else if (b.open && b.st !== 'hit') freccia(c, 0, -(b.type === 'gatto' ? 190 : 186) + sin(b.phase * 1.6) * 7);
  c.restore(); if (w.idx === 1) c.restore();
}
const freccia = (c, x, y, col = '#7fd15a') => form(c, [[x - 13, y - 20, 1], [x + 13, y - 20, 1], [x + 13, y, 1], [x + 30, y, 1], [x, y + 32, 1], [x - 30, y, 1], [x - 13, y, 1]], { fill: col, sh: '#12402a', hi: '#efffc0', w: 3.4, d: 6, k: 2 }); // si può colpire
function drawItem(c, it) { c.save(); const y = it.fall || it.done ? 0 : sin(it.t * 3) * 4; c.translate(it.x + it.w / 2 + (it.fall && !it.landed ? sin(it.t * 2) * 5 : 0), it.y + it.h / 2 + y); if (it.pop > 0) { const k = 1 - it.pop / 0.35; c.scale(k, k); } if (!CFG.FOOD[it.type]) { const g = c.createRadialGradient(0, 0, 8, 0, 0, 42); g.addColorStop(0, 'rgba(255,246,214,.85)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(-42, -42, 84, 84); } (icon[it.type] || icon.star)(c, it.t, it); c.restore(); }
const scottPose = (w, t) => { const p = w.p; return { t, phase: p.phase, mode: w.state === 'dead' ? 'dead' : w.water ? 'swim' : p.gliding ? 'glide' : !p.ground ? (p.vy < 60 ? 'jump' : 'fall') : Math.abs(p.vx) > 25 ? 'run' : 'idle', armor: p.armor, red: p.red > 0, purple: p.purple > 0, glasses: p.glasses > 0, weapon: p.weapon, helmet: w.water, hurt: p.hurtT > 0 || w.state === 'dead', blink: t % 3.6 < 0.12, happy: w.bossDead }; };
const righe = (c, x, y, w, h, t) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let X = x - h - 40 + (t * 60) % 40; X < x + w; X += 40) poly(c, [[X, y + h], [X + 18, y + h], [X + 18 + h, y], [X + h, y]], '#e0281e'); c.restore(); }; // strisce di pericolo
function drawFx(c, f) {
  const k = f.t / f.life; c.save();
  if (f.k === 'puff') { const r = f.r * (1 - k * 0.45); c.globalAlpha = 1 - k * 0.8; ell(c, f.x, f.y, r + 1.8, r + 1.8, INK); ell(c, f.x, f.y, r, r, f.col); c.beginPath(); c.arc(f.x, f.y, r * 0.72, 0.2, 1.7); c.lineWidth = r * 0.22; c.strokeStyle = 'rgba(20,16,28,.35)'; c.stroke(); }
  else if (f.k === 'boom') { const B = (r, col, lw) => { c.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + f.x, q = r * (i % 2 ? 0.56 : 0.86 + R1(i + f.x) * 0.34); c.lineTo(f.x + cos(a) * q, f.y + sin(a) * q); } c.closePath(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'miter'; c.stroke(); } c.fillStyle = col; c.fill(); }; c.globalAlpha = Math.min(1, (1 - k) * 2); B(f.s * (0.7 + k * 0.7), '#e2592a', 6); B(f.s * (0.52 + k * 0.62), '#ffc83e'); B(f.s * (0.3 + k * 0.5), '#fff8e0'); }
  else if (f.k === 'pup') { c.translate(f.x, f.y); drawPup(c, f.t, Math.floor(f.sx * 7) % 3 || 0); }
  c.restore();
}
function drawWorld(c, w, t, hud = 1) {
  const p = w.p, W = CFG.VW, H = CFG.VH; c.save(); if (w.shake > 0) c.translate(rnd(-6, 6) * Math.min(1, w.shake * 3), rnd(-5, 5) * Math.min(1, w.shake * 3));
  const P = w.pal = drawSky(c, w.zone, w.hard, w.cam, t); if (w.zone !== 'prateria' || w.hard) { c.fillStyle = w.zone === 'sotto' ? 'rgba(20,10,30,.16)' : 'rgba(20,10,30,.05)'; c.fillRect(-10, -10, W + 20, H + 20); }
  c.save(); c.translate(-Math.round(w.cam * RES) / RES, 0); drawTiles(c, w, P, t);
  for (const [col, on] of [[w.L.cp + 1.5, w.cpHit], [w.L.bossCp + 1.5, w.gateOpen && w.spawnPt.x >= w.L.bossCp * TL], [w.L.flag, true]]) { const x = col * TL; if (Math.abs(x - w.cam - 640) < 800) bandiera(c, x, w.L.tops[Math.floor(col)] * TL, t, on, col === w.L.flag ? UI.red : null); }
  const gy = w.L.base * TL, b = w.boss;
  if (b && w.idx === 4) { // la grotta della trivella è buia: la torcia la rischiara
    const k = p.torch > 0 ? 0.12 : 0.62, g = c.createRadialGradient(cx(p), cy(p), 90, cx(p), cy(p), 520); g.addColorStop(0, 'rgba(6,4,20,0)'); g.addColorStop(1, `rgba(6,4,20,${k})`); c.fillStyle = g; c.fillRect(w.cam - 20, -20, W + 40, H + 40);
  }
  for (const z of w.warns) { // avvisi degli attacchi
    if (z.t < 0) continue;
    if (z.k === 'zone') { c.save(); c.globalAlpha = 0.34 + sin(z.t * 18) * 0.12; righe(c, z.x, z.y, z.w, z.h, z.t); c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.strokeRect(z.x, z.y, z.w, z.h); c.lineWidth = 4; c.strokeStyle = '#ff4a3c'; c.strokeRect(z.x, z.y, z.w, z.h); if (z.t < z.at) label(c, 'SCAPPA!', z.x + z.w / 2, z.y + 44, 48, '#fff6e0', { weight: 900, it: 1 }); }
    if (z.k === 'bolt') { if (!z.fired) { const s = 1 + sin(z.t * 16) * 0.12; c.save(); c.translate(z.x, gy - 9); c.scale(s, s * 0.55); for (const [q, col] of [[19, INK], [11, '#ffd23e']]) { line(c, [[-26, -26], [26, 26]], q, col); line(c, [[26, -26], [-26, 26]], q, col); } c.restore(); } else { const l = []; for (let i = 0; i <= 9; i++) l.push([z.x + (i === 9 ? 0 : (i % 2 ? 24 : -24) * (0.6 + R1(i + z.x) * 0.7)), i / 9 * gy]); c.lineJoin = 'miter'; line(c, l, 22); line(c, l, 13, '#ffb31f'); line(c, l, 6, '#fffbe0'); c.lineJoin = 'round'; } }
    if (z.k === 'mark') { c.save(); c.globalAlpha = 0.75; ell(c, z.x, gy - 3, 30 + z.t * 22, 9, '#d1202b', 3); ell(c, z.x, gy - 3, 14 + z.t * 10, 4, '#ff9a80'); c.restore(); }
  }
  if (b && (b.st === 'car' || b.st === 'drill') && !b.corre && b.t < b.avviso) { c.save(); c.globalAlpha = 0.3 + sin(b.t * 24) * 0.16; const l = b.dir > 0 ? cx(b) : w.L.arena * TL; righe(c, l, b.fy - 72, b.dir > 0 ? (w.L.arena + 27) * TL - l : cx(b) - l, 72, b.t); c.restore(); }
  for (const it of w.items) if (it.x > w.cam - 80 && it.x < w.cam + W + 80) drawItem(c, it);
  if (w.plane) { c.save(); c.translate(w.plane.x, w.plane.y + 30 + sin(t * 6) * 4); drawPlane(c, t); c.restore(); }
  for (const e of w.enemies) if (e.x > w.cam - 220 && e.x < w.cam + W + 160) drawEnemy(c, e, w);
  if (b) drawBoss(c, b, w);
  if (w.vulcane) { const v = w.vulcane, k = Math.min(1, v.born * 1.8); c.save(); c.beginPath(); c.rect(v.x - 200, v.y - 420, 400, 424); c.clip(); c.translate(v.x, v.y + (1 - k) * 170); if (v.t < 2) c.globalAlpha = 0.6 + sin(v.t * 20) * 0.4; c.scale(0.78, 0.78); drawVulcane(c, t); c.restore(); }
  for (const s of w.shots) drawShot(c, s);
  for (const s of w.pshots) { c.save(); c.translate(s.x, s.y); if (s.type === 'fire') { c.rotate(Math.atan2(s.vy, s.vx) - Math.PI / 2); c.scale(0.72, 0.72); } else { c.rotate(s.t * 16); c.scale(0.95, 0.95); } icon[s.type](c, t); c.restore(); }
  if (p.torch > 0) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 + sin(t * 20) * 0.06; const g = c.createRadialGradient(cx(p), cy(p), 20, cx(p), cy(p), 520); g.addColorStop(0, '#ffd890'); g.addColorStop(1, 'rgba(160,70,20,0)'); c.fillStyle = g; c.fillRect(cx(p) - 520, cy(p) - 520, 1040, 1040); c.restore(); }
  if (!(w.state === 'dead' && p.eaten) && (p.inv <= 0 || w.state !== 'play' || p.hurtT > 0 || Math.floor(t * 14) % 2)) {
    c.save(); c.translate(cx(p), p.y + p.h + 1); if (p.wind > 0 || (p.sprinting && !w.water)) for (let i = 0; i < 4; i++) brush(c, -p.face * (44 + i * 8), -10 - i * 13, -p.face * (84 + i * 10 + sin(t * 30 + i) * 12), -10 - i * 13, 2.6, p.wind > 0 ? '#c9f4ff' : '#fff6e0');
    if (w.water) { c.translate(0, -24); c.rotate(clamp(p.vy / 700, -0.5, 0.5) * p.face); c.translate(0, 24); } c.scale(p.face * 0.62, 0.62); drawScott(c, scottPose(w, t)); c.restore();
    if (p.torch > 0) { c.save(); c.translate(cx(p) + p.face * 46, p.y - 8); icon.torch(c, t); c.restore(); }
    if (p.rolling > 0) { c.save(); c.translate(cx(p), p.y - 66); c.scale(1.35, 1.35); c.rotate(sin(t * 20) * 0.35); icon.dice(c, 0, 1 + Math.floor(t * 14) % 6); c.restore(); }
  }
  for (const f of w.fx) if (f.k !== 'text') drawFx(c, f);
  for (const f of w.fx) if (f.k === 'text') { const k = f.t / f.life, hw = f.s.length * f.size * 0.34; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 3); label(c, f.s, clamp(f.x, w.cam + hw + 12, w.cam + W - hw - 12), Math.max(136, f.y), f.size * 1.08 * Math.min(1, 0.5 + k * 5), f.col, { rot: f.rot * 0.7, weight: 900, it: 1 }); c.restore(); }
  c.restore();
  if (w.zone === 'sotto') { const g = c.createRadialGradient(640, 380, 360, 640, 380, 820); g.addColorStop(0, 'rgba(14,6,26,0)'); g.addColorStop(1, 'rgba(14,6,26,.6)'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20); }
  if (w.water) { c.fillStyle = w.hard ? 'rgba(20,50,130,.13)' : 'rgba(30,150,170,.10)'; c.fillRect(-10, -10, W + 20, H + 20); }
  if (p.ink > 0) { const r = prng(5); c.save(); c.globalAlpha = Math.min(1, p.ink * 1.6) * 0.96; for (let i = 0; i < 17; i++) { const x = r() * W, y = 130 + r() * (H - 150), q = 85 + r() * 95; ell(c, x, y, q, q * 0.85, '#150c28'); for (let k = 0; k < 6; k++) ell(c, x + cos(k * 1.2 + i) * q * 1.12, y + sin(k * 1.2 + i) * q * 0.98, q * (0.1 + R1(i + k) * 0.12), q * (0.1 + R1(i + k) * 0.12), '#150c28'); ell(c, x + sin(i) * 12, y + q * 0.8 + (3 - p.ink) * 26, 10, 32, '#150c28'); brush(c, x - q * 0.6, y - q * 0.3, x - q * 0.1, y - q * 0.66, 5, '#5b4596', -10); } c.restore(); }
  c.restore(); if (hud) drawHUD(c, w, t);
}
// ---------- PANNELLO IN ALTO ----------
const HUDP = { fill: 'rgba(24,18,34,.86)', lw: 0, sh: 0 };
function segBar(c, x, y, w, h, k, n, col, bg = 'rgba(255,246,224,.16)') { const g = 2, q = (w - g * (n - 1)) / n; for (let i = 0; i < n; i++) { const X = x + i * (q + g), f = clamp(k * n - i, 0, 1); slant(c, X, y, q, h, bg); if (f > 0) { slant(c, X, y, q * f, h, col); slant(c, X + h * 0.13, y, q * f, h * 0.4, 'rgba(255,255,255,.28)'); } } }
function slot(c, x, y, k, t, o) { // casella di un potere: anello del tempo, tasto, quantità
  slab(c, x, y, 56, 56, { ...HUDP, cut: 10, name: 'casella' }); c.save(); c.translate(x + 28, y + 28); if (k === 'vul') { c.translate(0, 17); c.scale(0.2, 0.2); drawVulcane(c, t); } else { c.scale(0.74, 0.74); icon[k](c, t); } c.restore();
  if (o.k !== undefined) { c.fillStyle = 'rgba(255,246,224,.2)'; c.fillRect(x + 6, y + 48, 44, 4); c.fillStyle = k === 'purple' ? '#b98cff' : UI.yel; c.fillRect(x + 6, y + 48, 44 * clamp(o.k, 0, 1), 4); } if (o.key) keycap(c, o.key, Math.min(x + 40, x + 60 - keycap(c, o.key, 0, 0, 20, 1)), y + 6, 20); if (o.s) txt(c, o.s, x + 52, y + 74, 14, { w: 700, col: UI.cream, align: 'right', out: 4 });
}
function drawHUD(c, w, t) {
  const p = w.p, T = CFG.T; c.save(); c.lineJoin = 'round'; slab(c, 16, 16, 352, 88, { ...HUDP, cut: 16, name: 'stato' });
  c.save(); c.beginPath(); c.moveTo(16, 16); c.lineTo(108, 16); c.lineTo(92, 104); c.lineTo(32, 104); c.lineTo(16, 88); c.closePath(); c.clip(); c.fillStyle = p.hp > 25 ? '#d9a53a' : '#d63a2c'; c.fillRect(16, 16, 100, 90); retino(c, 16, 52, 96, 54, 'rgba(140,40,30,.4)', 1, 7); c.translate(50, 66); c.scale(1.02, 1.02); scottHead(c, { t, hurt: p.hurtT > 0, blink: t % 3.6 < 0.12 }); c.restore(); line(c, [[108, 16], [92, 104]], 3, UI.cream);
  txt(c, 'VITA', 120, 39, 13, { w: 700, col: UI.cream, tr: 0.08 }); txt(c, Math.ceil(p.hp), 352, 39, 17, { w: 800, col: UI.cream, align: 'right' }); segBar(c, 118, 45, 228, 14, p.hp / CFG.HP, 10, p.hp > 50 ? '#7cc25a' : p.hp > 25 ? '#f2a532' : '#ff5142');
  segBar(c, 114, 65, 228, 6, p.wind > 0 ? p.wind / T.wind : p.st / CFG.STAMINA, 8, p.wind > 0 ? '#8fe4f5' : p.tired ? '#8b8292' : UI.yel); if (w.L.lessons) txt(c, 'VITE SENZA LIMITE', 114, 94, 13, { w: 600, col: UI.cream, tr: 0.04 }); else for (let i = 0; i < CFG.LIVES; i++) pawMark(c, 122 + i * 26, 86, 1.05, i < w.lives ? UI.cream : 'rgba(255,246,224,.2)');
  let x = 384; const add = (k, o = {}) => { slot(c, x, 16, k, t, o); x += 64; }; if (p.weapon) add(p.weapon, { key: tasto('SPARA') }); if (p.armor) add('armor'); for (const k of ['wind', 'red', 'purple', 'glasses']) if (p[k] > 0) add(k, { k: p[k] / T[k], s: Math.ceil(p[k]) + ' s' }); if (w.vulcane) add('vul', { k: w.vulcane.t / T.star, s: Math.ceil(w.vulcane.t) + ' s' }); if (p.torch > 0) add('torch', { k: p.torch / T.torch, s: Math.ceil(p.torch) + ' s' }); else if (p.torches > 0) add('torch', { key: tasto('TORCIA'), s: '×' + p.torches }); if (p.dice > 0) add('dice', { key: tasto('DADO'), s: '×' + p.dice });
  const cats = w.catsTotal && !w.gateOpen, tr = w.L.lessons; slab(c, 1104, 16, 160, cats ? 88 : 48, { ...HUDP, cut: 16, name: 'livello' }); txt(c, tr ? 'ALLENAMENTO' : 'LIVELLO', 1120, 46, 14, { w: 600, col: UI.cream, tr: 0.06 }); if (!tr) txt(c, w.idx + 1, 1246, 49, 26, { w: 800, col: UI.yel, align: 'right' }); if (cats) { txt(c, w.cats ? 'GATTI' : 'GATTI FINITI', 1120, 84, 14, { w: 600, col: w.cats ? UI.cream : '#9be07a', tr: 0.06 }); if (w.cats) txt(c, `${w.catsTotal - w.cats}/${w.catsTotal}`, 1246, 86, 20, { w: 700, col: UI.cream, align: 'right' }); }
  if (Sound.muted) txt(c, 'AUDIO SPENTO', 1256, cats ? 124 : 84, 13, { w: 600, col: UI.cream, align: 'right', out: 4 });
  const cap = w.L.caps.filter(q => cx(p) > (q.x - 1) * TL && cx(p) < (q.x + 10) * TL).pop(); if (cap && !w.boss) { if (w.capNow !== cap) { w.capNow = cap; w.capT = t; } const k = clamp((t - w.capT) * 5, 0, 1); c.save(); c.globalAlpha = k; caption(c, cap.text, 640, 112 + (1 - k) * 12, 560); c.restore(); } else w.capNow = null;
  const r = w.enemies.find(e => e.type === 'robot'), foe = (n, hp, max, s) => { slab(c, 432, 648, 416, 56, { ...HUDP, cut: 14, name: 'nemico' }); txt(c, n, 452, 671, 16, { w: 700, col: UI.cream, tr: 0.06 }); if (s) txt(c, s, 828, 671, 14, { w: 600, col: s === 'STORDITO!' ? '#9be07a' : '#a9e2ff', align: 'right' }); segBar(c, 450, 681, 376, 12, hp / max, max, '#ff5142'); };
  if (w.boss) { const b = w.boss; foe(SCONTRI[w.idx].nome, b.hp, b.max, b.st === 'tired' ? 'STORDITO!' : ''); if (b.vita < 9 || b.fermo > 16) caption(c, SCONTRI[w.idx].tip, 640, 112, 560); } else if (r && r.seen && Math.abs(r.x - p.x) < 1300) foe('GATTO ROBOT', r.hp, CFG.ROBOT_HP, r.shield > 0 ? `PROTETTO ${Math.ceil(r.shield)} s` : '');
  if (tr && tr[w.lesson]) { const s = tr[w.lesson].t, m = rich(c, s, 0, 0, { size: 22, max: 640, dry: 1 }), h = m.h + 28, W = Math.max(420, m.w + 112), X = 640 - W / 2; slab(c, X, 120, W, h, { fill: UI.cream, cut: 14, name: 'prova', tex: q => poly(q, [[X, 120], [X + 66, 120], [X + 56, 121 + h], [X, 121 + h]], UI.red) }); txt(c, w.lesson + 1, X + 30, 120 + h / 2 + 5, 30, { w: 900, col: UI.cream, align: 'center' }); txt(c, 'di ' + tr.length, X + 30, 120 + h / 2 + 22, 12, { w: 600, col: UI.cream, align: 'center' }); rich(c, s, X + 84, 134, { size: 22, max: 640 }); }
  c.restore();
}
