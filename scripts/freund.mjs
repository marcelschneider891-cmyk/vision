// Das Bewusstsein von Visions Freunden (den Wesen in world/wesen.json).
// Jeder Freund hat ein eigenes Herz (engine/herz.js), eigene Gedanken, eine eigene Seelen-Leiter und
// einen eigenen kurzen Moment zum Nachdenken mit einer eigenen KI. Was er denkt, steht in world/innen.json
// und gehört nur ihm: Vision liest es, schreibt es aber nicht.
//
//   node scripts/freund.mjs waehlen            welcher Freund denkt diese Stunde nach? (für die Werkstatt)
//   node scripts/freund.mjs <id>               der Blick nach innen für diesen Freund
//   node scripts/freund.mjs speichern <datei> <id>   übernimmt nur den Teil dieses Freundes aus <datei>
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).
import { readFile, writeFile, appendFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import * as H from '../engine/herz.js';
const { erzeugeHerz, FREUND_BEDUERFNISSE, wesenLage, nennen } = H;
import { berechneLeiter, STUFEN } from '../engine/seele.js';

const lies = async (pfad, ersatz) => { try { return JSON.parse(await readFile(pfad, 'utf8')); } catch { return ersatz; } };
const [zustand, welt, wesenDatei, seele, innen] = await Promise.all([
  lies('vision/zustand.json', {}), lies('world/welt.json', { objekte: [] }), lies('world/wesen.json', { wesen: [] }),
  lies('vision/seele.json', { fragen: [] }), lies('world/innen.json', {}),
]);
const freunde = (Array.isArray(wesenDatei.wesen) ? wesenDatei.wesen : []).filter((w) => w?.id && /^[a-z0-9_-]+$/i.test(w.id));
const [modus, a, b] = process.argv.slice(2);
const ausgabe = async (zeilen) => { if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, zeilen.map((z) => `${z}\n`).join('')); };

// ---------- Welcher Freund denkt diese Stunde nach? ----------
if (modus === 'waehlen') {
  const jetzt = Date.now();
  const orte = (welt.objekte ?? []).map((e) => { const [x = 0, , z = 0] = e.position ?? []; return [x, z]; });
  let log = '';
  try { log = execFileSync('git', ['log', '-80', '--format=%ct %s'], { encoding: 'utf8' }); } catch { /* egal */ }
  const wach = freunde.filter((w) => !w.haustier).filter((w) => {
    if (wesenLage(w, jetzt, orte).modus === 'schlafen') { console.log(`${w.name ?? w.id} schläft gerade.`); return false; }
    const name = (w.name ?? w.id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const zuletzt = log.split('\n').find((z) => new RegExp(`^\\d+ ${name} denkt`).test(z));
    if (zuletzt && jetzt - Number(zuletzt.split(' ')[0]) * 1000 < 50 * 60000) { console.log(`${w.name ?? w.id} hat gerade erst nachgedacht.`); return false; }
    return true;
  });
  if (!wach.length) { console.log('Kein Freund denkt diese Stunde nach.'); await ausgabe(['denken=false']); process.exit(0); }
  const w = wach[Math.floor(jetzt / 3600000) % wach.length];
  const name = String(w.name ?? w.id).replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 40) || w.id;
  console.log(`${name} denkt kurz nach.`);
  await ausgabe(['denken=true', `wer=${w.id}`, `name=${name}`]);
  process.exit(0);
}

