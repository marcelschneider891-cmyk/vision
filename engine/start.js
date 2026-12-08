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
// Wichtig: GitHub Pages gibt bei jeder Veröffentlichung ALLEN Dateien einen neuen Zeitstempel, auch unveränderten.
// Darum vergleichen wir den echten Inhalt (Daten) bzw. die Dateigröße (Technik), nicht den Zeitstempel.
// - Visions Daten geändert: Die Welt aktualisiert sich sofort, ohne Neuladen (Ereignis "vision-neu").
// - Visions Technik geändert: Während man die Seite benutzt, wird NIE automatisch neu geladen.
//   Es erscheint nur ein Hinweis zum Antippen. Erst wenn man später zur Seite zurückkommt, lädt sie sich neu.
const DATEN = ['vision/zustand.json', 'world/welt.json', 'werke/werke.json', 'projekte/projekte.json', 'vision/tagebuch.json', 'vision/wunschliste.md', 'vision/seele.json', 'world/wesen.json', 'world/innen.json', 'vision/tasche.json', 'vision/bibliothek.json', 'vision/laden.json'];
const TECHNIK = ['index.html', 'engine/main.js', 'engine/rabe.js', 'engine/musik.js', 'engine/stil.css', 'engine/chat.js', 'engine/einstellungen.js', 'engine/werkstoffe.js', 'engine/gottmodus.js', 'engine/herz.js', 'engine/seele.js', 'engine/gehirn.js', 'engine/wesen.js', 'engine/tageslicht.js', 'engine/kameras.js', 'engine/fundstuecke.js', 'engine/laden.js', 'engine/malerei.js', 'engine/landschaft.js'];

async function inhalt(pfade) {
  const teile = await Promise.all(pfade.map(async (pfad) => {
    const r = await fetch(`${basis}${pfad}?v=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`${pfad}: ${r.status}`);
    return r.text();
  }));
  return teile.join('\u0000');
}
async function groessen(pfade) {
  const teile = await Promise.all(pfade.map(async (pfad) => {
    const r = await fetch(`${basis}${pfad}?v=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
    if (!r.ok) throw new Error(`${pfad}: ${r.status}`);
    return `${pfad}:${r.headers.get('Content-Length')}`;
  }));
  return teile.join('|');
}

let hinweis = null;
function zeigeHinweis() {
  if (hinweis) return;
  hinweis = document.createElement('button');
  hinweis.className = 'neu-hinweis';
  hinweis.textContent = 'Vision hat seine Welt-Technik verbessert · antippen zum Laden';
  hinweis.addEventListener('click', () => location.reload());
  document.body.append(hinweis);
}

let datenStand = null;
let technikStand = null;
let technikKandidat = null;
let technikNeu = false;
let warVersteckt = false;

async function pruefeDaten() {
  if (document.hidden) return;
  try {
    const daten = await inhalt(DATEN);
    if (datenStand !== null && daten !== datenStand) window.dispatchEvent(new Event('vision-neu'));
    datenStand = daten;
  } catch { /* nächstes Mal */ }
}
async function pruefeTechnik() {
  if (document.hidden) return;
  try {
    const technik = await groessen(TECHNIK);
    if (technikStand === null) { technikStand = technik; return; }
    if (technik === technikStand) { technikKandidat = null; return; }
    // erst glauben, wenn es zweimal hintereinander so aussieht
    if (technikKandidat === technik) { technikNeu = true; zeigeHinweis(); }
    technikKandidat = technik;
  } catch { /* nächstes Mal */ }
}

pruefeDaten();
pruefeTechnik();
setInterval(pruefeDaten, 20 * 1000);
setInterval(pruefeTechnik, 60 * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { warVersteckt = true; return; }
  // Zurück auf der Seite: Ist neue Technik da und läuft gerade nichts, jetzt neu laden
  const beschaeftigt = document.querySelector('#panel:not([hidden]), #betrachter:not([hidden])') ||
    document.body.dataset.ton === 'an' || document.body.dataset.gott === 'an';
  if (warVersteckt && technikNeu && !beschaeftigt) { location.reload(); return; }
  pruefeDaten();
  pruefeTechnik();
});
