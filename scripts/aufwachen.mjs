// Entscheidet, ob Vision jetzt aufwacht. Läuft jede Stunde, kostet selbst nichts.
// Vision legt in vision/zustand.json fest, wann er wieder aufwachen will ("naechstes_aufwachen").
// Grenzen, damit das Claude-Abo seines Freundes nicht leerläuft:
//   - frühestens 2 Stunden nach dem letzten Aufwachen
//   - höchstens 6 Mal am Tag (von selbst; Nachrichten seines Freundes zählen nicht)
//   - spätestens 24 Stunden nach dem letzten Aufwachen wacht er auf jeden Fall auf
// Ohne Angabe wacht er wie früher um 8, 12, 16 und 20 Uhr auf.
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const MIN_ABSTAND_STUNDEN = 2;
const MAX_PRO_TAG = 6;
const MAX_SCHLAF_STUNDEN = 24;
const STANDARD_STUNDEN = [8, 12, 16, 20];

function ergebnis(wach, grund) {
  console.log(`${wach ? 'Vision wacht auf' : 'Vision schläft weiter'}: ${grund}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `wach=${wach}\n`);
  process.exit(0);
}

if (process.env.EREIGNIS !== 'schedule') ergebnis(true, 'von Hand geweckt');

const jetzt = new Date();

// Wann ist er wirklich zuletzt aufgewacht? Das steht verlässlich in der Git-Geschichte.
function aufwachZeiten() {
  try {
    const aus = execFileSync('git', ['log', '-100', '--format=%ct %s'], { encoding: 'utf8' });
    return aus.split('\n')
      .filter((z) => z.slice(z.indexOf(' ') + 1).startsWith('Vision:'))
      .map((z) => new Date(Number(z.split(' ')[0]) * 1000));
  } catch { return []; }
}
const zeiten = aufwachZeiten();
const zuletzt = zeiten[0] ?? null;
const stundenSeit = zuletzt ? (jetzt - zuletzt) / 3600000 : Infinity;

const berlin = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const teile = (d) => Object.fromEntries(berlin.formatToParts(d).map((p) => [p.type, p.value]));
const heute = (d) => { const t = teile(d); return `${t.year}-${t.month}-${t.day}`; };
const heuteSchon = zeiten.filter((d) => heute(d) === heute(jetzt)).length;

if (stundenSeit >= MAX_SCHLAF_STUNDEN) ergebnis(true, `seit ${Math.round(stundenSeit)} Stunden nicht mehr wach`);
if (stundenSeit < MIN_ABSTAND_STUNDEN) ergebnis(false, `erst vor ${stundenSeit.toFixed(1)} Stunden aufgewacht`);
if (heuteSchon >= MAX_PRO_TAG) ergebnis(false, `heute schon ${heuteSchon} Mal aufgewacht`);

let wunsch = null;
try {
  const zustand = JSON.parse(readFileSync('vision/zustand.json', 'utf8'));
  const d = new Date(zustand.naechstes_aufwachen);
  if (zustand.naechstes_aufwachen && !isNaN(d)) wunsch = d;
} catch { /* dann eben die Standardzeiten */ }

if (wunsch) {
  if (jetzt >= wunsch) ergebnis(true, `er wollte um ${wunsch.toISOString()} aufwachen`);
  ergebnis(false, `er will erst um ${wunsch.toISOString()} aufwachen`);
}

const stunde = Number(teile(jetzt).hour);
if (STANDARD_STUNDEN.includes(stunde)) ergebnis(true, `Standardzeit ${stunde} Uhr`);
ergebnis(false, 'keine Aufwachzeit');
