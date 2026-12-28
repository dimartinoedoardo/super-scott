// Costruzione dei livelli. Il cursore b.x avanza verso destra; dx è relativo al cursore.
// Caselle: 0 vuoto, 1 terreno, 2 piattaforma, 3 blocco zampa, 4 blocco usato, 5 cancello, 6 roccia
class LevelBuilder {
  constructor(zone, idx) {
    this.zone = zone; this.idx = idx; this.x = 0; this.gy = zone === 'acqua' ? 13 : 12;
    this.base = this.gy; this.t = new Map(); this.tops = []; this.ents = []; this.items = []; this.blocks = {};
    this.caps = []; this.movers = []; this.cp = null;
  }
  set(x, y, v) { this.t.set(x + ',' + y, v); }
  flat(n) { for (let i = 0; i < n; i++) { for (let y = this.gy; y < 15; y++) this.set(this.x, y, 1); this.tops[this.x] = this.gy; this.x++; } return this; }
  gap(n) { this.x += n; return this; }
  up(k) { this.gy -= k; return this; }
  down(k) { this.gy += k; return this; }
  plat(dx, h, w) { for (let i = 0; i < w; i++) this.set(this.x + dx + i, this.gy - h, 2); return this; }
  rock(dx, h, w = 2) { for (let i = 0; i < w; i++) for (let k = 1; k <= h; k++) this.set(this.x + dx + i, this.gy - k, 6); return this; }
  stal(dx, h, w = 2) { for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) this.set(this.x + dx + i, k, 6); return this; }
  block(dx, item, h = 4) { const x = this.x + dx, y = this.gy - h; this.set(x, y, 3); this.blocks[x + ',' + y] = item; return this; }
  e(type, dx, h = 0) { this.ents.push({ type, x: this.x + dx, h, gy: this.gy }); return this; }
  item(type, dx, h = 1) { this.items.push({ type, x: this.x + dx, y: this.gy - h }); return this; }
  food(dx, h = 1) { return this.item('cibo', dx, h); }
  mover(dx, h, range, axis = 'x', w = 3) { this.movers.push({ x: this.x + dx, y: this.gy - h, range, axis, w }); return this; }
  cap(dx, text) { this.caps.push({ x: this.x + dx, text }); return this; }
  check() { this.cp = this.x; return this.flat(4); }
  finish(boss) {
    this.gy = this.base;
    this.flat(4); this.robotX = this.x; this.flat(22);
    if (this.zone !== 'acqua') { this.plat(-19, 3, 3); this.plat(-8, 3, 3); }
    this.e('robot', -8); this.gate1 = this.x; this.flat(1);
    this.bossCp = this.x; this.flat(5);
    this.gate2 = this.x; this.flat(1);
    this.arena = this.x; this.flat(27);
    if (this.zone !== 'acqua' && this.idx !== 1) { this.plat(-23, 3, 4); this.plat(-8, 3, 4); } // niente piattaforme sopra le buche della talpa gigante
    this.boss = boss; this.wall = this.x; this.flat(3);
    const W = this.x, grid = new Uint8Array(W * 15);
    for (const [k, v] of this.t) { const [x, y] = k.split(',').map(Number); if (x >= 0 && x < W && y >= 0 && y < 15) grid[y * W + x] = v; }
    for (let x = 0; x < W; x++) {
      if (this.zone === 'sotto') grid[x] = 6;
      for (let y = 0; y < this.base; y++) {
        if (x >= this.wall) grid[y * W + x] = 6;
        if (x === this.gate1) grid[y * W + x] = 5;
      }
    }
    return Object.assign(this, { W, grid });
  }
}

