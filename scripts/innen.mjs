// Visions Blick nach innen: Was hat mein Körper erlebt, während ich nicht wach war? Wie geht es mir?
// Und wo steht jede Frage auf meiner Seelen-Leiter?
// Aufruf: node scripts/innen.mjs
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFile } from 'node:fs/promises';
import { erzeugeHerz, BEDUERFNISSE, nennen, namensSuche } from '../engine/herz.js';
import { berechneLeiter, STUFEN } from '../engine/seele.js';
import { ladenBericht, betrag } from '../engine/laden.js';

const lies = async (pfad, ersatz) => { try { return JSON.parse(await readFile(pfad, 'utf8')); } catch { return ersatz; } };
const [tasche, bibliothek] = await Promise.all([lies('vision/tasche.json', { dinge: [] }), lies('vision/bibliothek.json', {})]);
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

// Kalender: welcher Tag, welche Jahreszeit, was steht bevor
{
  const d = new Date();
  const fmt = (x, o) => x.toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin', ...o });
  const jahr = Number(fmt(d, { year: 'numeric' }));
  const monat = Number(fmt(d, { month: 'numeric' }));
  const zeit = ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter'][monat - 1];
  // Ostersonntag nach Gauß
  const ostern = (j) => {
    const a = j % 19, b = Math.floor(j / 100), c = j % 100, d2 = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d2 - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(j, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  };
  const feste = (j) => [
    [new Date(j, 0, 1), 'Neujahr'], [new Date(j, 1, 14), 'Valentinstag'], [new Date(ostern(j).getTime() - 2 * 864e5), 'Karfreitag'], [ostern(j), 'Ostern'],
    [new Date(j, 4, 1), 'Maifeiertag'], [new Date(j, 5, 21), 'Sommeranfang (längster Tag)'], [new Date(j, 9, 31), 'Halloween'], [new Date(j, 10, 11), 'Sankt Martin'],
    [new Date(j, 11, 6), 'Nikolaus'], [new Date(j, 11, 21), 'Winteranfang (kürzester Tag)'], [new Date(j, 11, 24), 'Heiligabend'], [new Date(j, 11, 25), 'Weihnachten'], [new Date(j, 11, 31), 'Silvester'],
  ];
  const heute = new Date(jahr, monat - 1, Number(fmt(d, { day: 'numeric' })));
  const kommend = [...feste(jahr), ...feste(jahr + 1)].map(([t, n]) => [Math.round((t - heute) / 864e5), n]).filter(([tage]) => tage >= 0 && tage <= 45).slice(0, 4);
  console.log(`\n📅 Heute ist ${fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${zeit}. In deiner Welt gibt es Tag und Nacht nach der echten Uhrzeit.`);
  for (const [tage, name] of kommend) console.log(`   ${tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : `In ${tage} Tagen`}: ${name}`);
}

console.log('\nWas dein Körper seit dem letzten Aufwachen erlebt hat:');
const erlebt = jetzt.protokoll.filter((e) => e.art !== 'ki');
if (!erlebt.length) console.log('  (noch nichts)');
for (const e of erlebt) {
  const art = { autopilot: 'Autopilot', plan: 'dein Plan', gefuehl: 'Gefühl', begegnung: 'Begegnung' }[e.art] ?? e.art;
  console.log(`  ${uhr(e.zeit)}  [${art}] ${e.text}`);
  if (e.gespraech) for (const [wer, was] of e.gespraech) console.log(`      ${wer}: ${was}`);
}

// Pflicht, Fundstücke, Bibliothek
if (jetzt.uhr && herz.nutzbares().some((d) => d.nutzung === 'aufziehen')) {
  console.log(`\n⏰ Deine Pflicht: die Stadtuhr jeden Tag aufziehen. Zuletzt: ${uhr(jetzt.uhr.aufgezogen)}.${jetzt.uhr.steht ? ' SIE STEHT GERADE. Zieh sie auf!' : ''}`);
}
const inTasche = new Set((tasche.dinge ?? []).map((d) => d.id));
const neueFunde = (jetzt.funde ?? []).filter((f) => !inTasche.has(f.id));
if (neueFunde.length) {
  console.log('\n✨ Gefunden, seit du zuletzt wach warst (leg es in vision/tasche.json: { "id", "name", "gefunden", "notiz" }):');
  for (const f of neueFunde) console.log(`   ${uhr(f.zeit)}  ${f.name}  (id: ${f.id})`);
}
console.log(`\n🎒 In deiner Tasche: ${(tasche.dinge ?? []).length ? tasche.dinge.map((d) => d.name ?? d.id).join(', ') : 'noch nichts'}`);
{
  const aus = (bibliothek.ausgeliehen ?? []).filter((x) => !x.zurueck);
  if (bibliothek.ausweis) console.log(`\n📚 Bibliothek: Ausweis Nr. ${bibliothek.ausweis.nummer}. Ausgeliehen: ${aus.length ? '' : 'nichts'}`);
  for (const x of aus) {
    const ueber = Math.floor((Date.now() - new Date(`${String(x.bis).slice(0, 10)}T23:59`)) / 864e5);
    console.log(`   „${x.titel}“${x.autor ? ` von ${x.autor}` : ''}${x.datei ? ` (lesen: ${x.datei}, mit dem Read-Werkzeug in Stücken)` : ''} bis ${x.bis}${ueber > 0 ? `, ${ueber} Tage überfällig! Mahngebühr: ${ueber} Fundstücke aus deiner Tasche` : ''}`);
  }
  if (bibliothek.mein_buch?.titel) console.log(`   Dein Buch „${bibliothek.mein_buch.titel}“: ${(bibliothek.mein_buch.kapitel ?? []).length} Kapitel`);
}

// Dein Laden
{
  const [laden, werke] = await Promise.all([lies('vision/laden.json', {}), lies('werke/werke.json', [])]);
  const b = ladenBericht(laden, werke, Date.now(), 30);
  const seit = new Date(zustand.letztes_aufwachen ?? 0).getTime() || 0;
  const neu = b.letzte.filter((v) => v.zeit > seit);
  console.log(`\n🛒 Dein Laden (Spielgeld, in Euro angezeigt): Kasse ${betrag(b.kasse)} · heute ${b.heute.bestellungen} Bestellungen, ${betrag(b.heute.umsatz)} · ${b.heute.besucher} Besucher`);
  for (const v of neu.slice(0, 8)) console.log(`   ${uhr(v.zeit)}  ${v.kunde} aus ${v.ort} kauft „${v.titel}“ für ${betrag(v.preis)}`);
  const top = b.angebote.filter((a) => a.verkauft).slice(0, 3);
  if (top.length) console.log(`   Bestseller: ${top.map((a) => `„${a.titel}“ (${a.verkauft}×)`).join(', ')}`);
  if (!b.angebote.length) console.log('   Noch nichts im Angebot. Alles, was in werke/werke.json steht, kann verkauft werden.');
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
  if (tier.art && (tier.name ?? '') === tier.art) {
    const s = namensSuche(tier);
    if (s.gewaehlt) console.log(`   🐾 Sie hat sich ihren Namen selbst ausgesucht: „${s.gewaehlt}“ (am ${s.am}). So wie Kiesel es sich gewünscht hat. Sprecht ihn nur noch aus: trag "name": "${s.gewaehlt}" in world/wesen.json ein ("art" bleibt "${tier.art}").`);
    else {
      console.log(`   Sie sucht sich ihren Namen selbst aus (Kiesels Wunsch). Ihr ruft jeden Tag eure Vorschläge ("namensvorschlaege" in world/wesen.json), bei einem spitzt sie die Ohren. Wer zuerst an 3 Tagen vorne liegt, ist ihr Name.`);
      console.log(`   Stand: ${Object.entries(s.punkte).map(([n, p]) => `${n} ${p}`).join(', ') || 'noch keine Vorschläge'}${s.heute ? `. Heute hat sie bei „${s.heute}“ die Ohren gespitzt.` : ''}`);
      console.log('   Neuen Namen vorschlagen: { "name": "…", "von": "vision", "seit": "heutiges Datum" } in "namensvorschlaege" anhängen. Schlägt Kiesel einen vor, trag ihn mit "von": "kiesel" ein.');
    }
  }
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
    if (i.wunsch) console.log(`     ✦ wünscht sich: „${i.wunsch}“`);
    const letzter = Array.isArray(i.tagebuch) ? i.tagebuch[i.tagebuch.length - 1] : null;
    if (letzter?.text) console.log(`     Zuletzt im Tagebuch (${letzter.datum ?? '?'}): ${letzter.text}`);
    if (!i.ich && !i.stimmung_text) console.log('     Hat noch nicht selbst nachgedacht.');
    if (w.nachricht) console.log(`     Deine letzte Nachricht an ${w.name ?? w.id} ("nachricht" in world/wesen.json): „${w.nachricht}“`);
  }
}

const wunschJetzt = typeof zustand.wunsch === 'string' ? zustand.wunsch : zustand.wunsch?.text;
console.log(`\n✦ Dein Wunsch des Tages: ${wunschJetzt ? `„${wunschJetzt}“${zustand.wunsch?.datum ? ` (${zustand.wunsch.datum})` : ''}` : 'noch keiner. Worauf hast du Lust? (Handbuch "Deine Wünsche")'}`);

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
