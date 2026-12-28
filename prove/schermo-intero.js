// Schermo intero dal menu e col tasto T: node prove/schermo-intero.js chromium | webkit
const { apri } = require('./browser'), eng = process.argv[2] || 'chromium';
(async () => {
  const { b, p, errori } = await apri(eng); let bad = 0; const k = p.keyboard, w = ms => p.waitForTimeout(ms), on = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const T = async (n, f, want) => { let g; for (let i = 0; i < 20; i++) { g = await p.evaluate(f); if (g === want) break; await w(150); } if (g !== want) bad++; console.log((g === want ? 'ok   ' : 'FAIL ') + n + (g === want ? '' : ' ' + JSON.stringify(g) + ' ' + JSON.stringify(await p.evaluate(() => ({ errore: GIOCO.FS.errore, richiesta: Math.round(GIOCO.FS.t), ora: Math.round(performance.now()), fuoco: document.hasFocus(), scr: GIOCO.scr }))))); };
  for (let i = 0; i < 4 && !(await p.evaluate(on)); i++) { await k.press('t'); await w(1500); } /* il browser lo concede solo entro pochi secondi dal tasto: se il computer è carico, si ripreme */ await T('T dal titolo apre', on, true); await T('il gioco riempie lo schermo', () => { const r = document.getElementById('gioco').getBoundingClientRect(); return Math.abs(r.width - innerWidth) < 2 || Math.abs(r.height - innerHeight) < 2; }, true); await w(1100); await k.press('t'); await T('T chiude', on, false);
  await w(200); await p.mouse.click(200, 632); await T('clic sulla voce del menu apre', on, true); await p.evaluate(() => { GIOCO.start(0); GIOCO.go('play'); GIOCO.w.hurt = () => false; }); await w(1200); await T('il gioco continua', () => GIOCO.scr, 'play');
  await p.evaluate(() => (document.exitFullscreen || document.webkitExitFullscreen).call(document)); await T('uscita col browser: chiuso', on, false); await T('uscita col browser: pausa', () => GIOCO.scr, 'pause');
  await w(600); for (let i = 0; i < 3; i++) await k.press('ArrowDown'); await k.press('Enter'); await T('voce nella pausa apre', on, true); await T('resta in pausa', () => GIOCO.scr, 'pause');
  console.log(`${eng}: ${bad} fallite, ${errori.length} errori di pagina`, errori.slice(0, 3).join(' | ')); await b.close(); process.exit(bad || errori.length ? 1 : 0);
})();
