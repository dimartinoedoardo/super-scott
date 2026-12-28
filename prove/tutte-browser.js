// Lancia insieme tutte le prove nel browser: node prove/tutte-browser.js
const { spawn } = require('child_process'), path = require('path');
const L = [['ingombri'], ['comandi', 'chromium'], ['comandi', 'webkit'], ['percorso', 'menu'], ['percorso', 'trama'], ['percorso', 'altro']]; let n = L.length, bad = 0;
for (const [f, ...a] of L) { let out = ''; const p = spawn(process.execPath, [path.join(__dirname, f + '.js'), ...a]); p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (out += d)); p.on('close', code => { if (code) bad++; console.log(`== ${[f, ...a].join(' ')}: ${code ? 'FALLITA' : 'ok'}\n${out.split('\n').filter(l => l && !l.startsWith('ok ')).join('\n')}`); if (!--n) process.exit(bad ? 1 : 0); }); }
