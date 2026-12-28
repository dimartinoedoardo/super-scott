// Lancia insieme tutte le prove nel browser: node prove/tutte-browser.js
const { spawn } = require('child_process'), path = require('path');
const L = [['ingombri'], ['comandi', 'chromium'], ['comandi', 'webkit'], ['tasti', 'chromium'], ['tasti', 'webkit'], ['schermo-intero', 'chromium'], ['schermo-intero', 'webkit'], ['percorso', 'menu'], ['percorso', 'trama'], ['percorso', 'altro']]; let vive = 0, bad = 0;
// cinque alla volta: di più rallentano il computer e falsano i tempi
const avanti = () => { while (vive < 5 && L.length) { const [f, ...a] = L.shift(); let out = ''; vive++; const p = spawn(process.execPath, [path.join(__dirname, f + '.js'), ...a]); p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (out += d)); p.on('close', code => { vive--; if (code) bad++; console.log(`== ${[f, ...a].join(' ')}: ${code ? 'FALLITA' : 'ok'}\n${out.split('\n').filter(l => l && !l.startsWith('ok ')).join('\n')}`); if (!vive && !L.length) process.exit(bad ? 1 : 0); avanti(); }); } };
avanti();
