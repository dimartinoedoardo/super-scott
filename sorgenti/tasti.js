// Tasti personalizzabili. Ogni azione ha quattro caselle: tasto, tasto alternativo, mouse, controller (elenco di pulsanti).
const AZ = [['l', 'Sinistra'], ['r', 'Destra'], ['u', 'Su, salta'], ['d', 'Giù, scendi'], ['jump', 'Salta'], ['sprint', 'Sprint'], ['fire', 'Spara'], ['torch', 'Torcia'], ['dice', 'Dado'], ['pause', 'Pausa'], ['full', 'Tutto schermo'], ['audio', 'Audio']];
const BASE = {
  l: ['KeyA', 'ArrowLeft', '', [14]], r: ['KeyD', 'ArrowRight', '', [15]], u: ['KeyW', 'ArrowUp', '', [12]], d: ['KeyS', 'ArrowDown', '', [13]], jump: ['Space', 'KeyZ', '', [0]], sprint: ['ShiftLeft', 'ShiftRight', '', [6, 4, 5, 10]],
  fire: ['KeyX', '', 'Mouse0', [2, 7]], torch: ['KeyQ', 'KeyF', 'Mouse2', [1]], dice: ['KeyE', '', '', [3]], pause: ['KeyP', '', '', [9]], full: ['KeyT', '', '', []], audio: ['KeyM', '', '', []],
};
const copiaTasti = t => JSON.parse(JSON.stringify(t));
let TASTI = copiaTasti(BASE), LETTERE = {}; // LETTERE = scritta vera dei tasti scelti, che cambia con la lingua della tastiera
const NOMITASTI = { Space: 'SPAZIO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', Enter: 'INVIO', NumpadEnter: 'INVIO', Tab: 'TAB', Backspace: 'CANC', Delete: 'CANC', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Mouse0: 'CLIC', Mouse1: 'ROTELLA', Mouse2: 'DESTRO', Mouse3: 'LATO\u00a01', Mouse4: 'LATO\u00a02', Home: 'HOME', End: 'FINE', PageUp: 'PAG\u00a0SU', PageDown: 'PAG\u00a0GIÙ', Insert: 'INS' };
const NOMIPAD = ['(A)', '(B)', '(X)', '(Y)', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'START', 'L3', 'R3', '↑', '↓', '←', '→', 'HOME'];
const nomeTasto = k => NOMITASTI[k] || LETTERE[k] || (/^Key[A-Z]$/.test(k) ? k[3] : /^Digit\d$/.test(k) ? k[5] : /^Numpad\d$/.test(k) ? 'NUM\u00a0' + k[6] : k.replace(/^Numpad/, 'NUM\u00a0').toUpperCase().slice(0, 9)), nomePad = i => NOMIPAD[i] || 'P' + (i + 1);
const azioneDi = k => { for (const a in TASTI) if (TASTI[a].slice(0, 3).includes(k)) return a; return ''; }, nomeAzione = a => AZ.find(q => q[0] === a)[1];
const casellaFissa = (a, col) => col === 3 && ['l', 'r', 'u', 'd', 'full'].includes(a); // la levetta muove sempre Scott; lo schermo intero il browser non lo concede al controller
const tastoVietato = k => /^(Escape|Meta|Control|Alt|CapsLock|Fn|F\d+$|OS|ContextMenu|Lang|Convert|NonConvert|Media|Audio|Browser)/.test(k) || !k;
function scriviTasto(a, col, k, lettera) { // assegna un tasto; se è già di un'altra azione, le due se lo scambiano. Restituisce il messaggio per il giocatore
  if (casellaFissa(a, col)) return 'Questa casella non si cambia.';
  if (col < 2 && tastoVietato(k)) return 'Questo tasto serve al browser: scegline un altro.';
  const T = TASTI, vuota = v => (Array.isArray(v) ? !v.length : !v), vivi = q => (col === 3 ? T[q][3].length : T[q].slice(0, 3).filter(Boolean).length), nome = col === 3 ? nomePad(k) : nomeTasto(k); let msg = '';
  const dove = q => (col === 3 ? (T[q][3].includes(k) ? 3 : -1) : T[q].slice(0, 3).indexOf(k)), altra = Object.keys(T).find(q => q !== a && dove(q) >= 0), vecchio = copiaTasti(T[a][col]);
  if (altra) {
    const c = dove(altra); if (col === 3 && T[altra][3].length > 1) T[altra][3] = T[altra][3].filter(i => i !== k); else { if (vuota(vecchio) && vivi(altra) === 1) return `${nome} è l'unico tasto di ${nomeAzione(altra)}: cambia prima quello.`; T[altra][c] = vecchio; }
    msg = `Era di ${nomeAzione(altra)}: ora è di ${nomeAzione(a)}.`;
  } else if (col < 2 && T[a][1 - col] === k) T[a][1 - col] = vecchio;
  T[a][col] = col === 3 ? [k] : k; if (lettera && lettera.trim().length === 1) LETTERE[k] = lettera.toUpperCase().replace(']', '}').replace('[', '{'); return msg || `${nomeAzione(a)}: fatto.`;
}
function svuotaTasto(a, col) {
  if (casellaFissa(a, col)) return 'Questa casella non si cambia.'; const T = TASTI[a]; if (col === 3 ? !T[3].length : !T[col]) return '';
  if (col < 3 && T.slice(0, 3).filter(Boolean).length === 1) return `${nomeAzione(a)} deve avere almeno un tasto.`; T[col] = col === 3 ? [] : ''; return `${nomeAzione(a)}: casella vuota.`;
}
const tastiBase = () => { TASTI = copiaTasti(BASE); LETTERE = {}; };
function leggiTasti(s) { // dati salvati: si accettano solo se completi e senza doppioni
  try { const d = JSON.parse(s), visti = new Set(); for (const a in BASE) { const v = d.t[a]; if (!Array.isArray(v) || v.length !== 4 || !Array.isArray(v[3]) || !v.slice(0, 3).some(Boolean)) return false; for (const k of [...v.slice(0, 3).filter(Boolean), ...v[3]]) { if (typeof k !== (v[3].includes(k) ? 'number' : 'string') || visti.has(k)) return false; visti.add(k); } } TASTI = Object.fromEntries(Object.keys(BASE).map(a => [a, d.t[a]])); LETTERE = {}; for (const k in d.l || {}) if (typeof d.l[k] === 'string' && d.l[k].length === 1) LETTERE[k] = d.l[k]; return true; } catch (e) { return false; }
}
const salvaTasti = () => JSON.stringify({ t: TASTI, l: LETTERE });
