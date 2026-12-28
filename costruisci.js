// Unisce i sorgenti in una sola pagina che funziona anche senza rete: node costruisci.js
// Il risultato va in dist/, insieme ai file fissi di sito/ (icona e anteprima per i link condivisi).
const fs = require('fs'), path = require('path'), d = path.join(__dirname, 'sorgenti');
const js = ['config', 'tasti', 'livelli', 'mondo', 'boss', 'disegni', 'personaggi', 'sfondi', 'interfaccia', 'audio', 'scena', 'gioco'].map(f => fs.readFileSync(path.join(d, f + '.js'), 'utf8')).join('\n');
const font = fs.readFileSync(path.join(d, 'font/Jost-variabile.ttf')).toString('base64'), ofl = fs.readFileSync(path.join(d, 'font/OFL.txt'), 'utf8').replace(/--/g, '- -');
const out = path.join(__dirname, 'dist'); fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'sito'), out, { recursive: true });
const DESC = 'Un cane. Sei livelli. Troppi gatti. Gioco di piattaforme a fumetti, si gioca nel browser.', URL_SITO = process.env.URL_SITO || '';
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Super Scott</title>
<meta name="description" content="${DESC}"><meta name="theme-color" content="#14101c"><link rel="icon" href="icona.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:title" content="Super Scott"><meta property="og:description" content="${DESC}">${URL_SITO ? `<meta property="og:url" content="${URL_SITO}"><meta property="og:image" content="${URL_SITO}anteprima.jpg"><meta name="twitter:card" content="summary_large_image">` : ''}
<!-- Carattere Jost* incorporato, licenza:
${ofl}
-->
<style>@font-face{font-family:Jost;font-weight:100 900;src:url(data:font/ttf;base64,${font}) format('truetype')}html,body{margin:0;height:100%;background:#14101c;overflow:hidden}body{display:flex;align-items:center;justify-content:center}#quadro{position:relative}canvas{display:block;touch-action:none}#grana{position:absolute;inset:0;pointer-events:none}</style></head>
<body><div id="quadro"><canvas id="gioco" role="img" aria-label="Super Scott, gioco di piattaforme"></canvas><div id="grana"></div></div><script>
${js}
</script></body></html>
`);
console.log('dist/index.html pronto');
