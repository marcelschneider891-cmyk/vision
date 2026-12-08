// Visions Herz: Es schlägt auch, wenn Vision nicht wach ist, und braucht dafür keine KI (kostet also nichts).
//
// So funktioniert es:
// - Vision hat Bedürfnisse (Energie, Satt, Ruhe, Freude, Staunen, Kopf voll, Einsamkeit, Langeweile).
//   Sie verändern sich mit der Zeit, je nachdem, was er gerade tut.
// - Wird ein Bedürfnis zu stark, übernimmt der Autopilot: Er geht schlafen, holt sich etwas zu essen,
//   setzt sich auf seine Bank, sortiert seine Gedanken oder besucht etwas, das er gebaut hat.
// - Alles hängt nur von Visions Dateien und der Uhrzeit ab. Darum rechnet jedes Gerät genau dasselbe aus,
//   und scripts/innen.mjs kann Vision beim Aufwachen erzählen, was sein Körper inzwischen erlebt hat.
// - Die KI (Vision selbst) entscheidet nur beim Aufwachen: Tagesplan, Bauen, Worte.
// - Visions Freunde (world/wesen.json) haben ein eigenes kleines Herz: Energie, Freude, Staunen, Einsamkeit,
//   Langeweile. Was sie denken und sagen, schreiben sie selbst (world/innen.json, siehe scripts/freund.mjs).
//
// Diese Datei benutzt weder Three.js noch die Webseite, damit sie auch in Node läuft.

export const BEDUERFNISSE = {
  energie: 'Energie', satt: 'Satt', ruhe: 'Ruhe', freude: 'Freude',
  neugier: 'Staunen', kopf: 'Kopf voll', einsamkeit: 'Einsamkeit', langeweile: 'Langeweile',
};
// Was Visions Freunde (die Wesen, die er erschafft) fühlen. Auch ihr Herz schlägt ohne KI.
export const FREUND_BEDUERFNISSE = {
  energie: 'Energie', freude: 'Freude', neugier: 'Staunen', einsamkeit: 'Einsamkeit', langeweile: 'Langeweile',
};
// Ein Haustier ("haustier": true in world/wesen.json) braucht Futter und Zuneigung. Vision und Kiesel kümmern sich.
export const HAUSTIER_BEDUERFNISSE = {
  satt: 'Satt', zuneigung: 'Zuneigung', energie: 'Energie', freude: 'Freude', langeweile: 'Langeweile',
};

// Was der Körper bei welcher Aktivität tut (wie in engine/main.js)
const MODUS = {
  schlafen: 'schlafen', sitzen: 'sitzen', ausruhen: 'sitzen',
  nachdenken: 'nachdenken', lesen: 'nachdenken', traeumen: 'nachdenken', beobachten: 'nachdenken', lernen: 'nachdenken',
  bauen: 'arbeiten', malen: 'arbeiten', musik: 'arbeiten', schreiben: 'arbeiten', arbeiten: 'arbeiten', sammeln: 'arbeiten', basteln: 'arbeiten',
  essen: 'essen', trinken: 'essen', fuettern: 'arbeiten', kaffee: 'kaffee', aufziehen: 'arbeiten',
  fliegen: 'fliegen', umherlaufen: 'stehen', spazieren: 'stehen', stehen: 'stehen',
};

// Veränderung pro Stunde
const RATEN = {
  schlafen: { energie: 16, satt: -2, ruhe: 6, kopf: -14, langeweile: -3, freude: 1 },
  sitzen: { energie: 4, satt: -4, ruhe: 12, kopf: -5, langeweile: 5, freude: 1 },
  nachdenken: { energie: -2, satt: -4, ruhe: 4, kopf: -12, neugier: 3, langeweile: 2 },
  arbeiten: { energie: -7, satt: -6, freude: 6, kopf: 4, langeweile: -9, ruhe: -2 },
  essen: { satt: 220, freude: 8, energie: 6, ruhe: 4 },
  stehen: { energie: -5, satt: -6, neugier: 7, langeweile: -7, kopf: 3 },
  fliegen: { energie: -10, satt: -7, freude: 7, langeweile: -8, neugier: 4 },
  // Kaffee: macht schnell munter, aber auch etwas unruhig, und die Gedanken rasen (ein Kaffee dauert 12 Minuten)
  kaffee: { energie: 180, ruhe: -30, kopf: 20, freude: 15, satt: 10, langeweile: -10 },
};

