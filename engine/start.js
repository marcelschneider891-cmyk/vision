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
// Alle 20 Sekunden fragen wir GitHub Pages nur nach dem „Fingerabdruck“ (ETag) einiger Dateien. Das ist winzig.
// Ändern sich Visions Daten, wird die Welt sofort neu aufgebaut, ohne die Seite neu zu laden.
// Ändert sich die Technik (engine/…), muss die Seite neu geladen werden.
const DATEN = ['vision/zustand.json', 'world/welt.json', 'werke/werke.json', 'projekte/projekte.json', 'vision/tagebuch.json', 'vision/wunschliste.md'];
const TECHNIK = ['index.html', 'engine/main.js', 'engine/rabe.js', 'engine/musik.js', 'engine/stil.css', 'engine/chat.js', 'engine/einstellungen.js', 'engine/werkstoffe.js', 'engine/gottmodus.js'];

async function abdruck(pfade) {
  const teile = await Promise.all(pfade.map(async (pfad) => {
    const r = await fetch(`${basis}${pfad}?v=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    return `${pfad}:${r.status}:${r.headers.get('ETag') ?? r.headers.get('Last-Modified') ?? r.headers.get('Content-Length')}`;
  }));
  return teile.join('|');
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

let technikNeu = false;
function vielleichtNeuLaden() {
  if (!technikNeu || document.hidden) return; // versteckt: beim nächsten Hinschauen
  if (beschaeftigt()) zeigeHinweis();
  else location.reload();
}

let datenStand = null;
let technikStand = null;
let pruefeLaeuft = false;
async function pruefe() {
  if (pruefeLaeuft || document.hidden) return;
  pruefeLaeuft = true;
  try {
    const [daten, technik] = await Promise.all([abdruck(DATEN), abdruck(TECHNIK)]);
    if (technikStand !== null && technik !== technikStand) { technikNeu = true; vielleichtNeuLaden(); }
    if (datenStand !== null && daten !== datenStand) window.dispatchEvent(new Event('vision-neu'));
    datenStand = daten;
    technikStand = technik;
  } catch { /* nächstes Mal */ }
  pruefeLaeuft = false;
}
pruefe();
setInterval(pruefe, 20 * 1000);
// Kommt man zurück zur Seite (Handy entsperrt, Tab gewechselt), sofort nachschauen
document.addEventListener('visibilitychange', () => { if (!document.hidden) { pruefe(); vielleichtNeuLaden(); } });
window.addEventListener('pageshow', () => pruefe());
window.addEventListener('focus', () => pruefe());
