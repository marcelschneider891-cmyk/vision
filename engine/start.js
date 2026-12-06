// Startlader: Sorgt dafür, dass man immer Visions neuesten Stand sieht, und lädt die Seite neu,
// sobald er etwas Neues gemacht hat.
//
// Warum: Handy-Browser und GitHub Pages halten Dateien eine Weile im Zwischenspeicher.
// Darum hängen wir an jede Datei einen frischen Zeitstempel (?v=…). So kommt sie immer frisch an.
// Dafür braucht es keine GitHub-API und damit auch kein Anfrage-Limit.
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md und scripts/pruefen.mjs).

const V = Date.now();
const basis = new URL('../', import.meta.url).href;
window.VISION_V = V;
window.VISION_BASIS = basis;
window.VISION_SHA = null;

const stil = document.createElement('link');
stil.rel = 'stylesheet';
stil.href = `${basis}engine/stil.css?v=${V}`;
document.head.append(stil);

await import(`./main.js?v=${V}`);

// ---------- Selbst aktualisieren ----------
// Vision ändert bei jedem Aufwachen mindestens seinen Zustand. Ändert sich eine dieser Dateien, ist etwas Neues da.
const BEOBACHTET = ['vision/zustand.json', 'world/welt.json', 'werke/werke.json', 'projekte/projekte.json'];

async function fingerabdruck() {
  const texte = await Promise.all(BEOBACHTET.map(async (pfad) => {
    const r = await fetch(`${basis}${pfad}?v=${Date.now()}`, { cache: 'no-store' });
    return r.ok ? r.text() : '';
  }));
  return texte.join('\u0000');
}

function beschaeftigt() {
  return Boolean(
    document.querySelector('#panel:not([hidden]), #betrachter:not([hidden])') ||
    document.body.dataset.ton === 'an'
  );
}

let hinweis = null;
function zeigeHinweis() {
  if (hinweis) return;
  hinweis = document.createElement('button');
  hinweis.className = 'neu-hinweis';
  hinweis.textContent = 'Vision hat etwas Neues gemacht · antippen';
  hinweis.addEventListener('click', () => location.reload());
  document.body.append(hinweis);
}

let neuDa = false;
function vielleichtNeuLaden() {
  if (!neuDa || document.hidden) return; // versteckt: beim nächsten Hinschauen
  if (beschaeftigt()) zeigeHinweis();
  else location.reload();
}

let stand = null;
try { stand = await fingerabdruck(); } catch { /* nächstes Mal */ }
setInterval(async () => {
  try {
    const neu = await fingerabdruck();
    if (stand === null) { stand = neu; return; }
    if (neu !== stand) { neuDa = true; vielleichtNeuLaden(); }
  } catch { /* nächstes Mal */ }
}, 60 * 1000);
document.addEventListener('visibilitychange', vielleichtNeuLaden);