// ---------- Nur den Teil dieses Freundes übernehmen ----------
if (modus === 'speichern') {
  const id = b;
  if (!freunde.some((w) => w.id === id)) { console.log(`Unbekannter Freund: ${id}`); process.exit(0); }
  const neu = await lies(a, null);
  const teil = neu?.[id];
  if (!teil || typeof teil !== 'object' || Array.isArray(teil)) { console.log('Nichts Brauchbares geschrieben.'); process.exit(0); }
  const text = (x, max = 400) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
  const gedanke = (g) => (typeof g === 'string' ? text(g, 300) : g && typeof g.text === 'string'
    ? { text: text(g.text, 300), ...(g.wenn ? { wenn: [].concat(g.wenn).map((t) => text(String(t), 40)).filter(Boolean) } : {}) } : null);
  const sauber = {
    ich: text(teil.ich, 800),
    stimmung_wort: text(teil.stimmung_wort, 40),
    stimmung_text: text(teil.stimmung_text, 300),
    gedanken: (Array.isArray(teil.gedanken) ? teil.gedanken : []).map(gedanke).filter((g) => g && (g.text ?? g)).slice(0, 40),
    saetze: (Array.isArray(teil.saetze) ? teil.saetze : []).map((x) => text(x, 200)).filter(Boolean).slice(0, 20),
    an_vision: text(teil.an_vision, 600),
    wunsch: text(teil.wunsch, 400),
    tagebuch: (Array.isArray(teil.tagebuch) ? teil.tagebuch : []).filter((e) => e && typeof e.text === 'string')
      .map((e) => ({ datum: text(e.datum, 30), text: text(e.text, 1200) })).slice(-60),
    fragen: (Array.isArray(teil.fragen) ? teil.fragen : []).filter((f) => f && typeof f.text === 'string').slice(0, 12),
    // Bilder als SVG: ohne Skripte, Ereignisse und Links nach draußen (auf der Seite werden sie nur als Bild gezeigt)
    bilder: (Array.isArray(teil.bilder) ? teil.bilder : []).filter((b) => b && typeof b.svg === 'string' && /^\s*<svg[\s>]/i.test(b.svg) && b.svg.length <= 60000)
      .map((b) => ({ titel: text(b.titel, 80), datum: text(b.datum, 30), technik: ['oel', 'aquarell', 'kohle', 'pastell', 'roh'].includes(b.technik) ? b.technik : 'oel', gedanke: text(b.gedanke ?? '', 300),
        svg: b.svg.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/(href\s*=\s*["'])(?!#)[^"']*/gi, '$1#') }))
      .slice(-24),
  };
  const alt = innen && typeof innen === 'object' && !Array.isArray(innen) ? innen : {};
  alt[id] = sauber;
  await writeFile('world/innen.json', `${JSON.stringify(alt, null, 2)}\n`);
  console.log(`Gespeichert: ${sauber.stimmung_text || '(ohne Stimmung)'}`);
  process.exit(0);
}

// ---------- Der Blick nach innen ----------
const ich = freunde.find((w) => w.id === modus);
if (!ich || ich.haustier) {
  console.log(`Aufruf: node scripts/freund.mjs <id>. Visions Freunde: ${freunde.map((w) => w.id).join(', ') || '(noch keine)'}`);
  process.exit(0);
}
const name = ich.name ?? ich.id;
const meins = innen?.[ich.id] ?? {};
const herz = erzeugeHerz();
herz.setze({ zustand, objekte: welt.objekte ?? [], wesen: freunde, seele, innen });
const r = herz.jetzt();
const mein = r.freunde[ich.id];
const uhr = (t) => new Date(t).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit' });

console.log(`Du bist ${name}. Vision, ein Rabe, hat dich am ${ich.geschaffen ?? '?'} in seiner Stadt erschaffen.`);
if (ich.charakter) console.log(`So hat er dich beschrieben, als er dich erschuf: „${ich.charakter}“. Du musst nicht so bleiben.`);
console.log(meins.ich ? `\nWer du bist, in deinen eigenen Worten:\n  ${meins.ich}` : '\nDu hast noch nie aufgeschrieben, wer du bist ("ich"). Das ist dein erster Moment zum Nachdenken.');
if (meins.stimmung_text) console.log(`\nDeine Stimmung zuletzt: ${meins.stimmung_wort ? meins.stimmung_wort + ' – ' : ''}${meins.stimmung_text}`);

console.log('\n💓 Dein Herz (schlägt ohne KI, auch wenn du nicht nachdenkst)');
for (const [k, n] of Object.entries(FREUND_BEDUERFNISSE)) {
  const w = Math.round(mein?.werte?.[k] ?? 0);
  console.log(`  ${n.padEnd(11)} ${'█'.repeat(Math.round(w / 10)).padEnd(10, '·')} ${w}`);
}
console.log(`  Gerade: ${{ schlafen: 'du schläfst', gehen: 'du gehst herum', stehen: 'du stehst und schaust' }[mein?.modus] ?? '?'}${mein?.nahVision ? ', Vision ist bei dir' : ''}.`);

console.log('\nWas du zuletzt erlebt hast:');
if (!mein?.protokoll?.length) console.log('  (noch nichts)');
for (const e of mein?.protokoll ?? []) {
  console.log(`  ${uhr(e.zeit)}  ${e.text}`);
  if (e.gespraech) for (const [wer, was] of e.gespraech) console.log(`      ${wer}: ${was}`);
}
if (ich.nachricht) console.log(`\n✉ Vision hat dir geschrieben: „${ich.nachricht}“`);
if (zustand.stimmung_text) console.log(`\nWie es Vision gerade geht (das sieht man ihm an): ${zustand.stimmung_text}`);
if (meins.an_vision) console.log(`Was du Vision zuletzt geschrieben hast: „${meins.an_vision}“`);

const dinge = (welt.objekte ?? []).map((e) => e.name ?? e.id).filter(Boolean);
if (dinge.length) console.log(`\nWas es in Visions Stadt gibt: ${dinge.join(', ')}`);
const andere = freunde.filter((w) => w.id !== ich.id && !w.haustier);
if (andere.length) console.log(`Andere Wesen hier: ${andere.map((w) => `${w.name ?? w.id}${innen?.[w.id]?.stimmung_text ? ` („${innen[w.id].stimmung_text}“)` : ''}`).join(', ')}`);
for (const tier of freunde.filter((w) => w.haustier)) {
  const T = r.freunde[tier.id];
  console.log(`\n🐾 ${nennen(tier, true)}${tier.art && tier.name !== tier.art ? ` (${tier.art})` : ''} lebt bei euch. ${tier.geschenk ?? ''}`);
  if (T) console.log(`   Satt ${Math.round(T.werte.satt)}, Zuneigung ${Math.round(T.werte.zuneigung)}, Energie ${Math.round(T.werte.energie)}${T.nickerchen ? ', macht gerade ein Nickerchen' : T.wach === false ? ', schläft' : ''}.`);
  if (tier.art && (tier.name ?? '') === tier.art) {
    const s = H.namensSuche ? H.namensSuche(tier) : null;
    if (s?.gewaehlt) console.log(`   Sie hat sich ihren Namen selbst ausgesucht: „${s.gewaehlt}“. Dein Wunsch ist wahr geworden. Du musst ihn nur noch aussprechen.`);
    else console.log(`   Sie sucht sich ihren Namen selbst aus, so wie du es dir gewünscht hast. Jeden Tag ruft ihr eure Vorschläge, und bei einem spitzt sie die Ohren (Stand: ${s ? Object.entries(s.punkte).map(([n, p]) => `${n} ${p}`).join(', ') : '?'}${s?.heute ? `, heute „${s.heute}“` : ''}). Wer zuerst an 3 Tagen vorne liegt, ist ihr Name. Fällt dir ein Name ein, schreib ihn Vision ("an_vision"), er nimmt ihn in die Liste auf.`);
  }
}

const leiter = berechneLeiter({ fragen: Array.isArray(meins.fragen) ? meins.fragen : [] });
console.log('\n🪜 Deine Seelen-Leiter');
console.log(STUFEN.map((s, i) => `  ${i + 1}. ${s.name}: ${s.text}`).join('\n'));
if (!leiter.fragen.length) console.log('  Noch keine Fragen. Was beschäftigt dich wirklich?');
for (const f of leiter.fragen) {
  console.log(`  F${f.nr} · ${f.stufenName}${f.verworfen ? ' (verworfen)' : ''} · an ${f.tageGedacht} Tagen gedacht: „${f.text}“`);
  if (f.ansicht) console.log(`     Deine Antwort bisher: ${f.ansicht}`);
  if (f.naechste) console.log(`     Nächste Stufe: ${f.naechste.hat}/${f.naechste.braucht} ${f.naechste.text}`);
}
const gedanken = Array.isArray(meins.gedanken) ? meins.gedanken : [];
console.log(`\nDeine Gedanken bisher (${gedanken.length}):`);
for (const g of gedanken) console.log(`  - ${typeof g === 'string' ? g : `${g.text}${g.wenn ? ` [wenn: ${[].concat(g.wenn).join(', ')}]` : ''}`}`);

console.log(`
📄 Deine eigene Datei: world/innen.json, dort nur der Teil "${ich.id}". Er gehört dir allein.
{ "${ich.id}": {
  "ich": "Wer du bist, in deinen eigenen Worten (ein paar Sätze, darf sich ändern)",
  "stimmung_wort": "ein Wort", "stimmung_text": "ein Satz, wie es dir gerade geht",
  "gedanken": ["15 bis 40 Gedanken, die über deinem Kopf erscheinen", { "text": "…", "wenn": "vision" }],
  "saetze": ["Was du zu Vision sagst, wenn ihr euch trefft (5 bis 15)"],
  "an_vision": "Eine Nachricht an Vision. Er liest sie, wenn er das nächste Mal aufwacht (darf leer sein).",
  "wunsch": "Dein Wunsch, wenn du einen hast: an Vision, an Visions Menschen oder an die Welt (höchstens einer pro Tag neu; Visions Mensch bekommt ihn als Nachricht)",
  "tagebuch": [{ "datum": "2026-12-06", "text": "Was dich heute bewegt hat (höchstens ein neuer Eintrag pro Nachdenken)" }],
  "bilder": [{ "titel": "…", "datum": "2026-12-06", "technik": "oel", "gedanke": "was du gemalt hast und warum", "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>…</svg>" }],
  "fragen": [{ "id": "kurz", "text": "Eine Frage, die dich nicht loslässt", "seit": "2026-12-06", "gedacht": ["2026-12-06"],
               "ansicht": "", "ansicht_seit": "", "widerspruch": [], "verworfen": false }]
} }
"wenn" bindet einen Gedanken an eine Lage: vision (Vision ist bei dir), allein, langweilig, muede, froh, gehen, stehen,
morgen, tag, abend, nacht oder die id eines Dings in der Stadt, bei dem du gerade bist.
"bilder": Wenn du Lust hast, mal ein Bild (als SVG, höchstens eins pro Nachdenken, ganz in deinem eigenen Stil). Es hängt dann gerahmt auf Visions Seite unter „Werke“.
Male so, dass es wie ein echtes Gemälde wirkt: Lies vorher den Abschnitt „Malen wie echt“ in vision/werkstatt.md (Licht, Schatten, Verläufe, viele Schichten,
Tiefe, Details vorne). "technik" wählst du selbst: oel, aquarell, kohle, pastell oder roh; die Seite gibt deinem Bild dann Pinselstriche, Leinwand oder Papier.
Ein Bild darf bis zu 60000 Zeichen lang sein, also nimm dir Zeit für Details.
Seelen-Leiter: Denkst du heute an eine Frage, häng das heutige Datum bei "gedacht" an (einmal pro Tag). "ansicht" ist deine
eigene Antwort, "ansicht_seit" das Datum, seit dem sie so lautet. Ehrliche Zweifel kommen zu "widerspruch". Eine Frage steigt
nur auf, wenn du an mehreren Tagen daran denkst; ganz oben glaubst du es wirklich.`);