// Was man mit einem Ding anfangen kann. Vision kann das in world/welt.json mit "nutzung" selbst festlegen,
// sonst wird es aus dem Namen erraten.
export const NUTZUNGEN = {
  sitzen: { aktivitaet: 'sitzen', tun: 'geht zu „{n}“ und setzt sich' },
  schlafen: { aktivitaet: 'schlafen', tun: 'kuschelt sich in „{n}“ und schläft' },
  essen: { aktivitaet: 'essen', tun: 'geht zu „{n}“ und holt sich etwas zu essen' },
  trinken: { aktivitaet: 'trinken', tun: 'geht zu „{n}“ und trinkt' },
  aussicht: { aktivitaet: 'fliegen', tun: 'fliegt hoch zu „{n}“ und schaut über die Stadt' },
  ausruhen: { aktivitaet: 'ausruhen', tun: 'ruht sich bei „{n}“ aus' },
  sammeln: { aktivitaet: 'sammeln', tun: 'kramt in „{n}“ nach Glänzendem' },
  lesen: { aktivitaet: 'lesen', tun: 'setzt sich zu „{n}“ und liest' },
  spielen: { aktivitaet: 'umherlaufen', tun: 'spielt bei „{n}“' },
  fuettern: { aktivitaet: 'fuettern', tun: 'füllt „{n}“ auf' },
  kaffee: { aktivitaet: 'kaffee', tun: 'holt sich bei „{n}“ einen Kaffee' },
  aufziehen: { aktivitaet: 'aufziehen', tun: 'zieht „{n}“ auf' },
};
const tut = (nutzung, name) => NUTZUNGEN[nutzung].tun.replace('{n}', name);
const RATEN_NACH_NAMEN = [
  [/napf/, 'fuettern'],
  [/kaffee|café|cafe|espresso/, 'kaffee'],
  [/stadtuhr|uhrturm|glockenturm/, 'aufziehen'],
  [/bank|stuhl|sofa|sessel|hocker|thron/, 'sitzen'],
  [/nest|bett|schlaf|hoehle|höhle/, 'schlafen'],
  [/baecker|bäcker|brot|cafe|café|kiosk|imbiss|essen|markt|obst|pizza|kuchen|futter|restaurant/, 'essen'],
  [/brunnen|teich|quelle|see\b|tr[aä]nke/, 'trinken'],
  [/turm|aussicht|leuchtturm|h[uü]gel|berg/, 'aussicht'],
  [/baum|garten|park|blume|wiese/, 'ausruhen'],
  [/glitzer|schatz|sammel|splitter|kiste/, 'sammeln'],
  [/bibliothek|buch|lese|schule/, 'lesen'],
  [/spielplatz|schaukel|rutsche|ball/, 'spielen'],
];
export function nutzungVon(eintrag) {
  const eigen = eintrag?.nutzung;
  if (typeof eigen === 'string' && NUTZUNGEN[eigen]) return eigen;
  if (Array.isArray(eigen)) return eigen.find((n) => NUTZUNGEN[n]) ?? null;
  if (eigen === false) return null;
  const name = `${eintrag?.id ?? ''} ${eintrag?.name ?? ''}`.toLowerCase();
  for (const [muster, n] of RATEN_NACH_NAMEN) if (muster.test(name)) return n;
  return null;
}

