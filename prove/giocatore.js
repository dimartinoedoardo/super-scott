// Giocatore automatico: gioca come una persona, con riflessi in ritardo e qualche errore. Serve a misurare la difficoltà.
module.exports = G => {
  const { CFG, TL } = G, DT = 1 / 60, cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  // ritardo in secondi fra ciò che accade e ciò che il giocatore vede; svista = quota di pericoli non visti
  return (w, ritardo = 0.25, svista = 0.12) => {
    const storia = [], S = { hold: 0, visti: new Map() }, p = w.p, L = w.L, A = L.arena * TL, base = L.base * TL;
    const vede = o => { if (!S.visti.has(o)) S.visti.set(o, Math.random() >= svista); return S.visti.get(o); };
    const salta = inp => { if (p.ground && S.hold <= 0) { inp.jumpP = 1; S.hold = 0.45; } }, verso = (inp, x, m = 14) => { const d = x - cx(p); inp.l = d < -m ? 1 : 0; inp.r = d > m ? 1 : 0; return Math.abs(d); };
    const salta_su = (inp, b, v = 0) => { const d = verso(inp, b.x + b.w / 2 + v * 0.3), a = 165; if (p.y + p.h < b.y) { verso(inp, b.x + b.w / 2 + v * 0.12, 8); return; } if (d < 95 && p.ground) { inp.l = cx(p) < b.x + b.w / 2 ? 1 : 0; inp.r = 1 - inp.l; } else if (d < a + Math.abs(v) * 0.25 && p.ground) salta(inp); if (p.ground && p.y < base - 100) inp.d = 1; };
    const nuota = (inp, x, y, m = 16) => { verso(inp, x, m); const d = y - cy(p); inp.u = d < -m ? 1 : 0; inp.d = d > m ? 1 : 0; };
    const boss = (inp, b, shots, warns) => {
      const m = (b.x + b.w / 2) < A + 13.5 * TL ? 1 : -1, tired = b.st === 'tired'; inp.sprint = p.st > 2;
      if (w.water) {
        const z = warns.find(q => q.k === 'zone' && vede(q.o)), sub = shots.filter(s => s.type === 'sub'); inp.sprint = 1;
        if (tired) { const d = Math.abs(cx(b) - cx(p)); if (d > 90) nuota(inp, cx(b), b.y - 70); else { verso(inp, cx(b)); inp.d = p.y + p.h < b.y + 60 ? 1 : 0; inp.u = 1 - inp.d; } return; }
        if (z) { if (z.w > 1000) { const su = z.y + z.h / 2 > 6.5 * TL; nuota(inp, A + 13.5 * TL, su ? z.y - 60 : z.y + z.h + 60); } else { const su = cy(p) < z.y + z.h / 2 ? z.y > 130 : z.y + z.h > 10.5 * TL; inp[su ? 'u' : 'd'] = 1; const v = cx(p) - z.x - z.w / 2; inp[v > 0 ? 'r' : 'l'] = 1; } return; }
        const s = sub.sort((q, r) => Math.abs(q.x - cx(p)) - Math.abs(r.x - cx(p)))[0]; if (s) nuota(inp, s.x - Math.sign(s.vx) * 110, s.y + (s.y > 6 * TL ? -80 : 80)); else nuota(inp, A + 13.5 * TL, 6 * TL, 60); return;
      }
      const bolt = warns.find(q => q.k === 'bolt' && !q.fired && Math.abs(q.x - cx(p)) < 80 && vede(q.o)), rock = warns.find(q => q.k === 'mark' && Math.abs(q.x - cx(p)) < 90 && vede(q.o));
      const via = x => { const d = cx(p) - x || 1; const muro = cx(p) < A + 90 ? 1 : cx(p) > A + 26 * TL ? -1 : 0, s = muro || Math.sign(d); inp.l = s < 0 ? 1 : 0; inp.r = s > 0 ? 1 : 0; };
      if (tired) return salta_su(inp, b); if (bolt && b.st !== 'car') return via(bolt.x);
      const gatto = w.enemies.find(e => e.summoned && Math.abs(cx(e) - cx(p)) < 170 && vede(e)); if (gatto) return salta_su(inp, gatto, gatto.vx);
      if (w.idx === 0) { const s = shots.filter(q => q.type === 'bowl' && !q.back).sort((q, r) => Math.abs(q.x - cx(p)) - Math.abs(r.x - cx(p)))[0]; if (s) { s.x += s.vx * ritardo * 0.8; /* una palla che rotola si anticipa a occhio */ const d = Math.abs(s.x - cx(p)); if (p.ground) { if (d < 185 && vede(s.o)) salta(inp); } else verso(inp, s.x + s.vx * 0.22, 10); } else verso(inp, A + 13.5 * TL, 60); return; }
      if (w.idx === 1) { if (b.st === 'su') return salta_su(inp, b); if (rock) return via(rock.x); if (b.st === 'trema') { const x = b.x + b.w / 2, s = cx(p) < x ? -1 : 1; return void verso(inp, x + s * 150, 12); } return void verso(inp, A + 13.5 * TL, 60); }
      if (w.idx === 3) { const v = b.st === 'car' && b.t > 0.95 ? b.vx || 0 : 0; if (Math.abs(cx(b) - cx(p)) < 700 || v) { if (v) { if (p.ground) { if (Math.abs(cx(b) - cx(p)) < 175 + Math.abs(v) * 0.17 && vede(b.o.giro)) salta(inp); } else verso(inp, cx(b) + v * (ritardo + 0.08), 8); } else salta_su(inp, b); } else verso(inp, A + 13.5 * TL, 60); return; }
      const torcia = w.items.find(i => i.type === 'torch' && i.x > A), arriva = b.st === 'drill' && Math.abs(cx(b) - cx(p)) < 230 && Math.sign(cx(p) - cx(b)) === b.dir && b.t > 1.2; if (arriva && p.ground && vede(b.o.giro)) salta(inp);
      if (p.torches && Math.abs(cx(b) - cx(p)) < 700) { inp.torchP = 1; return; } const terra = shots.find(s => s.type === 'dirt' && s.vy > 0 && Math.abs(s.x - cx(p)) < 150 && vede(s.o)); if (terra && p.ground) return via(terra.x + terra.vx * 0.3); if (torcia) { const d = verso(inp, torcia.x + 20); if (d < 60 && p.y > 9 * TL) salta(inp); } else verso(inp, A + 13.5 * TL, 60);
    };
    return () => {
      const c = q => ({ ...q, o: q }), b = w.boss && { ...c(w.boss), vx: w.boss.corre ? w.boss.dir * 430 : 0 }; storia.push({ b, s: w.shots.map(c), z: w.warns.map(c), e: w.enemies.filter(e => Math.abs(e.x - p.x) < 900).map(c) }); if (storia.length > ritardo / DT + 1) storia.shift(); const V = storia[0], inp = { ...G.NOINPUT }; S.hold -= DT;
      const robot = w.enemies.find(e => e.type === 'robot');
      if (w.boss && V.b) boss(inp, V.b, V.s, V.z.filter(q => q.o.t < q.o.life));
      else if (robot && p.x > (L.robotX - 1) * TL) {
        const r = (V.e.find(e => e.o === robot) || robot), d = Math.abs(cx(r) - cx(p)), f = V.s.find(s => s.type === 'fire' && Math.hypot(s.x - cx(p), s.y - cy(p)) < 260 && vede(s.o));
        if (robot.shield <= 0) { if (w.water) { if (d > 80) nuota(inp, cx(r), r.y - 70); else { verso(inp, cx(r)); inp.d = 1; } } else salta_su(inp, r, r.vx); } else if (f) { const s = p.x > (L.robotX + 1) * TL && Math.sign(f.vx) < 0 ? 1 : -1; inp[s > 0 ? 'r' : 'l'] = 1; inp.sprint = 1; } else if (d < 300) inp[cx(r) > cx(p) ? 'l' : 'r'] = 1; if (w.water && robot.shield > 0) inp.u = p.y > 200 ? 1 : 0;
      } else {
        inp.r = 1; const ahead = p.x + p.w + 10;
        const n = V.e.filter(e => !['dog', 'robot'].includes(e.type) && !['buried', 'hide', 'under', 'dig'].includes(e.st) && cx(e) > cx(p) - 90 && Math.abs(cx(e) - cx(p)) < 330 && vede(e.o)).sort((q, r) => Math.abs(cx(q) - cx(p)) - Math.abs(cx(r) - cx(p)))[0], colpo = V.s.find(s => Math.hypot(s.x - cx(p), s.y - cy(p)) < 210 && vede(s.o));
        if (w.water) {
          const muro = [0.2, 0.8].some(k => w.solidAt(ahead + 6, p.y + p.h * k)); if (muro || S.m > 0) { if (muro) S.m = 0.15; S.m -= DT; const C = Math.floor((ahead + 6) / TL); let q = 0, bd = 1e9; for (let y = 1; y < 12; y++) if ([0, 1].every(i => !w.solidT(w.tile(C + i, y)) && !w.solidT(w.tile(C + i, y + 1)))) { const d = Math.abs((y + 1) * TL - cy(p)); if (d < bd) { bd = d; q = (y + 1) * TL; } } inp[q > cy(p) ? 'd' : 'u'] = 1; }
          else if (colpo) inp[colpo.y > cy(p) ? 'u' : 'd'] = 1; else if (n) { if (n.type === 'shark') { const d = cy(n) - cy(p); if (Math.abs(d) > 25) inp[d > 0 ? 'd' : 'u'] = 1; } else inp[cy(n) > 6 * TL ? 'u' : 'd'] = 1; }
        } else {
          const muro = w.solidAt(ahead, p.y + p.h - 8), buco = !w.solidAt(ahead + 4, p.y + p.h + 8) && w.groundBelow(ahead + 4, p.y) >= CFG.VH; let g = 0; while (buco && w.groundBelow(ahead + g * 24, p.y - 200) >= CFG.VH && g < 30) g++;
          inp.sprint = buco || S.corri > 0 || w.groundBelow(ahead + 150, p.y - 200) >= CFG.VH ? 1 : 0; S.corri = buco ? 0.8 : (S.corri || 0) - DT; let fermo = false; const vuoto = p.ground && w.groundBelow(ahead + 190, p.y - 200) >= CFG.VH; // niente salti sui nemici a un passo da un buco
          if (buco && p.ground && !p.onMover && g * 24 > 200) { const m = w.movers.find(q => q.x + q.w > p.x + p.w && q.x < p.x + 420); if (m) fermo = m.x - (p.x + p.w) > 90 || m.y < p.y - 90; }
          if (p.onMover && buco) { fermo = g * 24 > 215; if (p.x + p.w < p.onMover.x + p.onMover.w - 6) { fermo = false; inp.sprint = 0; } }
          if (fermo) { inp.r = 0; inp.sprint = 0; } else if (muro || buco) salta(inp);
          else if (n && Math.abs(cx(n) - cx(p)) < 170 && !vuoto) { if (n.type === 'moleT') { if (p.torches && p.torch <= 0) inp.torchP = 1; else if (p.torch > 0) salta_su(inp, n); } else salta(inp); } else if (colpo && !vuoto) salta(inp);
          if (!p.ground && n && p.vy > 0 && !buco && n.type !== 'moleT') verso(inp, cx(n) + (n.vx || 0) * 0.2, 10);
        }
      }
      if (S.hold > 0) inp.jump = 1; return inp;
    };
  };
};
