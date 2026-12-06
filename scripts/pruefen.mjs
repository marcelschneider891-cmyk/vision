// Prüft, ob Visions Welt noch heil ist. Aufruf: node scripts/pruefen.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const fehler = [];
const warnungen = [];

function lies(pfad) {
  try { return JSON.parse(readFileSync(pfad, 'utf8')); }
  catch (e) { fehler.push(`${pfad}: kein gültiges JSON (${e.message})`); return null; }
}

function syntax(pfad) {
  try { execFileSync(process.execPath, ['--check', pfad], { stdio: 'pipe' }); }
  catch (e) { fehler.push(`${pfad}: Syntaxfehler\n${String(e.stderr).trim().split('\n').slice(0, 6).join('\n')}`); }
}

// Zustand
const zustand = lies('vision/zustand.json');
if (zustand) {
  if (typeof zustand.gefuehle !== 'object') fehler.push('vision/zustand.json: "gefuehle" fehlt');
  else for (const [k, v] of Object.entries(zustand.gefuehle)) {
    if (typeof v !== 'number' || v < 0 || v > 100) fehler.push(`vision/zustand.json: Gefühl "${k}" muss eine Zahl von 0 bis 100 sein`);
  }
  if (!Array.isArray(zustand.tagesplan)) fehler.push('vision/zustand.json: "tagesplan" muss eine Liste sein');
  else zustand.tagesplan.forEach((p, i) => {
    if (!/^\d{1,2}:\d{2}$/.test(p.ab ?? '') && !String(p.ab ?? '').includes('T')) fehler.push(`tagesplan[${i}]: "ab" muss wie "14:30" aussehen`);
    if (!Array.isArray(p.ort) || p.ort.length !== 2) fehler.push(`tagesplan[${i}]: "ort" muss [x, z] sein`);
  });
}

// Tagebuch
const tagebuch = lies('vision/tagebuch.json');
if (tagebuch && !Array.isArray(tagebuch)) fehler.push('vision/tagebuch.json muss eine Liste sein');

// Welt
const welt = lies('world/welt.json');
if (welt) {
  if (!Array.isArray(welt.objekte)) fehler.push('world/welt.json: "objekte" muss eine Liste sein');
  else {
    const ids = new Set();
    for (const o of welt.objekte) {
      if (!o.id) fehler.push('world/welt.json: ein Objekt hat keine "id"');
      if (ids.has(o.id)) fehler.push(`world/welt.json: id "${o.id}" doppelt`);
      ids.add(o.id);
      const pfad = join('world', o.datei ?? '');
      if (!o.datei || !existsSync(pfad)) { fehler.push(`world/welt.json: Datei für "${o.id}" fehlt (${pfad})`); continue; }
      syntax(pfad);
      const code = readFileSync(pfad, 'utf8');
      if (!/export\s+default/.test(code)) fehler.push(`${pfad}: braucht "export default function bauen(THREE, hilfe)"`);
      if (/^\s*import\s/m.test(code)) fehler.push(`${pfad}: bitte kein import benutzen, nur THREE und hilfe`);
    }
  }
}

// Werke
const werke = lies('werke/werke.json');
if (werke) {
  if (!Array.isArray(werke)) fehler.push('werke/werke.json muss eine Liste sein');
  else for (const w of werke) {
    const pfad = join('werke', w.datei ?? '');
    if (!w.datei || !existsSync(pfad)) { fehler.push(`werke/werke.json: Datei für "${w.id}" fehlt (${pfad})`); continue; }
    if (w.typ === 'musik') {
      const s = lies(pfad);
      if (s && !Array.isArray(s.spuren)) fehler.push(`${pfad}: "spuren" muss eine Liste sein`);
    }
    if (w.typ === 'bild') {
      const svg = readFileSync(pfad, 'utf8');
      if (!svg.includes('<svg')) fehler.push(`${pfad}: ist kein SVG`);
      if (/<script/i.test(svg)) fehler.push(`${pfad}: SVG-Bilder dürfen kein <script> enthalten`);
    }
  }
}

// Projekte
const projekte = existsSync('projekte/projekte.json') ? lies('projekte/projekte.json') : [];
if (projekte) {
  if (!Array.isArray(projekte)) fehler.push('projekte/projekte.json muss eine Liste sein');
  else for (const p of projekte) {
    const pfad = join('projekte', p.ordner ?? p.id ?? '', 'index.html');
    if (!existsSync(pfad)) fehler.push(`projekte/projekte.json: "${p.id}" hat keine ${pfad}`);
  }
}

// Schutz für den Chat-Schlüssel: Nur engine/chat.js darf Browser-Speicher und die GitHub-API benutzen.
const VERBOTEN = /localStorage|sessionStorage|indexedDB|document\.cookie|api\.github\.com|vision-chat-schluessel/;
function durchsuche(ordner) {
  for (const eintrag of readdirSync(ordner, { withFileTypes: true })) {
    const pfad = join(ordner, eintrag.name);
    if (eintrag.isDirectory()) {
      if (['.git', 'node_modules', '.github'].includes(eintrag.name)) continue;
      durchsuche(pfad);
    } else if (/\.(js|mjs|html|svg|json)$/.test(eintrag.name)) {
      const normal = pfad.replace(/\\/g, '/');
      if (['engine/chat.js', 'engine/start.js', 'scripts/pruefen.mjs'].includes(normal)) continue;
      if (VERBOTEN.test(readFileSync(pfad, 'utf8'))) {
        fehler.push(`${normal}: darf keinen Browser-Speicher und keine GitHub-API benutzen (das ist nur für den Chat erlaubt)`);
      }
    }
  }
}
durchsuche('.');

// Technik
for (const datei of readdirSync('engine').filter((d) => d.endsWith('.js'))) syntax(join('engine', datei));
if (!existsSync('index.html')) fehler.push('index.html fehlt');
else if (!readFileSync('index.html', 'utf8').includes('engine/start.js')) fehler.push('index.html muss engine/start.js laden (der Startlader sorgt dafür, dass immer der neueste Stand zu sehen ist)');

for (const w of warnungen) console.log(`Hinweis: ${w}`);
if (fehler.length) {
  console.log(`\n✗ ${fehler.length} Problem(e) gefunden:\n`);
  for (const f of fehler) console.log(`- ${f}`);
  process.exit(1);
}
console.log('✓ Alles heil. Die Welt funktioniert.');
