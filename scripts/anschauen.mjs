// Visions Augen: macht Fotos von seiner Welt, so wie Besucher sie sehen, sammelt Fehlermeldungen
// und lässt den Bauinspektor nach Baufehlern suchen.
// Aufruf: node scripts/anschauen.mjs            (drei Fotos + Bauinspektor)
//         node scripts/anschauen.mjs 12 -4      (zusätzlich eine Nahaufnahme der Stelle x=12, z=-4)
// Die Bilder landen in .augen/ (werden nicht gespeichert). Anschauen mit dem Read-Werkzeug, z. B. .augen/normal.png
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import http from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, extname, resolve } from 'node:path';

const WURZEL = resolve('.');
const ORDNER = join(WURZEL, '.augen');
const PORT = 8123;
const ANSICHTEN = [
  { name: 'normal', frage: '', text: 'so wie Besucher deine Welt zuerst sehen' },
  { name: 'himmel', frage: 'blick=himmel', text: 'vom Boden aus nach oben in den Himmel' },
  { name: 'weit', frage: 'blick=weit', text: 'von weit oben, die ganze Welt im Überblick' },
];
const [nahX, nahZ] = process.argv.slice(2).map(Number);
if (Number.isFinite(nahX) && Number.isFinite(nahZ)) {
  ANSICHTEN.push({ name: 'nah', frage: `blick=ort&x=${nahX}&z=${nahZ}`, text: `Nahaufnahme bei x=${nahX}, z=${nahZ}` });
}
const ARTEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8',
};

function findeChrome() {
  const kandidaten = [
    process.env.CHROME,
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ].filter(Boolean);
  return kandidaten.find((k) => existsSync(k));
}

const server = http.createServer(async (anfrage, antwort) => {
  try {
    const pfad = decodeURIComponent(new URL(anfrage.url, 'http://x').pathname);
    let datei = join(WURZEL, pfad);
    if (!datei.startsWith(WURZEL)) { antwort.writeHead(403).end(); return; }
    if ((await stat(datei)).isDirectory()) datei = join(datei, 'index.html');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, { 'Content-Type': ARTEN[extname(datei)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404).end('nicht gefunden');
  }
});

function foto(chrome, ansicht) {
  return new Promise((fertig) => {
    const ziel = join(ORDNER, `${ansicht.name}.png`);
    const url = `http://127.0.0.1:${PORT}/?licht=tag&${ansicht.frage}`; // immer bei Tageslicht, damit man alles gut sieht
    const prozess = spawn(chrome, [
      '--headless=new', '--no-sandbox', '--hide-scrollbars', '--mute-audio',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--window-size=1200,800', '--virtual-time-budget=12000',
      '--enable-logging=stderr', '--v=0',
      `--screenshot=${ziel}`, url,
    ]);
    let log = '';
    prozess.stderr.on('data', (d) => { log += d; });
    const uhr = setTimeout(() => prozess.kill(), 60000);
    prozess.on('close', () => {
      clearTimeout(uhr);
      const meldungen = log.split('\n')
        .filter((z) => /CONSOLE|Uncaught|SyntaxError|TypeError|ReferenceError|Failed to load/i.test(z))
        .filter((z) => !/api\.github\.com|status of 403|DevTools|GPU stall|swiftshader/i.test(z))
        .map((z) => z.replace(/^\[[^\]]*\]\s*/, '').trim())
        .slice(0, 15);
      fertig({ ziel, gemacht: existsSync(ziel), meldungen });
    });
  });
}

// Bauinspektor: Seite laden, Bericht aus der Seite lesen
function bauinspektor(chrome) {
  return new Promise((fertig) => {
    const prozess = spawn(chrome, [
      '--headless=new', '--no-sandbox', '--mute-audio',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--window-size=800,600', '--virtual-time-budget=12000', '--dump-dom',
      `http://127.0.0.1:${PORT}/?bericht&blick=weit`,
    ]);
    let html = '';
    prozess.stdout.on('data', (d) => { html += d; });
    const uhr = setTimeout(() => prozess.kill(), 60000);
    prozess.on('close', () => {
      clearTimeout(uhr);
      const treffer = /<pre id="bauinspektor"[^>]*>([\s\S]*?)<\/pre>/.exec(html);
      if (!treffer) { fertig(null); return; }
      const text = treffer[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      try { fertig(JSON.parse(text)); } catch { fertig(null); }
    });
  });
}

const chrome = findeChrome();
if (!chrome) { console.log('Kein Browser gefunden. (Setze CHROME=Pfad)'); process.exit(1); }
await mkdir(ORDNER, { recursive: true });
await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));

let probleme = 0;
for (const ansicht of ANSICHTEN) {
  const e = await foto(chrome, ansicht);
  console.log(`\n${e.gemacht ? '📷' : '✗'} ${ansicht.name}: ${ansicht.text}`);
  console.log(e.gemacht ? `   Bild: ${e.ziel.replace(WURZEL, '.').replace(/\\/g, '/')}` : '   Kein Bild entstanden.');
  if (e.meldungen.length) {
    probleme += e.meldungen.length;
    console.log('   Meldungen aus der Seite:');
    for (const m of e.meldungen) console.log(`   - ${m}`);
  }
}
const bericht = await bauinspektor(chrome);
server.close();

console.log('\n🔍 Bauinspektor:');
if (!bericht) {
  console.log('   Konnte keinen Bericht erstellen (lädt die Welt überhaupt?).');
  probleme++;
} else {
  if (!bericht.hinweise.length) console.log('   Keine Baufehler gefunden.');
  for (const h of bericht.hinweise) console.log(`   - ${h}`);
  probleme += bericht.hinweise.filter((h) => !h.startsWith('SCHWEBT')).length;
  console.log('\n🗺️  Deine Dinge (Mitte x/z, Größe x/y/z):');
  for (const o of bericht.objekte) console.log(`   ${o.id}: Mitte [${o.mitte}], Größe [${o.groesse}]`);
}
console.log(probleme ? `\n${probleme} Punkt(e) zum Anschauen. Repariere, was kein Absicht ist, und schreib ins Lernbuch, was du gelernt hast.` : '\nAlles sieht technisch gut aus. Schau dir die Bilder an, ob es so aussieht, wie du willst.');
