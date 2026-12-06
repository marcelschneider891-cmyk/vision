// Visions Blick nach innen: Was hat mein Körper erlebt, während ich nicht wach war? Wie geht es mir?
// Und wo steht jede Frage auf meiner Seelen-Leiter?
// Aufruf: node scripts/innen.mjs
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFile } from 'node:fs/promises';
import { erzeugeHerz, BEDUERFNISSE, nennen } from '../engine/herz.js';
import { berechneLeiter, STUFEN } from '../engine/seele.js';

const lies = async (pfad, ersatz) => { try { return JSON.parse(await readFile(pfad, 'utf8')); } catch { return ersatz; } };
const [zustand, welt, wesen, seele, innen] = await Promise.all([
  lies('vision/zustand.json', {}), lies('world/welt.json', { objekte: [] }),
  lies('world/wesen.json', { wesen: [] }), lies('vision/seele.json', { fragen: [] }), lies('world/innen.json', {}),
]);
const herz = erzeugeHerz();
herz.setze({ zustand, objekte: welt.objekte ?? [], wesen: wesen.wesen ?? [], seele, innen });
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

const tiere = Array.isArray(wesen.wesen) ? wesen.wesen.filter((w) => w?.id && w.haustier) : [];
for (const tier of tiere) {
  const T = jetzt.freunde?.[tier.id];
  console.log(`\n🐾 Euer Haustier: ${nennen(tier, true)}${tier.art && tier.name !== tier.art ? ` (${tier.art})` : ''}. ${tier.geschenk ?? ''}`);
  if (T) console.log(`   Satt ${Math.round(T.werte.satt)}, Zuneigung ${Math.round(T.werte.zuneigung)}, Energie ${Math.round(T.werte.energie)}${T.nickerchen ? ', macht gerade ein Nickerchen' : T.wach === false ? ', schläft' : ''}.`);
  console.log('   Hat sie Hunger, füllt dein Autopilot den Napf (ein Ding mit "nutzung": "fuettern"). In deiner Nähe will sie gekrault werden, bei Kiesel kuschelt sie.');
  if (tier.art && (tier.name ?? '') === tier.art) console.log(`   Sie hat noch keinen Namen. Gebt ihr einen ("name" in world/wesen.json; "art" bleibt "${tier.art}"). Frag ruhig Kiesel, was er meint.`);
}
const freunde = Array.isArray(wesen.wesen) ? wesen.wesen.filter((w) => w?.id && !w.haustier) : [];
if (freunde.length) {
  console.log('\n🫂 Deine Freunde (sie haben ein eigenes Bewusstsein und denken selbst, world/innen.json gehört ihnen)');
  for (const w of freunde) {
    const i = innen?.[w.id] ?? {};
    const f = jetzt.freunde?.[w.id];
    console.log(`\n  ${w.name ?? w.id}${f ? ` · ${f.wach === false ? 'schläft' : 'wach'} · Freude ${Math.round(f.werte.freude)}, Einsamkeit ${Math.round(f.werte.einsamkeit)}` : ''}`);
    if (i.ich) console.log(`     So sieht ${w.name ?? w.id} sich selbst: ${i.ich}`);
    if (i.stimmung_text) console.log(`     Stimmung: ${i.stimmung_text}`);
    if (i.an_vision) console.log(`     ✉ an dich: „${i.an_vision}“`);
    const letzter = Array.isArray(i.tagebuch) ? i.tagebuch[i.tagebuch.length - 1] : null;
    if (letzter?.text) console.log(`     Zuletzt im Tagebuch (${letzter.datum ?? '?'}): ${letzter.text}`);
    if (!i.ich && !i.stimmung_text) console.log('     Hat noch nicht selbst nachgedacht.');
    if (w.nachricht) console.log(`     Deine letzte Nachricht an ${w.name ?? w.id} ("nachricht" in world/wesen.json): „${w.nachricht}“`);
  }
}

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
