// Schermata Tasti in un browser vero: node prove/tasti.js chromium | webkit
const { apri } = require('./browser'), eng = process.argv[2] || 'chromium';
(async () => {
  const { b, p, errori } = await apri(eng, () => { window.PADV = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.padOn = false; navigator.getGamepads = () => [padOn ? PADV : null]; });
  let bad = 0; const k = p.keyboard, m = p.mouse, w = async ms => { const t = await p.evaluate(() => GIOCO.t); await p.waitForFunction(t => GIOCO.t >= t, t + ms / 1000); };
  const T = async (n, f, want = true) => { const g = await p.evaluate(f); if (g !== want) bad++; console.log((g === want ? 'ok   ' : 'FAIL ') + n + (g === want ? '' : ' ' + JSON.stringify(g))); };
  const cella = async (r, x, pulsante = 'left') => { await m.click(x, 148 + r * 44, { button: pulsante }); await w(60); }, gioca = () => p.evaluate(() => { GIOCO.start(0); GIOCO.go('play'); const W = GIOCO.w; W.hurt = () => false; W.airT = 1e9; W.enemies = []; });
  await w(150); await m.click(200, 592); await w(80); await T('voce Tasti dal titolo', () => GIOCO.scr, 'keys');
  await cella(6, 480); await T('aspetta il tasto', () => GIOCO.asc); await k.press('j'); await T('Spara è su J', () => TASTI.fire[0], 'KeyJ');
  await k.press('ArrowDown'); await k.press('ArrowDown'); await k.press('Enter'); await k.press('Space'); await T('Dado prende Spazio', () => TASTI.dice[0], 'Space'); await T('Salta riceve E in cambio', () => TASTI.jump[0], 'KeyE');
  await cella(5, 480); await k.press('Escape'); await T('Esc annulla', () => GIOCO.scr + GIOCO.asc + TASTI.sprint[0], 'keysfalseShiftLeft');
  await cella(5, 480); await k.press('Control'); await T('Ctrl rifiutato', () => TASTI.sprint[0] + /browser/.test(GIOCO.msg), 'ShiftLefttrue'); await k.press('Escape');
  await cella(6, 880); await m.click(300, 400, { button: 'right' }); await w(60); await T('mouse: Spara col destro', () => TASTI.fire[2], 'Mouse2'); await T('mouse: Torcia col sinistro', () => TASTI.torch[2], 'Mouse0');
  await gioca(); await w(100); await p.evaluate(() => GIOCO.w.give('fire')); await k.press('j'); await w(60); await T('J spara', () => GIOCO.w.pshots.length, 1); await w(400); await k.press('x'); await w(40); await T('X non spara più', () => GIOCO.w.pshots.length <= 1); await k.down('e'); await w(120); await T('E salta', () => GIOCO.w.p.ground, false); await k.up('e'); await w(900);
  await m.click(900, 200, { button: 'right' }); await w(50); await T('clic destro mira e spara', () => GIOCO.w.pshots.some(s => s.vy < 0)); await T('i suggerimenti cambiano', () => tasti('[SPARA][SALTA]'), '[DESTRO][E]'); await k.press('Escape'); await w(60); await T('pausa', () => GIOCO.scr, 'pause'); await k.press('ArrowDown'); await k.press('ArrowDown'); await k.press('Enter'); await T('Tasti dalla pausa', () => GIOCO.scr, 'keys'); await w(120);
  await p.evaluate(() => { padOn = true; }); await cella(6, 1100); await p.evaluate(() => { PADV.buttons[5] = { pressed: true, value: 1 }; }); await w(80); await p.evaluate(() => { PADV.buttons[5] = { pressed: false, value: 0 }; }); await T('controller: Spara su RB', () => TASTI.fire[3].join() + TASTI.sprint[3].includes(5), '5false'); await k.press('Escape'); await T('torna in pausa', () => GIOCO.scr, 'pause');
  await p.reload(); await p.waitForFunction(() => window.GIOCO && GIOCO.scr === 'title', null, { timeout: 30000 }); await T('i tasti restano dopo la chiusura', () => TASTI.fire[0] + TASTI.jump[0], 'KeyJKeyE');
  await w(150); await m.click(200, 592); await w(80); await m.click(1140, 44); await w(60); await T('ripristina', () => JSON.stringify(TASTI) === JSON.stringify(BASE)); await k.press('Escape'); await T('Esc chiude', () => GIOCO.scr, 'title');
  console.log(`${eng}: ${bad} fallite, ${errori.length} errori di pagina`, errori.slice(0, 3).join(' | ')); await b.close(); process.exit(bad || errori.length ? 1 : 0);
})();