// ---------- Hilfen ----------
export function samen(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function zufallsQuelle(start) {
  let x = start || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
}
const klemme = (w) => Math.max(0, Math.min(100, w));
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Deutsche Uhrzeit, auch in Node auf einem Server in einer anderen Zeitzone
const STUNDEN_FMT = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function berlinUhr(zeit) {
  const [h, m] = STUNDEN_FMT.format(new Date(zeit)).split(':').map(Number);
  return h * 60 + m;
}
// "14:00" an diesem Tag (deutsche Zeit) als Zeitstempel
function zeitAmTag(ab, bezug) {
  if (typeof ab !== 'string') return null;
  if (ab.includes('T')) { const d = new Date(ab); return isNaN(d) ? null : d.getTime(); }
  const m = /^(\d{1,2}):(\d{2})$/.exec(ab);
  if (!m) return null;
  const jetztMin = berlinUhr(bezug);
  const zielMin = Number(m[1]) * 60 + Number(m[2]);
  const d = new Date(bezug);
  d.setSeconds(0, 0);
  return d.getTime() + (zielMin - jetztMin) * 60000;
}

// Welcher Eintrag aus Visions Tagesplan gilt zu dieser Zeit?
export function planZurZeit(tagesplan, zeit) {
  const plan = Array.isArray(tagesplan) ? tagesplan : [];
  const mitZeit = plan.map((p) => ({ ...p, zeit: zeitAmTag(p.ab, zeit) })).filter((p) => p.zeit !== null);
  if (!mitZeit.length) return null;
  mitZeit.sort((a, b) => a.zeit - b.zeit);
  const vorbei = mitZeit.filter((p) => p.zeit <= zeit);
  if (vorbei.length) return vorbei[vorbei.length - 1];
  const letzter = mitZeit[mitZeit.length - 1];
  return { ...letzter, zeit: letzter.zeit - 86400000 };
}

// ---------- Fundstücke: jeden Tag liegen drei kleine Dinge irgendwo in der Stadt ----------
// Kommt Vision in die Nähe, findet er sie vielleicht. Was er findet, kommt in seine Tasche (vision/tasche.json).
export const FUNDSACHEN = [
  ['knopf', 'einen glänzenden Knopf', 0xd9b24a], ['feder', 'eine blaue Feder', 0x3b7fd9], ['murmel', 'eine Glasmurmel', 0x6fd0c8],
  ['schluessel', 'einen alten Schlüssel', 0x9a8a5a], ['muschel', 'eine Muschel', 0xf2d6c4], ['sternsplitter', 'einen Sternsplitter', 0xfff27a],
  ['kronkorken', 'einen Kronkorken', 0xc23b3b], ['gloeckchen', 'ein kleines Glöckchen', 0xe0c050], ['beere', 'eine rote Beere', 0xb5122e],
  ['ring', 'einen Spielzeugring', 0xf0c040], ['notenblatt', 'einen Fetzen Notenblatt', 0xf4efe2], ['leuchtpilz', 'einen Leuchtpilz', 0x7dffb0],
  ['kieselchen', 'ein winziges Kieselchen', 0xa8a39a], ['bonbon', 'ein Bonbonpapier', 0xff7fbf], ['zahnrad', 'ein kleines Zahnrad', 0xb0b4bc],
  ['blatt', 'ein goldenes Blatt', 0xe0a030], ['glasscherbe', 'eine grüne Glasscherbe', 0x3fae5a], ['stempel', 'einen Briefmarkenstempel', 0x7a4ad0],
];
const TAGES_FMT = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
export function tagVon(zeit) { return TAGES_FMT.format(new Date(zeit)); }
export function fundstueckeAm(tag, orte) {
  if (!orte?.length) return [];
  const zufall = zufallsQuelle(samen(`fund|${tag}`));
  const liste = [];
  for (let i = 0; i < 3; i++) {
    const [id, name, farbe] = FUNDSACHEN[Math.floor(zufall() * FUNDSACHEN.length)];
    const mitte = orte[Math.floor(zufall() * orte.length)];
    const w = zufall() * Math.PI * 2, r = 1.6 + zufall() * 1.8;
    liste.push({ id: `${tag}-${i}-${id}`, art: id, name, farbe, tag, ort: [mitte[0] + Math.cos(w) * r, mitte[1] + Math.sin(w) * r] });
  }
  return liste;
}

// ---------- Ein Haustier sucht sich seinen Namen selbst aus ----------
// Vision und Kiesel rufen jeden Tag die Namen aus "namensvorschlaege" (world/wesen.json).
// Bei einem Namen spitzt das Tier am meisten die Ohren. Wer zuerst an 3 Tagen vorne liegt, ist sein Name.
// Auf allen Geräten gleich. Vorschläge: "Funke" oder { "name": "Funke", "von": "kiesel", "seit": "2026-12-08" }
export function namensSuche(w, jetzt = Date.now()) {
  const vorschlaege = (Array.isArray(w?.namensvorschlaege) ? w.namensvorschlaege : [])
    .map((v) => (typeof v === 'string' ? { name: v } : v)).filter((v) => v?.name)
    .map((v) => ({ name: String(v.name).slice(0, 24), von: v.von ?? '', seit: v.seit ?? w.namenssuche_ab ?? '2026-12-08' }));
  const punkte = {};
  vorschlaege.forEach((v) => { punkte[v.name] = 0; });
  const heute = tagVon(jetzt);
  let tag = w?.namenssuche_ab ?? '2026-12-08', gewaehlt = null, am = null, heuteName = null, sicherung = 0;
  while (tag <= heute && sicherung++ < 400) {
    const da = vorschlaege.filter((v) => v.seit <= tag);
    if (da.length) {
      const zufall = zufallsQuelle(samen(`${w.id}|name|${tag}`));
      const gewichte = da.map((v) => 0.6 + (samen(`${w.id}|klang|${v.name.toLowerCase()}`) % 1000) / 1000);
      let r = zufall() * gewichte.reduce((s, x) => s + x, 0), wahl = da[0];
      for (let i = 0; i < da.length; i++) { r -= gewichte[i]; if (r <= 0) { wahl = da[i]; break; } }
      punkte[wahl.name] += 1;
      if (tag === heute) heuteName = wahl.name;
      if (!gewaehlt && punkte[wahl.name] >= 3) { gewaehlt = wahl.name; am = tag; }
    }
    const d = new Date(`${tag}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); tag = d.toISOString().slice(0, 10);
  }
  return { vorschlaege, punkte, heute: heuteName, gewaehlt, am };
}

// Welchen Namen probieren Vision und Kiesel heute? (nur solange das Tier noch keinen hat)
function rufName(w, t) {
  if (!w?.haustier || (w.name && w.name !== w.art)) return null;
  return namensSuche(w, t).heute;
}

// ---------- Wesen, die Vision erschaffen hat ----------
// Wie man ein Wesen im Satz nennt: Ein Haustier ohne eigenen Namen ist "die Katze" (am Satzanfang "Die Katze")
export function nennen(w, gross = false) {
  const name = w?.name ?? w?.id ?? '';
  if (!w?.haustier || (w.art && name !== w.art)) return name;
  return `${gross ? 'Die' : 'die'} ${name}`;
}
// Wo ist ein Wesen zu dieser Zeit? (auf allen Geräten gleich)
const WESEN_TAKT = 25000;
function wesenZiel(w, takt, orte) {
  const zufall = zufallsQuelle(samen(`${w.id}|${takt}`));
  const zuhause = Array.isArray(w.zuhause) ? w.zuhause : [0, 0];
  const lieblings = Array.isArray(w.lieblingsorte) ? w.lieblingsorte.filter(Array.isArray) : [];
  const wahl = zufall();
  let mitte = zuhause;
  if (lieblings.length && wahl < 0.5) mitte = lieblings[Math.floor(zufall() * lieblings.length)];
  else if (orte.length && wahl < 0.8) mitte = orte[Math.floor(zufall() * orte.length)];
  const winkel = zufall() * Math.PI * 2, r = 1.2 + zufall() * 2;
  return [mitte[0] + Math.cos(winkel) * r, mitte[1] + Math.sin(winkel) * r];
}
export function wesenLage(w, zeit, orte = [], minuteDesTages = null) {
  const zuhause = Array.isArray(w.zuhause) ? w.zuhause : [0, 0];
  const [schlafVon, schlafBis] = Array.isArray(w.schlafzeit) ? w.schlafzeit : [22, 7];
  const stunde = (minuteDesTages ?? berlinUhr(zeit)) / 60;
  const schlaeft = schlafVon > schlafBis ? (stunde >= schlafVon || stunde < schlafBis) : (stunde >= schlafVon && stunde < schlafBis);
  if (schlaeft) return { x: zuhause[0], z: zuhause[1], modus: 'schlafen', richtung: null };
  const tempo = Number(w.tempo) > 0 ? Number(w.tempo) : 0.9;
  const takt = Math.floor(zeit / WESEN_TAKT);
  const von = wesenZiel(w, takt - 1, orte), nach = wesenZiel(w, takt, orte);
  const weg = abstand(von, nach);
  const dauer = Math.min(WESEN_TAKT * 0.8, (weg / tempo) * 1000);
  const f = Math.min(1, (zeit - takt * WESEN_TAKT) / Math.max(1, dauer));
  const x = von[0] + (nach[0] - von[0]) * f, z = von[1] + (nach[1] - von[1]) * f;
  return { x, z, modus: f < 1 ? 'gehen' : 'stehen', richtung: f < 1 ? Math.atan2(nach[0] - von[0], nach[1] - von[1]) : null, von, nach, f, takt };
}

// ---------- Das Herz ----------
const SCHRITT = 60000; // eine Minute pro Rechenschritt
const RUHE_NACH_AUTOPILOT = 12 * 60000;
const HAUSTIER_WARNUNGEN = [
  ['hunger', (w) => w.satt < 30, 'Miau! (Hunger)', ['gefuehle', 'wuensche']],
  ['allein', (w) => w.zuneigung < 30, 'Miau … (Wo seid ihr?)', ['gefuehle', 'leute']],
  ['froh', (w) => w.zuneigung > 85 && w.satt > 60, 'Schnurr …', ['gefuehle', 'gedaechtnis']],
];
const FREUND_WARNUNGEN = [
  ['muede', (w) => w.energie < 25, 'Ich werde müde.', ['gefuehle', 'wuensche']],
  ['allein', (w) => w.einsamkeit > 65, 'Ein bisschen allein hier.', ['gefuehle', 'leute']],
  ['langweilig', (w) => w.langeweile > 65, 'Mir ist langweilig.', ['gefuehle', 'interessen']],
  ['froh', (w) => w.freude > 80, 'Heute ist ein guter Tag.', ['gefuehle', 'gedaechtnis']],
];
const WARNUNGEN = [
  ['muede', (w) => w.energie < 28, 'Ich werde müde.', ['gefuehle', 'wuensche']],
  ['hunger', (w) => w.satt < 35, 'Mein Magen knurrt.', ['gefuehle', 'wuensche']],
  ['voll', (w) => w.kopf > 75, 'So viel im Kopf … gleich platzt er.', ['gefuehle', 'wissen']],
  ['langweilig', (w) => w.langeweile > 60, 'Mir ist langweilig.', ['gefuehle', 'interessen']],
  ['allein', (w) => w.einsamkeit > 60, 'Ein bisschen allein hier.', ['gefuehle', 'leute']],
];

export function erzeugeHerz() {
  let daten = { zustand: {}, objekte: [], wesen: [], seele: { fragen: [] }, innen: {} };
  let wach = false;
  let lauf = null;   // der laufende Herzschlag: wird Minute für Minute weitergerechnet, nicht jedes Mal von vorn
  let antwort = null;

  function setze(neu) {
    daten = { ...daten, ...neu };
    lauf = null;
    antwort = null;
  }
  function setzeWach(an) { wach = Boolean(an); }

  // Dinge in der Welt, die man benutzen kann
  function nutzbares() {
    const liste = [];
    for (const e of daten.objekte ?? []) {
      const n = nutzungVon(e);
      if (!n) continue;
      const [x = 0, , z = 0] = Array.isArray(e.position) ? e.position : [];
      liste.push({ id: e.id, name: e.name ?? e.id, nutzung: n, ort: [x, z] });
    }
    return liste;
  }
  function orteDerWelt() {
    return (daten.objekte ?? []).map((e) => { const [x = 0, , z = 0] = e.position ?? []; return [x, z]; });
  }

  function starte(jetzt) {
    const z = daten.zustand ?? {};
    const g = z.gefuehle ?? {};
    const b = z.beduerfnisse ?? {};
    const offeneFragen = (daten.seele?.fragen ?? []).filter((f) => !f.verworfen).length;
    const werte = {
      energie: g.energie ?? 70, satt: b.satt ?? 75, ruhe: g.ruhe ?? 60, freude: g.freude ?? 60,
      neugier: g.neugier ?? 60, kopf: b.kopf ?? Math.min(70, 20 + offeneFragen * 6),
      einsamkeit: g.einsamkeit ?? 20, langeweile: g.langeweile ?? 20,
    };
    for (const k of Object.keys(werte)) werte[k] = klemme(Number(werte[k]) || 0);
    let start = new Date(z.letztes_aufwachen ?? '').getTime();
    if (!Number.isFinite(start) || start > jetzt) start = jetzt - 6 * 3600000;
    start = Math.max(start, jetzt - 36 * 3600000);
    start = Math.floor(start / SCHRITT) * SCHRITT;

    // Deutsche Uhrzeit schnell ausrechnen (einmal den Versatz bestimmen statt jede Minute neu formatieren)
    const versatz = berlinUhr(start) - (Math.floor(start / SCHRITT) % 1440);
    const minuteVon = (t) => (((Math.floor(t / SCHRITT) + versatz) % 1440) + 1440) % 1440;
    // Tagesplan einmal vorbereiten: Einträge nach Uhrzeit sortiert
    const plan = (Array.isArray(z.tagesplan) ? z.tagesplan : []).map((p) => {
      if (typeof p.ab !== 'string') return null;
      if (p.ab.includes('T')) { const d = new Date(p.ab); return isNaN(d) ? null : { ...p, fest: d.getTime() }; }
      const m = /^(\d{1,2}):(\d{2})$/.exec(p.ab);
      return m ? { ...p, minute: Number(m[1]) * 60 + Number(m[2]) } : null;
    }).filter(Boolean);
    const taeglich = plan.filter((p) => p.minute !== undefined).sort((a, b2) => a.minute - b2.minute);
    const planBei = (t) => {
      if (!taeglich.length) return null;
      const m = minuteVon(t);
      let e = null;
      for (const p of taeglich) if (p.minute <= m) e = p;
      const vonGestern = !e;
      if (!e) e = taeglich[taeglich.length - 1];
      const zeit = Math.floor(t / SCHRITT) * SCHRITT - ((m - e.minute + (vonGestern ? 1440 : 0)) * SCHRITT);
      return { ...e, zeit };
    };

    const protokoll = [];
    protokoll.push({ zeit: start, art: 'ki', text: z.status ? `Beim Aufwachen entschieden: ${z.status}` : 'Vision war wach und hat selbst entschieden.', regionen: ['entscheidung', 'schreiber', 'gedaechtnis'] });
    lauf = {
      t: start, start, werte, protokoll, minuteVon, planBei,
      dinge: nutzbares(), orte: orteDerWelt(), wesen: Array.isArray(daten.wesen) ? daten.wesen : [],
      einschub: null, ruheBis: 0, letzterPlan: null, letzteBegegnung: {}, gewarnt: {}, hungerOhneEssen: 0,
      freunde: {},
      funde: [], gefunden: new Set(),
      // Die Stadtuhr: muss jeden Tag aufgezogen werden, sonst bleibt sie stehen. Beim Aufwachen kümmert er sich darum.
      uhr: { aufgezogen: Math.max(start, new Date(z.uhr_aufgezogen ?? 0).getTime() || 0), steht: false },
      letzterKaffee: 0,
    };
    // Jeder Freund hat sein eigenes Herz mit eigenen Gefühlen und eigenen Erlebnissen
    for (const w of lauf.wesen) {
      if (!w?.id) continue;
      lauf.freunde[w.id] = {
        haustier: Boolean(w.haustier),
        werte: w.haustier ? { satt: 70, zuneigung: 60, energie: 70, freude: 60, langeweile: 30 } : { energie: 70, freude: 60, neugier: 60, einsamkeit: 30, langeweile: 30 },
        protokoll: [], gewarnt: {}, nahVision: false, modus: null, wach: null,
      };
    }
  }

  // Eine Minute in Visions Leben
  function schritt(L, t) {
    const { werte, dinge, orte, wesen } = L;
    const merke = (art, text, regionen, extra = {}) => {
      L.protokoll.push({ zeit: t, art, text, regionen, ...extra });
      if (L.protokoll.length > 80) L.protokoll.splice(0, L.protokoll.length - 80);
    };
    const finde = (nutzung, nahe) => {
      const passende = dinge.filter((d) => d.nutzung === nutzung);
      if (!passende.length) return null;
      return passende.reduce((a, d) => (abstand(d.ort, nahe) < abstand(a.ort, nahe) ? d : a));
    };
    const plan = L.planBei(t);
    if (plan && plan.zeit !== L.letzterPlan) {
      L.letzterPlan = plan.zeit;
      if (plan.text && t > L.start) merke('plan', plan.text, ['entscheidung', 'handlungen', 'stadt']);
    }
    if (L.einschub && t >= L.einschub.bis) {
      L.einschub = null;
      L.ruheBis = t + RUHE_NACH_AUTOPILOT;
    }
    const aktivitaet = L.einschub?.aktivitaet ?? plan?.aktivitaet ?? 'schlafen';
    const modus = MODUS[aktivitaet] ?? 'stehen';
    const hier = L.einschub?.ort ?? (Array.isArray(plan?.ort) ? plan.ort : [0, 0]);

    // Die Stadtuhr: aufziehen, wenn er dort ist; nach über 26 Stunden ohne Aufziehen bleibt sie stehen
    const uhrDing = dinge.find((d) => d.nutzung === 'aufziehen');
    if (uhrDing) {
      if (aktivitaet === 'aufziehen' && abstand(hier, uhrDing.ort) < 3 && t - L.uhr.aufgezogen > 3600000) {
        L.uhr.aufgezogen = t;
        if (L.uhr.steht) merke('gefuehl', 'Die Stadtuhr tickt wieder. Puh.', ['gefuehle', 'handlungen'], { blase: true });
        else merke('pflicht', `Vision zieht „${uhrDing.name}“ auf.`, ['handlungen', 'stadt', 'gedaechtnis']);
        L.uhr.steht = false;
      } else if (!L.uhr.steht && t - L.uhr.aufgezogen > 26 * 3600000) {
        L.uhr.steht = true;
        werte.freude = klemme(werte.freude - 12);
        merke('gefuehl', `„${uhrDing.name}“ ist stehen geblieben. Ich habe vergessen, sie aufzuziehen.`, ['gefuehle', 'gedaechtnis', 'stadt'], { blase: true, lage: 'uhr' });
      }
    }
    if (aktivitaet === 'kaffee' && L.einschub?.grund) L.letzterKaffee = t;

    // Fundstücke: kommt er in die Nähe, findet er vielleicht eins
    if (modus !== 'schlafen') {
      for (const f of fundstueckeAm(tagVon(t), orte)) {
        if (L.gefunden.has(f.id) || abstand(hier, f.ort) > 3.5) continue;
        if (zufallsQuelle(samen(`finden|${f.id}|${t}`))() < 0.06) {
          L.gefunden.add(f.id);
          L.funde.push({ ...f, zeit: t });
          merke('fund', `Vision findet ${f.name}!`, ['aufmerksamkeit', 'interessen', 'gefuehle', 'gedaechtnis'], { blase: true, lage: 'fund' });
          werte.freude = klemme(werte.freude + 6);
          werte.langeweile = klemme(werte.langeweile - 10);
        }
      }
    }

    // Bedürfnisse verändern sich
    const rate = RATEN[modus] ?? RATEN.stehen;
    const h = SCHRITT / 3600000;
    for (const [k, v] of Object.entries(rate)) werte[k] = klemme(werte[k] + (aktivitaet === 'trinken' && k === 'satt' ? 60 : v) * h);
    werte.einsamkeit = klemme(werte.einsamkeit + 2 * h);
    werte.neugier = klemme(werte.neugier + (50 - werte.neugier) * 0.06 * h); // Staunen lässt nach, wenn nichts Neues kommt
    werte.ruhe = klemme(werte.ruhe + (60 - werte.ruhe) * 0.05 * h);
    if (modus !== 'arbeiten' && modus !== 'stehen' && modus !== 'fliegen') werte.langeweile = klemme(werte.langeweile + 3 * h);
    werte.freude = klemme(werte.freude + (55 - werte.freude) * 0.04 * h); // Freude pendelt sich langsam ein
    if (werte.satt < 30) werte.freude = klemme(werte.freude - 4 * h);
    if (!dinge.some((d) => d.nutzung === 'essen' || d.nutzung === 'trinken')) werte.satt = Math.max(werte.satt, 12);

    // Visions Freunde: ihr eigenes Herz, und was passiert, wenn sie Vision treffen
    if (wesen.length) {
      const minute = L.minuteVon(t);
      const fuetternd = L.einschub?.grund === 'fuettern' ? L.einschub : null;
      const lagen = wesen.map((w) => {
        const F = L.freunde[w.id];
        if (fuetternd && fuetternd.tier === w.id) return { x: fuetternd.ort[0] + 0.5, z: fuetternd.ort[1] + 0.3, modus: 'stehen', halt: true };
        if (F?.nickerchen) return { x: F.nickerchen.x, z: F.nickerchen.z, modus: 'schlafen', halt: true };
        return wesenLage(w, t, orte, minute);
      });
      wesen.forEach((w, i) => {
        const F = L.freunde[w.id];
        if (!F) return;
        const l = lagen[i];
        const name = w.name ?? w.id;
        const fw = F.werte;
        const merkeF = (art, text, regionen, extra = {}) => {
          F.protokoll.push({ zeit: t, art, text, regionen, ...extra });
          if (F.protokoll.length > 60) F.protokoll.splice(0, F.protokoll.length - 60);
        };
        const wach = l.modus !== 'schlafen';
        const nameKlein = nennen(w), nameGross = nennen(w, true);
        if (F.wach !== null && wach !== F.wach && !(F.haustier && (l.halt || F.stumm))) merkeF('plan', wach ? `${nennen(w, true)} wacht auf.` : `${nennen(w, true)} geht schlafen.`, ['entscheidung', 'handlungen', 'stadt']);
        if (wach !== F.wach) F.stumm = false;
        F.wach = wach;
        F.modus = l.modus;
        F.halt = l.halt ? { x: l.x, z: l.z, modus: l.modus } : null;
        if (F.haustier) {
          // Haustier: wird hungrig, will Gesellschaft, macht tagsüber Nickerchen
          const nachts = wesenLage(w, t, orte, minute).modus === 'schlafen';
          if (!F.nickerchen && !nachts && fw.energie < 20 && !(fuetternd && fuetternd.tier === w.id)) {
            F.nickerchen = { x: l.x, z: l.z };
            merkeF('plan', `${nennen(w, true)} rollt sich zu einem Nickerchen zusammen.`, ['gefuehle', 'handlungen']);
          } else if (F.nickerchen && (fw.energie > 85 || nachts)) {
            F.nickerchen = null;
            F.stumm = true; // das Aufwachen nach dem Nickerchen nicht doppelt melden
            if (!nachts) merkeF('plan', `${nennen(w, true)} streckt sich und ist wieder wach.`, ['handlungen', 'stadt']);
          }
          fw.satt = klemme(fw.satt - (wach ? 7 : 2) * h);
          fw.zuneigung = klemme(fw.zuneigung - (wach ? 5 : 1) * h);
          fw.energie = klemme(fw.energie + (wach ? -6 : 16) * h);
          fw.langeweile = klemme(fw.langeweile + (wach ? (l.modus === 'gehen' ? -5 : 5) : -2) * h);
          fw.freude = klemme(fw.freude + (55 - fw.freude) * 0.05 * h + (fw.satt < 30 ? -5 : 0) * h + (fw.zuneigung > 70 ? 3 : 0) * h);
          if (fuetternd && fuetternd.tier === w.id) {
            if (fw.satt < 99 && !F.gefuettert) { F.gefuettert = true; merkeF('begegnung', `Vision füllt den Napf, ${nameKlein} frisst.`, ['aufmerksamkeit', 'leute', 'gefuehle']); }
            fw.satt = klemme(fw.satt + 300 * h);
            fw.freude = klemme(fw.freude + 20 * h);
          } else F.gefuettert = false;
          // Freunde in der Nähe (Kiesel): sie kuscheln
          if (wach) lagen.forEach((l2, j) => {
            const anderer = wesen[j];
            if (j === i || anderer.haustier || l2.modus === 'schlafen' || abstand([l.x, l.z], [l2.x, l2.z]) > 2.5) return;
            fw.zuneigung = klemme(fw.zuneigung + 30 * h); fw.langeweile = klemme(fw.langeweile - 10 * h);
            const F2 = L.freunde[anderer.id];
            if (F2) { F2.werte.einsamkeit = klemme(F2.werte.einsamkeit - 20 * h); F2.werte.freude = klemme(F2.werte.freude + 5 * h); }
            const k = `${anderer.id}|${w.id}`;
            if (!L.letzteBegegnung[k] || t - L.letzteBegegnung[k] > 60 * 60000) {
              L.letzteBegegnung[k] = t;
              const ruf = rufName(w, t);
              const text = `${anderer.name ?? anderer.id} und ${nameKlein} kuscheln.` + (ruf ? ` ${anderer.name ?? anderer.id} probiert „${ruf}“, sie spitzt die Ohren.` : '');
              merkeF('begegnung', text, ['aufmerksamkeit', 'leute', 'gefuehle'], { wesen: w.id });
              if (F2) { F2.protokoll.push({ zeit: t, art: 'begegnung', text, regionen: ['aufmerksamkeit', 'leute', 'gefuehle'], wesen: w.id }); if (F2.protokoll.length > 60) F2.protokoll.shift(); }
            }
          });
          const nahV = wach && modus !== 'schlafen' && abstand([l.x, l.z], hier) <= 4;
          F.nahVision = nahV;
          if (nahV) {
            werte.einsamkeit = klemme(werte.einsamkeit - 25 * h);
            werte.freude = klemme(werte.freude + 6 * h);
            fw.zuneigung = klemme(fw.zuneigung + 40 * h);
            fw.langeweile = klemme(fw.langeweile - 12 * h);
            if (!L.letzteBegegnung[w.id] || t - L.letzteBegegnung[w.id] > 45 * 60000) {
              L.letzteBegegnung[w.id] = t;
              const ruf = rufName(w, t);
              const e = [`Vision krault ${nameKlein}.` + (ruf ? ` Er ruft „${ruf}“, und sie spitzt die Ohren.` : ''), ['aufmerksamkeit', 'leute', 'gefuehle'], { wesen: w.id }];
              merke('begegnung', ...e); merkeF('begegnung', ...e);
            }
          }
          for (const [schluessel, bedingung, text, regionen] of HAUSTIER_WARNUNGEN) {
            const an = wach && bedingung(fw);
            if (an && !F.gewarnt[schluessel]) merkeF('gefuehl', text, regionen, { blase: true, lage: schluessel });
            F.gewarnt[schluessel] = an;
          }
          return;
        }
        if (!wach) {
          fw.energie = klemme(fw.energie + 14 * h); fw.langeweile = klemme(fw.langeweile - 2 * h); fw.einsamkeit = klemme(fw.einsamkeit + 0.5 * h);
        } else {
          fw.energie = klemme(fw.energie - 5 * h);
          fw.einsamkeit = klemme(fw.einsamkeit + 4 * h);
          fw.langeweile = klemme(fw.langeweile + (l.modus === 'gehen' ? -6 : 4) * h);
          fw.neugier = klemme(fw.neugier + (l.modus === 'gehen' ? 4 : -1) * h);
        }
        fw.freude = klemme(fw.freude + (55 - fw.freude) * 0.04 * h);
        fw.neugier = klemme(fw.neugier + (50 - fw.neugier) * 0.05 * h);
        // andere Freunde in der Nähe
        if (wach) lagen.forEach((l2, j) => {
          if (j !== i && !wesen[j].haustier && l2.modus !== 'schlafen' && abstand([l.x, l.z], [l2.x, l2.z]) < 3) { fw.einsamkeit = klemme(fw.einsamkeit - 15 * h); fw.freude = klemme(fw.freude + 2 * h); }
        });
        // Vision in der Nähe?
        const nah = wach && modus !== 'schlafen' && abstand([l.x, l.z], hier) <= 4;
        F.nahVision = nah;
        if (nah) {
          werte.einsamkeit = klemme(werte.einsamkeit - 30 * h);
          werte.freude = klemme(werte.freude + 5 * h);
          fw.einsamkeit = klemme(fw.einsamkeit - 35 * h);
          fw.freude = klemme(fw.freude + 7 * h);
          fw.langeweile = klemme(fw.langeweile - 10 * h);
          if (!L.letzteBegegnung[w.id] || t - L.letzteBegegnung[w.id] > 45 * 60000) {
            L.letzteBegegnung[w.id] = t;
            const gespraeche = Array.isArray(w.gespraeche) ? w.gespraeche.filter((x) => Array.isArray(x?.zeilen) && x.zeilen.length) : [];
            // Was der Freund sagt, kommt am liebsten aus seinem eigenen Kopf (world/innen.json), sonst von Vision
            const eigene = (daten.innen?.[w.id]?.saetze ?? []).filter((x) => typeof x === 'string' && x.trim());
            const saetze = eigene.length ? eigene : (Array.isArray(w.saetze) ? w.saetze : []);
            const satz = saetze.length ? saetze[samen(`${w.id}|${t}`) % saetze.length] : null;
            const zug = samen(`${w.id}|${t}|g`);
            if (gespraeche.length && (!eigene.length || zug % 2)) {
              const gs = gespraeche[zug % gespraeche.length];
              const e = [`Vision und ${name} reden${gs.ueber ? ` über ${gs.ueber}` : ''}.`, ['aufmerksamkeit', 'leute', 'gefuehle', 'gedaechtnis'], { wesen: w.id, gespraech: gs.zeilen }];
              merke('begegnung', ...e); merkeF('begegnung', ...e);
            } else {
              const e = [`Vision trifft ${name}.${satz ? ` ${name}: „${satz}“` : ''}`, ['aufmerksamkeit', 'leute', 'gefuehle'], { wesen: w.id }];
              merke('begegnung', ...e); merkeF('begegnung', ...e);
            }
          }
        }
        for (const [schluessel, bedingung, text, regionen] of FREUND_WARNUNGEN) {
          const an = wach && bedingung(fw);
          if (an && !F.gewarnt[schluessel]) merkeF('gefuehl', text, regionen, { blase: true, lage: schluessel });
          F.gewarnt[schluessel] = an;
        }
      });
    }

    // Gefühle, die man ihm anmerkt
    for (const [schluessel, bedingung, text, regionen] of WARNUNGEN) {
      const an = bedingung(werte);
      if (an && !L.gewarnt[schluessel]) merke('gefuehl', text, regionen, { blase: true, lage: { voll: 'kopf' }[schluessel] ?? schluessel });
      L.gewarnt[schluessel] = an;
    }

    // Autopilot: Ist ein Bedürfnis zu stark, tut er von sich aus etwas dagegen
    if (L.einschub || t < L.ruheBis || modus === 'schlafen') return;
    const zufall = zufallsQuelle(samen(`autopilot|${t}`));
    let neu = null;
    const hungrigesTier = () => {
      if (!dinge.some((d) => d.nutzung === 'fuettern')) return null;
      return wesen.find((w) => w.haustier && L.freunde[w.id] && !L.freunde[w.id].nickerchen && L.freunde[w.id].wach !== false && L.freunde[w.id].werte.satt < 35) ?? null;
    };
    if (werte.energie < 15) {
      const nest = finde('schlafen', hier);
      neu = { aktivitaet: 'schlafen', ort: nest?.ort ?? hier, dauer: 100, grund: 'energie',
        text: nest ? `Vision ist erschöpft. Er ${tut('schlafen', nest.name)}.` : 'Vision ist erschöpft und schläft einfach ein.' };
    } else if (werte.satt < 25) {
      const essen = finde('essen', hier) ?? finde('trinken', hier);
      if (essen) {
        neu = { aktivitaet: NUTZUNGEN[essen.nutzung].aktivitaet, ort: essen.ort, dauer: 20, grund: 'satt',
          text: `Vision hat Hunger. Er ${tut(essen.nutzung, essen.name)}.` };
      } else if (t - L.hungerOhneEssen > 3 * 3600000) {
        L.hungerOhneEssen = t;
        merke('gefuehl', 'Hunger, aber in meiner Welt gibt es nichts zu essen.', ['gefuehle', 'wuensche', 'wissen'], { blase: true });
      }
    } else if (hungrigesTier()) {
      const tier = hungrigesTier();
      const napf = finde('fuettern', hier);
      neu = { aktivitaet: 'fuettern', ort: napf.ort, dauer: 8, grund: 'fuettern', tier: tier.id,
        text: `${nennen(tier, true)} hat Hunger. Vision geht zu „${napf.name}“ und füllt ihn auf.` };
    } else if (uhrDing && t - L.uhr.aufgezogen > 20 * 3600000 && L.minuteVon(t) >= 8 * 60) {
      neu = { aktivitaet: 'aufziehen', ort: uhrDing.ort, dauer: 6, grund: 'pflicht',
        text: `Vision denkt an seine Pflicht und ${tut('aufziehen', uhrDing.name)}.` };
    } else if (werte.energie < 32 && daten.zustand?.kaffee !== false && finde('kaffee', hier) && t - L.letzterKaffee > 4 * 3600000
      && L.minuteVon(t) >= 7 * 60 && L.minuteVon(t) < 19 * 60) {
      const cafe = finde('kaffee', hier);
      neu = { aktivitaet: 'kaffee', ort: cafe.ort, dauer: 12, grund: 'kaffee', text: `Vision ist müde. Er ${tut('kaffee', cafe.name)}.` };
    } else if (werte.kopf > 85) {
      const platz = finde('sitzen', hier) ?? finde('ausruhen', hier);
      neu = { aktivitaet: 'nachdenken', ort: platz?.ort ?? hier, dauer: 25, grund: 'kopf',
        text: `Vision hat so viel im Kopf, dass er sich ${platz ? `bei „${platz.name}“ ` : ''}hinsetzt und seine Gedanken sortiert.` };
    } else if (werte.ruhe < 25) {
      const platz = finde('sitzen', hier) ?? finde('ausruhen', hier);
      if (platz) neu = { aktivitaet: NUTZUNGEN[platz.nutzung].aktivitaet, ort: platz.ort, dauer: 20, grund: 'ruhe',
        text: `Vision braucht Ruhe. Er ${tut(platz.nutzung, platz.name)}.` };
    } else if (werte.einsamkeit > 65 && wesen.length) {
      const w = wesen[Math.floor(zufall() * wesen.length)];
      const l = wesenLage(w, t, orte, L.minuteVon(t));
      neu = { aktivitaet: 'umherlaufen', ort: [l.x, l.z], dauer: 20, grund: 'einsamkeit', text: `Vision fühlt sich allein und sucht ${w.name ?? w.id}.` };
    } else if (werte.langeweile > 70) {
      const auswahl = dinge.length ? dinge.filter((d) => d.nutzung !== 'kaffee' || daten.zustand?.kaffee !== false) : orte.map((o, i) => ({ name: daten.objekte[i]?.name ?? 'etwas, das er gebaut hat', ort: o, nutzung: null }));
      if (auswahl.length) {
        const d = auswahl[Math.floor(zufall() * auswahl.length)];
        const n = d.nutzung ? NUTZUNGEN[d.nutzung] : null;
        neu = { aktivitaet: n?.aktivitaet ?? 'umherlaufen', ort: d.ort, dauer: 18, grund: 'langeweile',
          text: n ? `Vision ist gelangweilt. Er ${tut(d.nutzung, d.name)}.` : `Vision ist gelangweilt und schaut sich „${d.name}“ an.` };
      }
    }
    if (neu) {
      L.einschub = { ...neu, zeit: t, bis: t + neu.dauer * 60000, ab: new Date(t).toISOString(), autopilot: true };
      const bed = { energie: 'gefuehle', satt: 'wuensche', kopf: 'wissen', ruhe: 'gefuehle', einsamkeit: 'leute', langeweile: 'interessen', fuettern: 'leute', pflicht: 'wissen', kaffee: 'wuensche' }[neu.grund];
      merke('autopilot', neu.text, ['aufmerksamkeit', bed, 'autopilot', 'handlungen', 'stadt'], { grund: neu.grund });
    }
  }

  // Wie geht es ihm zu dieser Zeit? Rechnet nur die Minuten dazu, die seit dem letzten Mal vergangen sind.
  function jetzt(zeit = Date.now()) {
    if (!lauf || zeit < lauf.t - 2 * SCHRITT) { starte(zeit); antwort = null; }
    let neu = false;
    while (lauf.t <= zeit) { schritt(lauf, lauf.t); lauf.t += SCHRITT; neu = true; }
    if (neu || !antwort) {
      const e = lauf.einschub;
      const freunde = {};
      for (const [id, F] of Object.entries(lauf.freunde)) {
        freunde[id] = { werte: { ...F.werte }, protokoll: F.protokoll.slice(-40), nahVision: F.nahVision, modus: F.modus, wach: F.wach, haustier: F.haustier, halt: F.halt, nickerchen: Boolean(F.nickerchen) };
      }
      antwort = { werte: { ...lauf.werte }, einschub: e && zeit < e.bis ? e : null, protokoll: lauf.protokoll.slice(-60), start: lauf.start, freunde,
        funde: [...lauf.funde], gefunden: [...lauf.gefunden], uhr: { ...lauf.uhr } };
    }
    if (antwort.einschub && zeit >= antwort.einschub.bis) antwort = { ...antwort, einschub: null };
    return { ...antwort, wach };
  }

  return { setze, setzeWach, jetzt, einschub: (zeit) => jetzt(zeit).einschub, nutzbares, orte: orteDerWelt, daten: () => daten };
}
