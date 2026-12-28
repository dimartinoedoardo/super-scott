// Prove automatiche delle regole: node prove/prove.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const src = ['config', 'livelli', 'mondo'].map(f => fs.readFileSync(path.join(__dirname, '../sorgenti', f + '.js'), 'utf8')).join('\n');
const G = vm.runInNewContext(src + '\n;({CFG,World,LEVELS,buildLevel,randomPower,powerPool,NOINPUT,TL})', { Math, console });
const { CFG, World, TL } = G, DT = 1 / 60;
let ok = 0, bad = 0;
// node prove/prove.js 2/6 esegue solo la seconda di sei parti: node prove/tutte.js le lancia insieme
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); let num = 0;
const test = (n, f) => { if (num++ % parts !== part - 1) return; try { f(); ok++; console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n').slice(0, 4).join(' ')); } };
const run = (w, s, inp = {}) => { for (let i = 0; i < Math.round(s / DT); i++) w.step(DT, { ...G.NOINPUT, ...(typeof inp === 'function' ? inp(w) : inp) }); };
const empty = i => { const w = new World(i); w.enemies = []; w.items = []; w.airT = 1e9; run(w, 0.6); return w; };
const near = (a, b, t = 0.2) => assert(Math.abs(a - b) <= t, `${a} invece di ${b}`);

test('sprint dura 8 secondi', () => { const w = empty(0); let t = 0; while (t < 20) { w.p.x = 300; w.step(DT, { ...G.NOINPUT, r: 1, sprint: 1 }); if (!w.p.sprinting) break; t += DT; } near(t, 8, 0.1); });
test('la stamina si ricarica camminando', () => { const w = empty(0); w.p.st = 2; run(w, 1, { r: 1 }); assert(w.p.st > 2.7); });
test('palla di vento: sprint infinito per 12 s', () => { const w = empty(0); w.give('wind'); w.p.st = 3; let t = 0; while (w.p.wind > 0) { w.p.x = 300; w.step(DT, { ...G.NOINPUT, r: 1, sprint: 1 }); t += DT; } near(t, 12, 0.1); near(w.p.st, 3, 0.05); });
test('collare rosso +25% per 15 s, viola rallenta per 20 s', () => {
  const v = c => { const w = empty(0); if (c) w.give(c); for (let i = 0; i < 60; i++) { w.p.x = 300; w.step(DT, { ...G.NOINPUT, r: 1 }); } return w.p.vx; };
  near(v('red') / v(), 1.25, 0.01); near(v('purple') / v(), 0.6, 0.01); assert.equal(CFG.T.red, 15); assert.equal(CFG.T.purple, 20);
});
test('occhiali 40 s, torcia 5 s, Vulcane 15 s', () => { const w = empty(1); w.give('glasses'); w.give('torch'); w.give('star'); run(w, 0.02, { torchP: 1 }); run(w, 4.8); assert(w.p.torch > 0); run(w, 0.3); assert(w.p.torch === 0); run(w, 9.6); assert(w.vulcane); run(w, 0.6); assert(!w.vulcane); run(w, 24.4); assert(w.p.glasses > 0); run(w, 0.6); assert(!w.p.glasses); });
test('dado: 2 secondi e poi un power-up', () => { const w = empty(0); w.give('dice'); let n = 0; const g = w.give.bind(w); w.give = t => { n++; g(t); }; run(w, 0.02, { diceP: 1 }); run(w, 1.8); assert.equal(n, 0); run(w, 0.4); assert.equal(n, 1); });
test('Vulcane raro nel dado, collare viola possibile ma mai in regalo', () => { const c = {}; for (let i = 0; i < 40000; i++) { const k = G.randomPower('prateria'); c[k] = (c[k] || 0) + 1; } near(c.star / 40000, 0.07, 0.01); assert(c.purple > 0); for (const k in c) if (k !== 'star') assert(c[k] > c.star); for (let i = 0; i < 5000; i++) assert.notEqual(G.randomPower('prateria', true), 'purple'); });
test('armatura: planata più lenta della caduta', () => { const f = a => { const w = empty(0); if (a) w.give('armor'); w.p.y = 100; w.p.vy = 0; w.p.ground = false; let t = 0; while (!w.p.ground && t < 20) { w.step(DT, { ...G.NOINPUT, jump: 1 }); t += DT; } return t; }; assert(f(true) > f(false) * 3); });
test('arma e armatura si perdono al primo colpo', () => { const w = empty(0); w.give('fire'); w.give('armor'); w.hurt(10); assert(!w.p.weapon && !w.p.armor); });
test('cibo: crocchette +30, massimo 100', () => { const w = empty(0); w.p.hp = 50; w.give('crocchette'); assert.equal(w.p.hp, 80); w.give('crocchette'); assert.equal(w.p.hp, 100); });
test('aereo lancia le crocchette in tutte le zone', () => { for (const i of [0, 1, 2]) { const w = empty(i); w.airT = 0.1; run(w, 4); assert(w.items.some(x => x.type === 'crocchette'), 'zona ' + i); } });

// danni reali, ottenuti lasciando agire il nemico
const loss = (lvl, type, dx, dy, s, opt = {}) => { const w = empty(lvl); w.p.x = 9 * TL; const e = w.spawn(type, w.p.x + 25 + dx, w.water ? 400 + dy : 12 * TL, w.water); w.p.y = w.water ? 376 : w.p.y; Object.assign(e, opt); let l = null; const h = w.hurt.bind(w); w.hurt = (d, o) => { const r = h(d, o); if (r && l === null) l = d; return r; }; run(w, s); return { l, w }; };
test('gatto 50', () => assert.equal(loss(0, 'cat', 200, 0, 4).l, 50));
test('gatto col cappello 75', () => assert.equal(loss(0, 'hat', 350, 0, 5).l, 75));
test('talpa in superficie 25', () => assert.equal(loss(0, 'mole', 200, 0, 5).l, 25));
test('talpa sottoterra 12', () => assert.equal(loss(1, 'moleT', 350, 0, 5).l, 12));
test('pesce 15 e rallenta', () => { const r = loss(2, 'fish', 300, 0, 4); assert.equal(r.l, 15); });
test('calamaro acceca senza danno', () => { const w = empty(2); w.p.x = 9 * TL; w.p.y = 376; w.spawn('squid', w.p.x + 250, 400, true); let ink = 0; run(w, 5, x => { ink = Math.max(ink, x.p.ink); return {}; }); assert(ink > 2.9); assert.equal(w.p.hp, 100); });
test('squalo: in obliquo 90, davanti schiva', () => { assert.equal(loss(2, 'shark', 220, -170, 4, { cd: 0 }).l, 90); const w = empty(2); w.p.x = 9 * TL; w.p.y = 376; const e = w.spawn('shark', w.p.x + 230, 400, true, { cd: 0 }); run(w, 0.5); assert.equal(e.st, 'dodge'); assert.equal(w.p.hp, 100); });
test('talpa accecata resta sepolta 1 minuto e non sparisce', () => { const w = empty(1); w.p.x = 9 * TL; const e = w.spawn('moleT', 9 * TL + 25, 12 * TL); e.cd = 0; w.p.torch = 5; run(w, 0.4); w.p.y = e.y - 90; w.p.vy = 100; run(w, 0.5); assert.equal(e.st, 'buried'); w.p.x = 60 * TL; w.p.y = 100; w.p.inv = 1e9; run(w, 55); assert.equal(e.st, 'buried'); assert(w.enemies.includes(e)); });
test('senza torcia la talpa si abbassa', () => { const w = empty(1); w.p.x = 9 * TL; const e = w.spawn('moleT', 9 * TL + 25, 12 * TL); run(w, 3); assert.equal(e.st, 'under'); });
test('cani travestiti: regalo solo a gatti finiti', () => { const w = new World(0); const d = w.enemies.filter(e => e.type === 'dog'); assert(d.length); w.p.inv = 1e9; for (const e of w.enemies.filter(e => e.type === 'cat' || e.type === 'hat')) { assert(!w.revealed); w.kill(e); } assert(w.revealed); let n = 0; const g = w.give.bind(w); w.give = t => { n++; g(t); }; w.items = []; run(w, 8); assert.equal(n, d.length); });
test('frisbee a portata corta che torna indietro', () => { const w = empty(0); w.give('frisbee'); w.p.x = 200; let m = 0; run(w, 0.02, { fireP: 1 }); run(w, 2, x => { for (const s of x.pshots) m = Math.max(m, s.x - x.p.x); return {}; }); assert(m > 250 && m < 400, m); assert.equal(w.pshots.length, 0); });

test('mira col mouse: la pallina va dritta al bersaglio e Scott si gira', () => { for (const [ax, ay] of [[-250, -120], [250, -200], [-200, 0], [3, -250]]) { const w = empty(0); w.give('fire'); w.p.x = 600; w.p.y = 480; w.p.face = 1; run(w, 0.3); const T = { x: w.p.x + 25 + ax, y: w.p.y + 14 + ay }; let m = 1e9; run(w, 0.02, { fireP: 1, aim: T }); assert.equal(w.pshots.length, 1); if (Math.abs(ax) > 6) assert.equal(w.p.face, Math.sign(ax)); run(w, 0.65, x => { for (const s of x.pshots) m = Math.min(m, Math.hypot(s.x - T.x, s.y - T.y)); return {}; }); assert(m < 12, `${ax},${ay}: ${m}`); } });
test('frisbee mirato: stessa portata corta in ogni direzione', () => { for (const a of [-0.5, -1.2, -2.6]) { const w = empty(0); w.give('frisbee'); w.p.x = 600; run(w, 0.3); let m = 0; const x0 = w.p.x + 25, y0 = w.p.y + 16; run(w, 0.02, { fireP: 1, aim: { x: x0 + Math.cos(a) * 900, y: y0 + Math.sin(a) * 900 } }); run(w, 2, x => { for (const s of x.pshots) m = Math.max(m, Math.hypot(s.x - x0, s.y - y0)); return {}; }); assert(m > 250 && m < 420, m); assert.equal(w.pshots.length, 0); } });
test('mirare in basso o sotto un soffitto non attraversa i blocchi', () => { const w = empty(0); w.give('fire'); w.p.x = 600; run(w, 0.3); run(w, 0.02, { fireP: 1, aim: { x: w.p.x + 60, y: 900 } }); run(w, 1, x => { for (const s of x.pshots) assert(!x.solidAt(s.x, s.y), 'nel terreno'); return {}; }); });

const tasti = () => vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sorgenti/tasti.js'), 'utf8') + '\n;({ get T() { return TASTI; }, BASE, AZ, scriviTasto, svuotaTasto, leggiTasti, salvaTasti, tastiBase, azioneDi, nomeTasto })', {});
const doppioni = T => { const l = Object.values(T).flatMap(v => [...v.slice(0, 3).filter(Boolean), ...v[3]]); return l.length - new Set(l).size; };
test('tasti: cambio, scambio, casella vuota, tasti vietati', () => { const k = tasti(); assert.equal(doppioni(k.T), 0); k.scriviTasto('fire', 0, 'KeyJ', 'j'); assert.equal(k.azioneDi('KeyJ'), 'fire'); assert.equal(k.azioneDi('KeyX'), '');
  k.scriviTasto('jump', 0, 'KeyE'); assert.equal(k.azioneDi('KeyE'), 'jump'); assert.equal(k.azioneDi('Space'), 'dice'); assert.match(k.scriviTasto('jump', 0, 'Escape'), /browser/); assert.match(k.scriviTasto('jump', 0, 'MetaLeft'), /browser/); assert.match(k.scriviTasto('jump', 0, 'F5'), /browser/); assert.equal(k.scriviTasto('sprint', 1, 'KeyF').includes('Torcia'), true);
  assert.match(k.scriviTasto('fire', 1, 'KeyM'), /unico tasto/); assert.equal(k.azioneDi('KeyM'), 'audio'); assert.match(k.svuotaTasto('dice', 0), /almeno un tasto/); k.scriviTasto('torch', 3, 7); assert.equal(k.T.fire[3].join(), '2'); assert.equal(k.T.torch[3].join(), '7'); assert.equal(doppioni(k.T), 0); });
test('tasti: mille cambi a caso, mai doppioni né azioni senza tasto', () => { const k = tasti(), R = n => Math.floor(Math.random() * n), C = ['KeyA', 'KeyX', 'KeyJ', 'KeyM', 'Space', 'Digit1', 'ArrowUp', 'ShiftLeft', 'KeyP']; for (let i = 0; i < 1000; i++) { const a = k.AZ[R(12)][0], c = R(4); if (R(4)) k.scriviTasto(a, c, c < 2 ? C[R(C.length)] : c === 2 ? 'Mouse' + R(3) : R(12)); else k.svuotaTasto(a, c); assert.equal(doppioni(k.T), 0); for (const q in k.T) assert(k.T[q].slice(0, 3).some(Boolean), q); } const s = k.salvaTasti(), n = tasti(); assert(n.leggiTasti(s)); assert.equal(n.salvaTasti(), s); });
test('tasti: dati salvati rovinati, si torna ai tasti originali', () => { for (const s of ['', 'x', '{}', '{"t":{}}', '{"t":{"l":["KeyA"]}}', JSON.stringify({ t: { ...tasti().BASE, l: ['KeyD', '', '', []] } }), JSON.stringify({ t: { ...tasti().BASE, l: ['', '', '', []] } })]) { const k = tasti(); assert.equal(k.leggiTasti(s), false, s); assert.equal(JSON.stringify(k.T), JSON.stringify(k.BASE)); } });

const stomp = (w, e) => { w.p.x = e.x + e.w / 2 - 25; w.p.y = e.y - 50; w.p.vy = 300; w.p.ground = false; };
test('robot: 3 colpi, protetto 20 s, uno per livello', () => { for (let i = 0; i < 6; i++) { const w = new World(i); assert.equal(w.enemies.filter(e => e.type === 'robot').length, 1); w.enemies = w.enemies.filter(e => e.type === 'robot'); const e = w.enemies[0]; w.p.inv = 1e9; for (let k = 3; k > 0; k--) { stomp(w, e); run(w, 0.1); assert.equal(e.hp, k - 1, `livello ${i + 1}`); if (k > 1) { run(w, 0.5); stomp(w, e); run(w, 0.1); assert.equal(e.hp, k - 1); let t = 0.7; while (e.shield > 0) { w.p.x = e.x - 300; w.p.y = 200; w.step(DT); t += DT; } near(t, 20, 0.3); } } assert(w.gateOpen); } });
const arena = i => { const w = new World(i); w.enemies = []; w.items = []; w.airT = 1e9; w.gateOpen = true; w.setGate(w.L.gate1, 0); w.p.x = (w.L.arena + 3) * TL; w.p.y = 400; run(w, 0.1); assert(w.boss); return w; };
test('boss: 5 o 8 colpi, solo quando è stanco', () => { for (let i = 0; i < 6; i++) { const w = arena(i); w.hurt = () => false; w.die = () => {}; let n = 0, t = 0; while (!w.bossDead && t < 400) { if (w.boss.st === 'tired' && w.boss.t > 0.5) { const h = w.boss.hp; stomp(w, { ...w.boss, y: w.boss.y + (w.water ? 0 : 26) }); run(w, 0.15); t += 0.15; if (!w.boss || w.boss.hp < h) n++; } w.step(DT); t += DT; } assert.equal(n, CFG.BOSS_HP[i], `livello ${i + 1}`); run(w, 4); assert.equal(w.state, 'complete'); console.log(`     livello ${i + 1}: boss battuto in ${Math.round(t)} s`); } });
test('Vulcane: colpi doppi a boss e robot', () => { const w = arena(0); w.p.inv = 1e9; w.give('star'); w.bossGo(w.boss, 'tired'); stomp(w, { ...w.boss, y: w.boss.y + 26 }); run(w, 0.15); assert.equal(w.boss.hp, 3); });
test('attacchi dei boss col danno giusto', () => {
  const D = CFG.DMG, cases = [[0, 'bowl', D.bowl], [0, 'bolt', D.bolt], [3, 'car', D.car], [1, 'shot', D.rock], [1, 'dirt', D.dirt], [4, 'drill', D.drill], [5, 'subs', D.sub]];
  for (const [i, a, d] of cases) { const w = arena(i); run(w, 1.5); w.p.x = w.L.arena * TL + (a === 'subs' ? 850 : 300); w.p.y = w.water ? 400 : 12 * TL - 48; w.p.vy = 0; w.boss.x = w.L.arena * TL + 900; let l = null; const h = w.hurt.bind(w); w.hurt = (x, o) => { const r = h(x, o); if (r && l === null) l = x; return r; }; w.bossGo(w.boss, a); run(w, 4, x => { if (l !== null) x.p.inv = 9; return {}; }); assert.equal(l, d, a + ' ' + l); }
  assert.deepEqual([D.bowl, D.bolt, D.car, D.rock, D.dirt, D.drill, D.sub], [25, 5, 70, 40, 12, 99, 45]);
});
test('orca: chi resta nella zona rossa perde una vita, chi scappa no', () => { const w = arena(2); w.p.x = w.L.arena * TL + 500; w.p.y = 400; w.bossGo(w.boss, 'swallow'); run(w, 2); assert.equal(w.lives, 2); const v = arena(2); v.p.x = v.L.arena * TL + 500; v.p.y = 400; v.bossGo(v.boss, 'swallow'); run(v, 1.9, { u: 1 }); assert.equal(v.lives, 3); });
test('veicoli solo nella seconda parte', () => { for (const [i, k] of [[0, 'car'], [1, 'drill'], [2, 'subs']]) { const seen = l => { const w = arena(l), s = new Set(); for (let j = 0; j < 400; j++) { w.boss.count = 0; w.bossNext(w.boss); s.add(w.boss.st); } return s; }; assert(!seen(i).has(k)); assert(seen(i + 3).has(k)); } });
test('morte: vite, checkpoint e game over', () => { const w = empty(0); w.hurt(100); assert.equal(w.lives, 2); run(w, 2); assert.equal(w.p.hp, 100); assert.equal(w.state, 'play'); w.p.inv = 0; w.hurt(100); run(w, 2); w.p.inv = 0; w.hurt(100); run(w, 2); assert.equal(w.state, 'over'); });
test('buco: -25 e ritorno sul bordo', () => { const w = empty(0); w.p.y = 900; run(w, 0.05); assert.equal(w.p.hp, 75); assert(w.p.y < 700); });

// Schivate con le sole mosse normali, senza power-up
const fight = (i, atk, secs, pol) => { const w = arena(i); run(w, 1.9); w.p.x = w.L.arena * TL + 380; w.p.y = w.water ? 380 : 12 * TL - 48; w.p.vy = 0; w.boss.x = w.L.arena * TL + 1000; w.boss.y = w.water ? 330 : w.boss.y; run(w, 0.1); w.shots = []; w.bossGo(w.boss, atk); let d = 0; const h = w.hurt.bind(w); w.hurt = (x, o) => { const r = h(x, o); if (r) d += x; return r; }; w.bossNext = b => { b.wait = 99; }; run(w, secs, pol); return d; };
const jumpNear = (get, px) => w => { const s = get(w); if (s === null) return {}; const d = Math.abs(s - (w.p.x + 25)); return { jump: 1, jumpP: d < px && w.p.ground ? 1 : 0 }; };
test('ogni attacco dei boss si può schivare', () => {
  for (const i of [0, 3]) assert.equal(fight(i, 'bowl', 5, jumpNear(w => { const s = w.shots.filter(s => s.vx < 0 && s.x > w.p.x - 20).sort((a, b) => a.x - b.x)[0]; return s ? s.x : null; }, 165)), 0, 'palle ' + i);
  assert.equal(fight(3, 'car', 3, jumpNear(w => (w.boss.st === 'car' && w.boss.t > 1 ? w.boss.x + 55 : null), 210)), 0, 'macchinina');
  assert.equal(fight(4, 'drill', 3, jumpNear(w => (w.boss.st === 'drill' && w.boss.t > 1.15 ? w.boss.x + 65 : null), 230)), 0, 'trivella');
  for (const i of [1, 4]) assert.equal(fight(i, 'shot', 3, w => ({ l: w.boss.t > 0.9 ? 1 : 0 })), 0, 'roccia ' + i);
  // chi cerca il varco libero più vicino passa sempre fra i sottomarini
  for (let k = 0; k < 300; k++) assert.equal(fight(5, 'subs', 7, w => { const y = w.p.y + 24, S = w.shots.filter(s => s.type === 'sub' && s.x > w.p.x - 60 && s.x < w.p.x + 560); if (!S.length) return {}; let best = y, bd = 1e9; for (let q = 80; q <= 590; q += 10) if (S.every(s => Math.abs(s.y - q) > 62)) { const d = Math.abs(q - y); if (d < bd) { bd = d; best = q; } } return Math.abs(best - y) < 6 ? {} : { [best < y ? 'u' : 'd']: 1, sprint: 1 }; }), 0, 'sottomarini');
});
test('il blocco lascia cadere l\'oggetto a terra, accanto', () => { for (let i = 0; i < 6; i++) { const w0 = new World(i); for (const k in w0.L.blocks) { const [x, y] = k.split(',').map(Number), w = empty(i); w.p.x = (x - 3) * TL; w.p.inv = 1e9; w.bump([x, y]); assert.equal(w.items.length, 1); w.p.y = -500; const it = w.items[0]; for (let s = 0; s < 120; s++) w.stepItems(DT); assert(w.items.includes(it), `livello ${i + 1} blocco ${k}`); if (!w.water) { const g = w.groundBelow(it.x + 20, it.y); assert(Math.abs(it.y + it.h - g) < 60, `livello ${i + 1} blocco ${k}: sospeso`); assert(it.y + it.h > (y + 1) * TL, 'ancora sul blocco'); } } } });
test('Giù fa scendere dalle piattaforme', () => { const w = empty(0); w.p.x = (w.L.arena + 5) * TL; w.p.y = 9 * TL - 60; w.bossDead = true; w.bossT = -99; run(w, 0.4); near(w.p.y, 9 * TL - 48, 1); run(w, 0.6, { d: 1 }); near(w.p.y, 12 * TL - 48, 1); });
test('robot e boss stanco si raggiungono con un salto vero', () => {
  for (const i of [0, 1, 3, 4]) {
    const w = new World(i); w.enemies = w.enemies.filter(e => e.type === 'robot'); w.items = []; w.airT = 1e9; const e = w.enemies[0]; w.p.x = e.x - 260; w.p.y = 12 * TL - 48; w.p.inv = 1e9; let t = 0;
    while (e.hp === 3 && t < 15) { const d = e.x + 42 - w.p.x - 25; w.step(DT, { ...G.NOINPUT, l: d < -14, r: d > 14, jump: 1, jumpP: Math.abs(d) < 150 && Math.abs(d) > 95 && w.p.ground ? 1 : 0 }); t += DT; } assert.equal(e.hp, 2, 'robot ' + i);
    const v = arena(i); run(v, 1.9); v.p.inv = 1e9; v.shots = []; v.bossGo(v.boss, 'tired'); const hp = v.boss.hp; t = 0; v.p.x = v.boss.x - 560; v.p.y = 12 * TL - 48;
    while (v.boss.st === 'tired' && t < 6) { const d = v.boss.x + v.boss.w / 2 - v.p.x - 25; v.step(DT, { ...G.NOINPUT, l: d < -14, r: d > 14, jump: 1, jumpP: Math.abs(d) < 165 && Math.abs(d) > 100 && v.p.ground ? 1 : 0 }); t += DT; } assert.equal(v.boss.hp, hp - 1, 'boss ' + i);
  }
  for (const i of [2, 5]) { const v = arena(i); run(v, 1.9); v.p.inv = 1e9; v.p.x = v.boss.x - 500; v.p.y = 200; v.bossGo(v.boss, 'tired'); const hp = v.boss.hp; let t = 0; while (v.boss.st === 'tired' && t < 6) { const d = v.boss.x + 125 - v.p.x - 25; v.step(DT, { ...G.NOINPUT, l: d < -20, r: d > 20, d: Math.abs(d) < 90, u: Math.abs(d) >= 90 && v.p.y > v.boss.y - 70 }); t += DT; } assert.equal(v.boss.hp, hp - 1, 'orca ' + i); }
});

// Mosse di viaggio del giocatore automatico
function travel(w, p, inp, S) {
      if (w.water) { const wall = [0.2, 0.8].some(k => w.solidAt(p.x + p.w + 14, p.y + p.h * k)); if (wall || S.hold > 0) { if (wall) S.hold = 0.12; S.hold -= DT; const c = Math.floor((p.x + p.w + 14) / TL); let bestY = 0, bd = 1e9; for (let y = 1; y < 12; y++) if (!w.solidT(w.tile(c, y)) && !w.solidT(w.tile(c, y + 1)) && !w.solidT(w.tile(c + 1, y)) && !w.solidT(w.tile(c + 1, y + 1))) { const d = Math.abs((y + 1) * TL - (p.y + 24)); if (d < bd) { bd = d; bestY = (y + 1) * TL; } } inp[bestY > p.y + 24 ? 'd' : 'u'] = 1; } }
      else {
        const ahead = p.x + p.w + 10, wall = w.solidAt(ahead, p.y + p.h - 8), hole = !w.solidAt(ahead + 4, p.y + p.h + 8) && w.groundBelow(ahead + 4, p.y) >= CFG.VH;
        inp.sprint = 1; p.st = 8;
        let wait = false, stroll = false;
        if (hole && p.ground) { let g = 0; while (w.groundBelow(ahead + g * 24, p.y - 200) >= CFG.VH && g < 30) g++; if (g * 24 > 200) { const m = w.movers.find(m => m.x + m.w > p.x + p.w && m.x < p.x + 420 && m !== p.onMover); if (m) { const d = m.x - (p.x + p.w); wait = d > 90 || m.y < p.y - 90; } } }
        if (p.onMover && hole) { let g = 0; while (w.groundBelow(ahead + g * 24, p.y - 200) >= CFG.VH && g < 30) g++; wait = g * 24 > 215; if (p.x + p.w < p.onMover.x + p.onMover.w - 6) { wait = false; stroll = true; } }
        if (wait) { inp.r = 0; inp.sprint = 0; }
        else if (stroll) inp.sprint = 0;
        else if ((wall || hole) && p.ground) { inp.jumpP = 1; S.hold = 0.5; }
        if (S.hold > 0) { inp.jump = 1; S.hold -= DT; }
      }
}
// Un giocatore automatico percorre ogni livello con le sole mosse normali.
test('tutti i livelli si percorrono fino al robot, senza power-up', () => {
  for (let i = 0; i < 6; i++) {
    const w = new World(i); w.items = []; w.airT = 1e9; w.enemies = w.enemies.filter(e => e.type === 'robot'); w.give = () => {};
    const p = w.p, goal = (w.L.robotX + 1) * TL; let t = 0, falls = 0, best = 0, bt = 0, S = { hold: 0 };
    const h = w.hurt.bind(w); w.hurt = (d, o) => { if (o && o.force) falls++; p.hp = 100; return h(0, o); };
    while (p.x < goal && t < 240) {
      const inp = { ...G.NOINPUT, r: 1 };
      if (p.x > best + 8) { best = p.x; bt = t; }
      travel(w, p, inp, S);
      w.step(DT, inp); t += DT; if (t - bt > 25) break;
    }
    console.log(`     livello ${i + 1}: ${w.W} colonne, robot raggiunto in ${Math.round(t)} s, cadute ${falls}`);
    assert(p.x >= goal, `livello ${i + 1} bloccato alla colonna ${Math.round(p.x / TL)}`);
  }
});
for (let i = 0; i < 6; i++) test(`partita intera, livello ${i + 1}: dalla partenza alla vittoria, con tutti i nemici`, () => {
  {
    const w = new World(i), p = w.p, S = { hold: 0 }; let t = 0, hits = 0; w.die = () => {}; // qui i colpi si contano ma non fermano la partita
    const h = w.hurt.bind(w); w.hurt = (d, o) => { const r = h(d, o); if (r && d) hits++; p.hp = 100; return r; };
    while (w.state === 'play' && t < 700) {
      const inp = { ...G.NOINPUT }, robot = w.enemies.find(e => e.type === 'robot'); let tgt = null, ready = false, high = 0;
      if (robot && p.x > (w.L.robotX - 1) * TL) { tgt = robot; ready = robot.shield <= 0; high = robot.y; } else if (w.boss) { tgt = w.boss; ready = w.boss.st === 'tired' && w.boss.t > 0.8; high = w.boss.y; }
      if (tgt) {
        const d = tgt.x + tgt.w / 2 - p.x - 25, far = Math.abs(d);
        if (w.water) { if (ready) { inp.l = d < -20; inp.r = d > 20; inp.d = far < 80; inp.u = far >= 80 && p.y > high - 70; } else { const z = w.boss && w.boss.z; inp.u = p.y > 150; inp.l = d > 0 && far < 400; inp.r = d < 0 && far < 400; if (z && w.boss.st === 'swallow') { inp.u = 0; inp[z.y > 260 ? 'u' : 'd'] = 1; inp.sprint = 1; } } }
        else if (ready) { inp.l = d < -14; inp.r = d > 14; inp.jump = 1; inp.jumpP = far < 165 && far > 95 && p.ground ? 1 : 0; if (far < 95 && p.ground) { inp.l = d > 0; inp.r = d < 0; } inp.d = p.ground && p.y < 11 * TL - 60; }
        else { inp.l = d > 0 && far < 330; inp.r = d < 0 && far < 330; }
      } else { inp.r = 1; travel(w, p, inp, S); }
      w.step(DT, inp); t += DT; w.events.length = 0;
    }
    assert.equal(w.state, 'complete', `livello ${i + 1} fermo a ${Math.round(p.x / TL)} dopo ${Math.round(t)} s`); console.log(`     livello ${i + 1}: finito in ${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}, colpi presi ${hits}`);
  }
});
test('allenamento: tutte le prove si completano, una alla volta', () => {
  const w = new World(-1), p = w.p; let t = 0, S = { hold: 0 }, seen = [];
  while (w.state === 'play' && t < 180) {
    const s = w.L.lessons[w.lesson], i = w.lesson, inp = { ...G.NOINPUT }, c = (p.x + 25) / TL; if (seen[seen.length - 1] !== i) seen.push(i); let tx = s.x1 - 3;
    const cat = w.enemies.filter(e => e.type === 'cat').sort((a, b) => a.x - b.x)[0]; let hop = false;
    if (i === 3) { const it = w.items.find(q => q.type === 'fire'); tx = s.x1 - 5.5; hop = Math.abs(c - tx) < 0.3; if (it) { tx = (it.x + 20) / TL; hop = false; } }
    else if (i === 4) { tx = s.x0 + 1; if (c > tx - 0.4 && cat) { inp.r = p.face < 0 ? 1 : 0; inp.fireP = p.face > 0 && cat.x - p.x < 330 ? 1 : 0; } }
    else if (i === 5 && cat) { const d = cat.x - p.x; tx = cat.x / TL + 0.5; hop = Math.abs(d) < 165; }
    else if (i === 6) { const up = p.y < 9 * TL - 30; tx = s.x1 - 6; hop = !up && c > s.x1 - 8; inp.d = up && p.ground && p.y < 9 * TL - 40 ? 1 : 0; }
    else if (i === 7) { const it = w.items.find(q => q.type === 'dice'); tx = it ? (it.x + 20) / TL : c; inp.diceP = p.dice > 0 ? 1 : 0; }
    else if (i === 8) { const it = w.items.find(q => q.crate); tx = it ? (it.x + 23) / TL : s.x0 + 4; }
    if (i !== 4 || c < tx - 0.4) { inp.r = c < tx - 0.15 ? 1 : 0; inp.l = c > tx + 0.15 ? 1 : 0; } inp.sprint = i === 1 ? 1 : 0; if (inp.r && w.solidAt(p.x + p.w + 12, p.y + 40)) hop = true;
    if (hop && p.ground) { inp.jumpP = 1; S.hold = 0.5; } if (S.hold > 0) { inp.jump = 1; S.hold -= DT; } w.step(DT, inp); t += DT; w.events.length = 0;
  }
  assert.equal(w.state, 'complete', `fermo alla prova ${w.lesson + 1}`); assert.equal(seen.join(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].join()); console.log(`     ${w.L.lessons.length} prove in ${Math.round(t)} s`);
});
console.log(`\n${ok} riuscite, ${bad} fallite`); process.exit(bad ? 1 : 0);
