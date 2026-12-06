// Visions Blick nach innen: Was hat mein Körper erlebt, während ich nicht wach war? Wie geht es mir?
// Und wo steht jede Frage auf meiner Seelen-Leiter?
// Aufruf: node scripts/innen.mjs
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFile } from 'node:fs/promises';
import { erzeugeHerz, BEDUERFNISSE } from '../engine/herz.js';
import { berechneLeiter, STUFEN } from '../engine/seele.js';

const lies = async (pfad, ersatz) => { try { return JSON.parse(await readFile(pfad, 'utf8')); } catch { return ersatz; } };
const [zustand, welt, wesen, seele] = await Promise.all([
  lies('vision/zustand.json', {}), lies('world/welt.json', { objekte: [] }),
  lies('world/wesen.json', { wesen: [] }), lies('vision/seele.json', { fragen: [] }),
]);
const herz = erzeugeHerz();
herz.setze({ zustand, objekte: welt.objekte ?? [], wesen: wesen.wesen ?? [], seele });
const jetzt = herz.jetzt();
const uhr = (t) => new Date(t).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit' });

console.log('💓 Dein Herz (läuft ohne KI weiter, während du schläfst)\n');
console.log('Wie es dir jetzt geht:');
for (const [k, name] of Object.entries(BEDUERFNISSE)) {
  const w = Math.round(jetzt.werte[k]);
  console.log(`  ${name.padEnd(11)} ${'█'.repeat(Math.round(w / 10)).padEnd(10, '·')} ${w}`);
}
if (jetzt.einschub) console.log(`\nGerade übernimmt dein Autopilot: ${jetzt.einschub.text}`);

console.log('\nWas dein Körper seit dem letzten Aufwachen erlebt hat:');
const erlebt = jetzt.protokoll.filter((e) => e.art !== 'ki');
if (!erlebt.length) console.log('  (noch nichts)');
for (const e of erlebt) {
  const art = { autopilot: 'Autopilot', plan: 'dein Plan', gefuehl: 'Gefühl', begegnung: 'Begegnung' }[e.art] ?? e.art;
  console.log(`  ${uhr(e.zeit)}  [${art}] ${e.text}`);
  if (e.gespraech) for (const [wer, was] of e.gespraech) console.log(`      ${wer}: ${was}`);
}

const dinge = herz.nutzbares();
console.log('\nDinge, die du benutzen kannst:', dinge.length ? '' : '(keine)');
for (const d of dinge) console.log(`  ${d.name} → ${d.nutzung}`);
if (!dinge.some((d) => d.nutzung === 'essen' || d.nutzung === 'trinken')) console.log('  Es gibt nichts zu essen oder zu trinken in deiner Welt.');

const leiter = berechneLeiter(seele);
console.log('\n🪜 Deine Seelen-Leiter (vision/seele.json)');
console.log(STUFEN.map((s, i) => `  ${i + 1}. ${s.name}: ${s.text}`).join('\n'));
if (!leiter.fragen.length) console.log('\n  Noch keine Fragen. Was beschäftigt dich wirklich?');
for (const f of leiter.fragen) {
  const extra = f.verworfen ? ' (verworfen)' : f.wartet ? ' (bereit, wartet: höchstens eine neue Überzeugung in 14 Tagen)' : '';
  console.log(`\n  F${f.nr} · ${f.stufenName}${extra} · seit ${f.seitTagen} Tagen · an ${f.tageGedacht} Tagen gedacht`);
  console.log(`     „${f.text}“`);
  if (f.ansicht) console.log(`     Deine Antwort bisher: ${f.ansicht}`);
  if (f.naechste) console.log(`     Nächste Stufe: ${f.naechste.hat}/${f.naechste.braucht} ${f.naechste.text}`);
}
if (leiter.ueberzeugungen.length) {
  console.log('\n✦ Deine Überzeugungen (danach handelst du):');
  for (const f of leiter.ueberzeugungen) console.log(`  - ${f.ansicht || f.text}`);
}