const LEVELS = [
  { zone: 'prateria', name: 'LA PRATERIA', boss: 'gatto', tip: 'I gatti graffiano: saltagli in testa! Se la terra trema, spostati: arriva una talpa.' },
  { zone: 'sotto', name: 'SOTTOTERRA', boss: 'talpa', tip: 'Le talpe si abbassano se ti vedono. Accendi la torcia con [TORCIA], poi schiacciale!' },
  { zone: 'acqua', name: 'IN FONDO AL MARE', boss: 'orca', tip: 'Gli squali azzannano solo in obliquo: resta davanti al loro muso!' },
  { zone: 'prateria', name: 'LA PRATERIA SELVAGGIA', boss: 'gatto', tip: 'In fondo ti aspetta un gatto al volante: saltagli in testa mentre guida!' },
  { zone: 'sotto', name: 'LE GROTTE PROFONDE', boss: 'talpa', tip: 'Conserva una torcia per la talpa con la trivella: la luce la abbaglia!' },
  { zone: 'acqua', name: "L'ABISSO", boss: 'orca', tip: 'L\'orca ingoia tutto, anche i sottomarini. Sfrutta la sua fame!' },
];

function buildLevel(i) {
  const L = LEVELS[i], b = new LevelBuilder(L.zone, i);
  if (i === 0) {
    b.flat(16).cap(-14, '[MUOVI] per muoverti, [SALTA] per saltare, [SPRINT] per lo sprint!').block(-4, 'biscotto');
    b.flat(10).e('cat', -3).cap(-9, 'Un gatto! Saltagli in testa prima che graffi.');
    b.flat(8).block(-6, 'fire').cap(-5, 'Dai una testata al blocco con la zampa. Poi premi [SPARA]!').e('cat', -1);
    b.gap(2).flat(9).plat(-7, 3, 3).food(-6, 4).e('hat', -2).cap(-9, 'Il gatto col cappello sputa palle di pelo!');
    b.up(1).flat(8).item('glasses', -6).cap(-7, 'Con gli occhiali vedi le talpe in rosso.').e('mole', -1);
    b.flat(12).e('mole', -4).e('dog', -8);
    b.down(1).flat(6).block(-3, 'wind').gap(3).flat(8).e('cat', -3).plat(-6, 3, 3).item('dice', -5, 4).cap(-8, 'Il dado: premi [DADO] e spera in bene!');
    b.check().flat(8).e('cat', -3).block(-6, 'armor').cap(-7, "Con le ali, tieni premuto [SALTA] in aria per planare.");
    b.gap(3).flat(3).gap(3).flat(4).up(2).flat(9).e('hat', -3).food(-5);
    b.down(2).flat(12).e('mole', -8).e('dog', -4).block(-6, 'red');
    b.gap(2).flat(10).e('cat', -6).e('cat', -2).plat(-7, 3, 4).item('frisbee', -5, 4);
    b.flat(8).e('hat', -2).food(-6).block(-4, 'casuale');
  } else if (i === 1) {
    b.flat(12).cap(-10, 'Qui sotto comandano le talpe. Raccogli le torce!').item('torch', -4);
    b.flat(10).e('moleT', -3).cap(-9, '[TORCIA] accende la torcia: 5 secondi per schiacciarle.');
    b.up(1).flat(8).block(-5, 'fire').e('moleT', -2).down(1).flat(4);
    b.gap(3).flat(5).food(-3).gap(6).mover(-5, 0, 1.2).flat(8).e('moleT', -3).item('torch', -7);
    b.up(2).flat(6).plat(-5, 3, 3).item('dice', -4, 4).up(1).flat(7).e('moleT', -2);
    b.down(3).flat(10).e('moleT', -6).e('moleT', -2).block(-8, 'frisbee');
    b.gap(3).flat(6).item('red', -3).check().flat(8).e('moleT', -3).item('torch', -7);
    b.gap(7).mover(-6, 1, 2).flat(6).block(-3, 'casuale').up(2).flat(9).e('moleT', -5).e('moleT', -1).food(-3);
    b.down(1).flat(8).item('torch', -6).plat(-5, 3, 3).item('star', -4, 4).e('moleT', -1);
    b.down(1).gap(3).flat(12).e('moleT', -8).e('moleT', -3).block(-6, 'armor');
    b.gap(2).flat(9).e('moleT', -2).food(-6).block(-4, 'wind').flat(3);
  } else if (i === 2) {
    b.flat(14).cap(-12, 'Con il casco nuoti dappertutto: usa [NUOTA]').item('wind', -4, 5);
    b.flat(12).e('fish', -3, 5).cap(-9, 'I pesci lanciano cozze che rallentano.').rock(-8, 3);
    b.flat(12).e('squid', -4, 6).food(-7, 2).stal(-9, 5).cap(-11, 'I calamari sputano inchiostro: schivalo!');
    b.flat(14).rock(-13, 5).block(-9, 'fire', 5).e('fish', -4, 3).e('fish', -2, 8);
    b.flat(16).cap(-15, 'SQUALO! Se gli stai davanti ti schiva. In obliquo morde!').e('shark', -4, 6).rock(-12, 2, 3);
    b.flat(10).stal(-8, 6).food(-5, 7).item('dice', -3, 3).check();
    b.flat(14).e('squid', -8, 4).e('fish', -3, 8).rock(-11, 6).block(-5, 'frisbee', 4);
    b.flat(16).e('shark', -4, 5).stal(-12, 4, 3).rock(-12, 3, 3).item('red', -8, 6);
    b.flat(14).e('fish', -8, 3).e('fish', -5, 6).e('squid', -2, 9).block(-10, 'casuale', 5).food(-4, 2);
    b.flat(10).rock(-6, 5).stal(-6, 3).food(-2, 6);
  } else if (i === 3) {
    b.flat(12).block(-4, 'casuale').cap(-10, 'I gatti sono tornati. E sono arrabbiati!');
    b.flat(9).e('cat', -4).e('hat', -1).item('glasses', -7).gap(4).flat(8).e('mole', -4).plat(-6, 3, 3).food(-5, 4);
    b.up(2).flat(8).e('cat', -4).e('cat', -1).gap(3).flat(5).e('hat', -2).down(2).flat(10).e('mole', -7).e('mole', -3).block(-5, 'fire').e('dog', -1);
    b.gap(4).flat(3).gap(4).flat(8).e('cat', -4).e('hat', -1).block(-6, 'armor');
    b.up(1).flat(9).plat(-7, 3, 3).item('star', -6, 4).e('mole', -2).check();
    b.flat(9).e('cat', -5).e('cat', -2).item('purple', -7).cap(-8, 'Collare viola? Meglio girare al largo: ha le pulci!');
    b.gap(7).mover(-6, 1, 2).flat(8).e('hat', -4).food(-6).item('dice', -2).down(1).flat(12).e('mole', -9).e('mole', -5).item('glasses', -11).e('dog', -2);
    b.up(3).flat(7).e('hat', -2).down(3).flat(8).e('cat', -4).e('cat', -2).block(-5, 'red');
    b.gap(4).flat(10).e('hat', -6).e('hat', -1).block(-8, 'frisbee').food(-3);
  } else if (i === 4) {
    b.flat(12).item('torch', -6).block(-3, 'casuale').cap(-10, 'Più giù si va, più le talpe tirano forte.');
    b.flat(10).e('moleT', -6).e('moleT', -2).gap(4).flat(7).e('moleT', -2).food(-5);
    b.gap(7).mover(-6, 1, 2).flat(4).gap(7).mover(-5, 1, 2.2, 'y').flat(7).e('moleT', -3).item('torch', -6).block(-4, 'fire');
    b.up(3).flat(9).e('moleT', -6).e('moleT', -2).plat(-6, 3, 3).item('dice', -5, 4).down(2).flat(7).e('moleT', -3);
    b.down(1).gap(4).flat(7).item('purple', -4).food(-2).check().flat(9).e('moleT', -5).e('moleT', -2).item('torch', -8);
    b.gap(4).flat(3).gap(4).flat(3).gap(4).flat(8).e('moleT', -3).block(-5, 'armor');
    b.up(2).flat(8).e('moleT', -5).e('moleT', -1).item('red', -7).gap(7).mover(-6, 0, 2).flat(8).e('moleT', -3).item('torch', -7).food(-5);
    b.down(2).flat(12).e('moleT', -9).e('moleT', -5).e('moleT', -1).block(-7, 'frisbee').block(-3, 'casuale');
  } else {
    b.flat(12).item('red', -4, 4).cap(-10, "Benvenuto nell'abisso. Qui abita l'orca.");
    b.flat(12).e('shark', -3, 6).rock(-9, 4).e('fish', -5, 9);
    b.flat(14).stal(-12, 6).block(-9, 'fire', 4).e('squid', -5, 5).e('squid', -2, 8).food(-7, 2);
    b.flat(14).rock(-12, 6).e('fish', -7, 3).e('fish', -5, 7).e('shark', -1, 4).item('wind', -9, 7);
    b.flat(14).stal(-10, 5, 3).rock(-10, 3, 3).item('dice', -6, 5).e('fish', -3, 5);
    b.flat(6).food(-3, 5).check().flat(12).e('shark', -3, 7).e('squid', -6, 3).block(-8, 'casuale', 5);
    b.flat(14).rock(-12, 5).stal(-12, 3).item('star', -8, 3).e('fish', -4, 4).e('fish', -2, 8);
    b.flat(14).e('squid', -9, 6).e('shark', -3, 5).rock(-6, 2, 3).item('purple', -7, 5).food(-10, 8);
    b.flat(14).stal(-11, 7).rock(-6, 6).e('squid', -4, 9).e('fish', -2, 4).block(-9, 'frisbee', 3).food(-2, 7);
  }
  return Object.assign(b.finish(L.boss), { info: L });
}

