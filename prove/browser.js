// Apre il gioco costruito in un browser vero. Usa Playwright: npm install, poi npx playwright install chromium webkit
const path = require('path'), playwright = require(process.env.PLAYWRIGHT || 'playwright');
const PAGINA = process.env.PAGINA || 'file://' + encodeURI(path.join(__dirname, '../dist/index.html')); // PAGINA=https://... prova il sito pubblicato
async function apri(motore = 'chromium', prima) {
  const b = await playwright[motore].launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errori = []; p.on('pageerror', e => errori.push(e.message)); if (prima) await p.addInitScript(prima);
  await p.goto('about:blank'); await p.goto(PAGINA); await p.waitForFunction(() => window.GIOCO && GIOCO.scr === 'title', null, { timeout: 30000 }); return { b, p, errori };
}
module.exports = { playwright, PAGINA, apri };
