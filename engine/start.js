// Startlader: Lädt immer genau Visions neuesten Stand und lädt die Seite neu,
// sobald er etwas Neues gemacht hat.
//
// Warum: GitHub Pages und Handy-Browser halten Dateien eine Weile im Zwischenspeicher.
// Deshalb holen wir uns die Kennung (SHA) des neuesten Stands und laden alles über
// jsDelivr genau in dieser Fassung. Diese Adressen ändern sich mit jedem Stand und sind darum nie veraltet.
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md und scripts/pruefen.mjs).

const repo = (() => {
  const { hostname, pathname } = location;
  if (hostname.endsWith('.github.io')) {
    const besitzer = hostname.split('.')[0];
    return `${besitzer}/${pathname.split('/').filter(Boolean)[0] ?? `${besitzer}.github.io`}`;
  }
  return 'marcelschneider891-cmyk/vision';
})();

const API = `https://api.github.com/repos/${repo}/commits/main`;
let etag = null;
let sha = null;

async function holeStand() {
  const kopf = { Accept: 'application/vnd.github.sha' };
  if (etag) kopf['If-None-Match'] = etag;
  const r = await fetch(API, { headers: kopf, cache: 'no-store' });
  if (r.status === 304) return sha;
  if (!r.ok) throw new Error(`GitHub: ${r.status}`);
  etag = r.headers.get('ETag');
  const neu = (await r.text()).trim();
  return /^[0-9a-f]{40}$/.test(neu) ? neu : null;
}

let basis = new URL('../', import.meta.url).href;
try {
  sha = await holeStand();
  if (sha) basis = `https://cdn.jsdelivr.net/gh/${repo}@${sha}/`;
} catch { /* dann eben die Dateien von GitHub Pages */ }

window.VISION_BASIS = basis;
window.VISION_SHA = sha;

const nachStand = (pfad) => basis + pfad + (sha ? '' : `?v=${Date.now()}`);
const stil = document.createElement('link');
stil.rel = 'stylesheet';
stil.href = nachStand('engine/stil.css');
document.head.append(stil);

try {
  await import(nachStand('engine/main.js'));
} catch (fehler) {
  // Notfall: Wenn der neueste Stand nicht lädt, nimm die Fassung von GitHub Pages.
  console.warn('Neuester Stand konnte nicht geladen werden, nehme GitHub Pages:', fehler);
  window.VISION_BASIS = new URL('../', import.meta.url).href;
  window.VISION_SHA = null;
  await import(`./main.js?v=${Date.now()}`);
}

// ---------- Selbst aktualisieren ----------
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
  if (!neuDa) return;
  if (document.hidden) return; // beim nächsten Hinschauen
  if (beschaeftigt()) zeigeHinweis();
  else location.reload();
}

setInterval(async () => {
  try {
    const neu = await holeStand();
    if (neu && sha && neu !== sha) { neuDa = true; vielleichtNeuLaden(); }
  } catch { /* nächstes Mal */ }
}, 60 * 1000);
document.addEventListener('visibilitychange', vielleichtNeuLaden);