// Allenamento: una cosa alla volta. Ogni prova riuscita apre il cancello successivo.
const LESSONS = [
  { t: '[MUOVI] per camminare. Arriva al cancello.', n: 14, ok: (w, s) => w.p.x > (s.x1 - 5) * TL },
  { t: 'Tieni premuto [SPRINT] mentre cammini: sprint! La barra gialla dura 8 secondi e si ricarica camminando.', n: 18, ok: w => w.did.sprint > 1.2 },
  { t: '[SALTA] per saltare. Più lo tieni premuto, più salti in alto.', n: 15, make: b => b.rock(-8, 2, 2), ok: (w, s) => w.p.x > (s.x1 - 5) * TL },
  { t: 'Salta sotto il blocco con la zampa e dagli una testata. Poi prendi la pallina infuocata.', n: 12, make: b => b.block(-6, 'fire'), ok: w => w.p.weapon === 'fire' },
  { t: 'Un gatto! Lancia la pallina con [SPARA].[MIRA]', n: 15, make: b => b.e('cat', -3), ok: w => w.did.kill >= 1 },
  { t: 'Questo, invece, battilo saltandogli in testa.', n: 15, make: b => b.e('cat', -3), ok: w => w.did.kill >= 2 },
  { t: 'Sali sulla piattaforma, poi premi [SCENDI] per scendere.', n: 13, make: b => b.plat(-8, 3, 4), ok: w => w.did.drop },
  { t: 'Prendi il dado e premi [DADO]: dopo 2 secondi esce un oggetto a caso.', n: 13, make: b => b.item('dice', -8), ok: w => w.did.dice && !w.p.rolling },
  { t: "Arriva l'aereo dei rifornimenti: prendi la cassa. Le crocchette danno +30 vita.", n: 16, go: w => { w.airT = 0.4; }, ok: w => w.did.crate },
  { t: "Corri fino alla bandiera: l'allenamento è finito!", n: 24, ok: (w, s) => w.p.x > (s.x1 - 9) * TL },
];
function buildTraining() {
  const b = new LevelBuilder('prateria', -1), S = []; for (const L of LESSONS) { const x0 = b.x; b.flat(L.n); if (L.make) L.make(b); S.push({ ...L, x0, x1: b.x }); b.gate = b.x; b.flat(1); }
  const W = b.x, grid = new Uint8Array(W * 15); for (const [k, v] of b.t) { const [x, y] = k.split(',').map(Number); if (y >= 0 && y < 15) grid[y * W + x] = v; } for (const s of S) for (let y = 0; y < b.base; y++) grid[y * W + s.x1] = s === S[S.length - 1] ? 6 : 5;
  return Object.assign(b, { W, grid, boss: null, lessons: S, robotX: 1e6, gate1: 1e6, bossCp: 1e6, gate2: 1e6, arena: 1e6, cp: 1e6, flag: S[S.length - 1].x1 - 8, info: { zone: 'prateria', name: 'ALLENAMENTO' } });
}
