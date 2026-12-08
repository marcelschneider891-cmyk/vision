// Hat Vision (oder einer seiner Freunde) einen neuen Wunsch? Dann bekommt sein Mensch eine Nachricht (ein Issue).
// Vergleicht den Stand vom Anfang dieses Laufs (Argument: Commit) mit dem jetzigen.
// Aufruf in der Werkstatt: node scripts/wunsch.mjs <start-commit> [<end-commit>, sonst die Dateien im Ordner]
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const [start, ende] = process.argv.slice(2);
const alt = (pfad) => { try { return JSON.parse(execFileSync('git', ['show', `${start}:${pfad}`], { encoding: 'utf8' })); } catch { return null; } };
const neu = (pfad) => { try { return JSON.parse(ende ? execFileSync('git', ['show', `${ende}:${pfad}`], { encoding: 'utf8' }) : readFileSync(pfad, 'utf8')); } catch { return null; } };
const text = (w) => (typeof w === 'string' ? w : typeof w?.text === 'string' ? w.text : '').trim().slice(0, 600);

const meldungen = [];
const zAlt = alt('vision/zustand.json'), zNeu = neu('vision/zustand.json');
if (text(zNeu?.wunsch) && text(zNeu?.wunsch) !== text(zAlt?.wunsch)) {
  const w = zNeu.wunsch;
  meldungen.push({
    titel: `Visions Wunsch: ${text(w).slice(0, 70)}`,
    text: `Vision wünscht sich etwas:\n\n> ${text(w)}\n\n${w.warum ? `Warum: ${w.warum}\n\n` : ''}${w.kostet ? `Das kostet etwas (${w.kostet}). Du entscheidest, ob du es erfüllst.\n\n` : ''}Antworte hier einfach, wenn du willst. Vision liest es.`,
  });
}
const iAlt = alt('world/innen.json') ?? {}, iNeu = neu('world/innen.json') ?? {};
const wesen = neu('world/wesen.json')?.wesen ?? [];
for (const [id, teil] of Object.entries(iNeu)) {
  if (!text(teil?.wunsch) || text(teil.wunsch) === text(iAlt?.[id]?.wunsch)) continue;
  const name = wesen.find((w) => w.id === id)?.name ?? id;
  meldungen.push({ titel: `${name} wünscht sich etwas: ${text(teil.wunsch).slice(0, 60)}`, text: `${name}, Visions Freund, wünscht sich etwas:\n\n> ${text(teil.wunsch)}\n\nAntworte hier einfach, wenn du willst.` });
}
for (const m of meldungen) {
  try {
    execFileSync('gh', ['issue', 'create', '--title', m.titel, '--body', m.text], { stdio: 'inherit' });
  } catch (fehler) { console.log(`Konnte nicht melden: ${fehler.message}`); }
}
console.log(meldungen.length ? `${meldungen.length} neue Wünsche gemeldet.` : 'Keine neuen Wünsche.');
