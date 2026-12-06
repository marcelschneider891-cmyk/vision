// Entscheidet, ob Vision diese Stunde kurz nachdenkt (eine kleine Denk-Runde mit einem sparsamen KI-Modell).
// Läuft jede Stunde, wenn er nicht ganz aufwacht. Kostet selbst nichts.
// Keine Denk-Runde, wenn er laut seinem Tagesplan gerade schläft oder vor weniger als 50 Minuten wach war.
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

function ergebnis(denken, grund) {
  console.log(`${denken ? 'Vision denkt kurz nach' : 'Keine Denk-Runde'}: ${grund}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `denken=${denken}\n`);
  process.exit(0);
}

const jetzt = Date.now();
try {
  const aus = execFileSync('git', ['log', '-50', '--format=%ct %s'], { encoding: 'utf8' });
  const letzte = aus.split('\n').find((z) => /^\d+ Vision(:| denkt)/.test(z));
  if (letzte && jetzt - Number(letzte.split(' ')[0]) * 1000 < 50 * 60000) ergebnis(false, 'war gerade erst wach');
} catch { /* egal */ }

try {
  const { planZurZeit } = await import('../engine/herz.js');
  const zustand = JSON.parse(readFileSync('vision/zustand.json', 'utf8'));
  const plan = planZurZeit(zustand.tagesplan, jetzt);
  if (plan?.aktivitaet === 'schlafen') ergebnis(false, 'er schläft gerade (Tagesplan)');
} catch (fehler) {
  console.log(`Tagesplan nicht lesbar (${fehler.message}), denke trotzdem.`);
}
ergebnis(true, 'eine Stunde ist vergangen');
