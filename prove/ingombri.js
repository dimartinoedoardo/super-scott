// Controllo degli ingombri: nessun testo fuori schermo, sovrapposto o che esce dal suo pannello.
const { playwright: { chromium }, PAGINA } = require('./browser');
(async () => {
  const b = await chromium.launch(), run = async (job, size) => {
    const p = await b.newPage({ viewport: size || { width: 1280, height: 720 } }), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto(PAGINA); await p.waitForFunction(() => window.GIOCO && GIOCO.scr === 'title');
    const r = await p.evaluate(job => {
      const G = GIOCO, bad = new Map(); let n = 0; G.freeze = 1; G.hold = 1; G.open = 6; G.audit = true;
      const cut = (a, b, m) => a.x0 < b.x1 - m && a.x1 > b.x0 + m && a.y0 < b.y1 - m && a.y1 > b.y0 + m, inside = (a, b, m) => a.x0 >= b.x0 + m && a.x1 <= b.x1 - m && a.y0 >= b.y0 + m && a.y1 <= b.y1 - m;
      const MODI = [{ pad: false, frecce: false, mouse: true }, { pad: false, frecce: true, mouse: false }, { pad: true, frecce: false, mouse: true }], tutti = job === 'menu' || job === '-1';
      const look = tag => { if (!tutti) return una(tag, MODI[n % 3]); for (const m of MODI) una(tag, m); }; // tastiera e mouse, frecce, controller
      const una = (tag, modo) => { Object.assign(G.USO, modo); G.draw(); n++; const L = G.audit, T = L.filter(q => q.k !== 'pannello'), P = L.filter(q => q.k === 'pannello'), say = s => { if (!bad.has(s)) bad.set(s, tag); };
        T.forEach((t, i) => { if (t.y1 > 0 && t.y0 < 720 && G.scr !== 'credits' && (t.x0 < 15 || t.x1 > 1265 || t.y0 < 11 || t.y1 > 709)) say(`fuori margine: «${t.s}» ${[t.x0, t.y0, t.x1, t.y1].map(Math.round)}`); T.slice(i + 1).forEach(u => { if (cut(t, u, 1)) say(`sovrapposti: «${t.s}» e «${u.s}»`); }); P.forEach(p => { if (cut(t, p, 1) && !inside(t, p, 5)) say(`esce dal pannello «${p.s}»: «${t.s}» ${[t.x0 - p.x0, t.y0 - p.y0, p.x1 - t.x1, p.y1 - t.y1].map(Math.round)}`); }); });
        P.forEach((p, i) => P.slice(i + 1).forEach(q => { if (cut(p, q, 1) && !inside(p, q, 0) && !inside(q, p, 0)) say(`pannelli sovrapposti: «${p.s}» e «${q.s}»`); })); };
      const ALL = ['fire', 'armor', 'wind', 'red', 'purple', 'glasses', 'star', 'torch', 'dice'];
      if (job === 'menu') {
        const menu = (s, k) => { for (let i = 0; i < k; i++) { G.go(s); G.st = 5; G.m = i; look(s + i); } }; menu('title', 6); for (let r = 0; r < 13; r++) for (let q = 0; q < 4; q++) for (const a of [false, true]) { G.go('keys'); G.kr = r; G.kc = q; G.asc = a && r < 12; G.msg = ''; look(`tasti ${r} ${q}`); } G.go('map'); for (let o = 1; o < 7; o++) for (let i = 0; i < o; i++) { G.open = o; G.sel = i; look('mappa ' + o + i); }
        for (let i = 0; i < 6; i++) { G.start(i); G.st = 5; look('cartello ' + (i + 1)); } for (let i = 0; i < G.PAGES.length; i++) { G.manual('title'); G.pg = i; look('manuale ' + (i + 1)); } G.go('end'); G.st = 5; look('finale'); G.go('credits'); for (let s = 0; s < G.ROLL + 4; s += 0.5) { G.st = s; look('crediti ' + s); }
        for (const i of [-1, 0, 5]) { G.start(i); G.w.t = 4000; G.w.lives = 3; menu('pause', 6); menu('over', 2); menu('done', 2 + (i < 0)); }
      } else { const i = +job; G.start(i); G.go('play'); const w = G.w; w.airT = 1e9; w.hurt = () => false;
        if (i < 0) { w.L.lessons.forEach((s, k) => { w.lesson = k; w.p.x = (s.x0 + 3) * TL; w.cam = Math.max(0, w.p.x - 500); G.t += 1; for (const q of ALL) w.give(q); look('prova ' + (k + 1)); G.t += 1; look('prova ' + (k + 1)); }); }
        else { for (let c = 3; c < w.L.gate1 - 2; c += 4) { w.p.x = c * TL; w.p.y = 200; w.p.vy = 0; w.cam = Math.max(0, w.p.x - 500); if (c % 3 === 0) for (const q of ALL) w.give(q); w.p.dice = w.p.torches = 12; w.step(1 / 60, NOINPUT); G.t += 0.5; look('colonna ' + c); G.t += 0.5; look('colonna ' + c); }
          w.gateOpen = true; w.setGate(w.L.gate1, 0); w.p.x = (w.L.arena + 4) * TL; for (let k = 0; k < 400; k++) { w.p.inv = 9; w.p.hp = 100; w.state = 'play'; w.step(1 / 15, NOINPUT); G.t += 1 / 15; if (k % 4 === 0) look('boss ' + (w.boss ? w.boss.st : '')); } } }
      return { n, bad: [...bad].map(([s, t]) => `${t}: ${s}`) };
    }, job); await p.close(); return { job, ...r, err };
  };
  const R = await Promise.all(['menu', '-1', '0', '1', '2', '3', '4', '5'].map(j => run(j))); let k = 0; for (const r of R) { k += r.bad.length + r.err.length; console.log(`${r.job}: ${r.n} schermate, ${r.bad.length} difetti`); [...r.bad.slice(0, 14), ...r.err].forEach(s => console.log('   ' + s)); } await b.close(); process.exit(k ? 1 : 0);
})();
