// Misura la difficoltà con un giocatore automatico: node prove/difficolta.js [partite] [ritardo] [sviste] [livello]
const fs = require('fs'), vm = require('vm'), path = require('path'), { fork } = require('child_process'), S = process.argv.slice(2).map(Number), [N = 40, rit = 0.25, svi = 0.12, solo] = S;
if (solo === undefined) { console.log(`giocatore: riflessi ${rit} s, sviste ${Math.round(svi * 100)}%, ${N} partite\nliv  finito  vite perse: livello  robot  boss   boss al primo colpo di vite   durata boss`); let k = 0; const go = () => { if (k < 6) fork(__filename, [N, rit, svi, k++]).on('close', go); }; go(); go(); go(); go(); }
else {
  const cfg = process.env.CONFIG || path.join(__dirname, '../sorgenti/config.js'), src = [cfg, ...['livelli', 'mondo', 'boss'].map(f => path.join(__dirname, '../sorgenti', f + '.js'))].map(f => fs.readFileSync(f, 'utf8')).join('\n'), G = vm.runInNewContext(src + '\n;({CFG,World,NOINPUT,TL})', { Math, console }), gioca = require('./giocatore')(G);
  let fin = 0, tb = 0, nb = 0, senza = 0; const persi = [0, 0, 0], perche = {};
  for (let i = 0; i < N; i++) {
    const w = new G.World(solo), mano = gioca(w, rit, svi); let t = 0, b0 = 0, m0 = 0; const h = w.hurt.bind(w), d = w.die.bind(w); w.hurt = (x, o) => { const r = h(x, o); if (r && x) { const k = (o && o.force ? 'buco ' : w.boss ? 'boss ' : '') + x; perche[k] = (perche[k] || 0) + 1; } return r; };
    w.die = () => { if (w.state === 'play') { const q = w.inArena ? 2 : w.p.x > (w.L.robotX - 4) * G.TL ? 1 : 0; persi[q]++; if (q === 2) m0++; w.lives = 99; } d(); };
    while (w.state !== 'complete' && t < 700) { if (w.boss) b0 += 1 / 60; w.step(1 / 60, mano()); w.events.length = 0; t += 1 / 60; }
    if (w.state === 'complete') { fin++; tb += b0; nb++; if (!m0) senza++; } else if (process.env.DOVE) console.log(`   fermo: livello ${solo + 1}, casella ${Math.round(w.p.x / G.TL)} di ${w.W}, boss ${w.boss && w.boss.hp + ' ' + w.boss.st}, robot ${w.enemies.filter(e => e.type === 'robot').map(e => e.hp)}`);
  }
  const f = q => (persi[q] / N).toFixed(1).padStart(7); console.log(`${solo + 1}   ${String(Math.round(fin / N * 100)).padStart(4)}%          ${f(0)}${f(1)}${f(2)}      ${String(Math.round(senza / N * 100)).padStart(4)}%                ${nb ? Math.round(tb / nb) : '-'} s   colpi: ${Object.entries(perche).map(([k, v]) => `${k}×${(v / N).toFixed(1)}`).join(' ')}`);
}
