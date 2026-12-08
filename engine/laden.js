// Visions Laden: Er bietet seine Werke an (Bilder, Texte, Musik, eigene Angebote), und Leute aus seiner Welt kaufen sie.
// Angezeigt in Euro, aber alles ist Spielgeld: nichts wird wirklich verkauft, die Käufer sind ausgedacht.
// Alles hängt nur von seinen Dateien und der Uhrzeit ab (gleicher Zufall auf allen Geräten), darum sehen alle Besucher
// dieselben Zahlen, und scripts/innen.mjs kann Vision beim Aufwachen erzählen, was er verkauft hat.
// Diese Datei benutzt weder Three.js noch die Webseite, damit sie auch in Node läuft.

const STUNDE = 3600000;
function samen(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function zufallsQuelle(start) {
  let x = start || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
}
const STUNDE_FMT = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23', weekday: 'short' });

export const WAEHRUNG = { name: 'Euro', kurz: '€', spielgeld: true };
export const betrag = (x) => `${(Math.round(x * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${WAEHRUNG.kurz}`;

const VORNAMEN = ['Lena', 'Jonas', 'Mia', 'Paul', 'Emma', 'Ben', 'Hanna', 'Elias', 'Lea', 'Noah', 'Clara', 'Finn', 'Ida', 'Leon', 'Frieda', 'Theo', 'Marie', 'Oskar', 'Greta', 'Karl', 'Nele', 'Anton', 'Lotte', 'Emil', 'Mila', 'Jakob', 'Ronja', 'Moritz', 'Zoe', 'Henri'];
const ORTE = ['Moosbach', 'Lindental', 'Kieselfeld', 'Sternau', 'Rabenstein', 'Nebelhain', 'Glockenau', 'Funkenwald', 'Mühlbrück', 'Seewinkel', 'Birkenhöhe', 'Laternendorf', 'Wolkenried', 'Silberbach'];
const STANDARD_PREIS = { bild: 24, text: 6, musik: 9, druck: 18, postkarte: 3.5 };

// Was gibt es zu kaufen? Vision legt es in vision/laden.json fest; ohne Angaben sind alle seine Werke im Angebot.
export function ladenAngebote(laden = {}, werke = []) {
  const eigene = Array.isArray(laden.angebote) ? laden.angebote : [];
  const liste = [];
  const ausgeschlossen = new Set(Array.isArray(laden.nicht_verkaufen) ? laden.nicht_verkaufen : []);
  for (const w of werke) {
    if (!w?.id || ausgeschlossen.has(w.id)) continue;
    const e = eigene.find((a) => a.werk === w.id) ?? {};
    liste.push({
      id: w.id, werk: w.id, titel: e.titel ?? w.titel ?? w.id, typ: e.typ ?? w.typ ?? 'bild',
      preis: Number(e.preis) > 0 ? Number(e.preis) : STANDARD_PREIS[w.typ] ?? 10,
      auflage: Number(e.auflage) > 0 ? Number(e.auflage) : null,
      beschreibung: e.beschreibung ?? w.gedanke ?? '', bild: w.typ === 'bild' ? `werke/${w.datei}` : e.bild ?? null,
      seit: new Date(e.seit ?? w.datum ?? Date.now()).getTime() || Date.now(),
    });
  }
  for (const a of eigene) {
    if (a.werk || !a.id || !a.titel) continue; // eigene Angebote ohne Werk (z. B. Postkarten, Drucke)
    liste.push({
      id: a.id, werk: null, titel: a.titel, typ: a.typ ?? 'druck', preis: Number(a.preis) > 0 ? Number(a.preis) : STANDARD_PREIS[a.typ] ?? 10,
      auflage: Number(a.auflage) > 0 ? Number(a.auflage) : null, beschreibung: a.beschreibung ?? '', bild: a.bild ?? null,
      seit: new Date(a.seit ?? Date.now()).getTime() || Date.now(),
    });
  }
  return liste;
}

// Wie beliebt ist ein Angebot? (fest pro Angebot, dazu ein Bonus, solange es neu ist)
function beliebtheit(a, t) {
  const grund = 0.6 + (samen(`beliebt|${a.id}`) % 1000) / 1000 * 0.9;
  const tageNeu = (t - a.seit) / (24 * STUNDE);
  const neu = tageNeu < 0 ? 0 : 1 + 1.6 * Math.exp(-tageNeu / 2.5);
  const typ = { bild: 1.3, druck: 1.1, musik: 0.9, text: 0.8, postkarte: 1.5 }[a.typ] ?? 1;
  return grund * neu * typ;
}
// Wie viele Leute schauen in einer Stunde vorbei?
function besucherInStunde(start, h) {
  const tage = Math.max(0, (h - start) / (24 * STUNDE));
  const [tag, stunde] = STUNDE_FMT.format(new Date(h)).split(', ');
  const s = Number(stunde);
  const tagesKurve = [0.15, 0.08, 0.05, 0.04, 0.05, 0.1, 0.25, 0.45, 0.6, 0.7, 0.75, 0.8, 0.9, 0.85, 0.8, 0.85, 0.95, 1.1, 1.3, 1.45, 1.5, 1.25, 0.8, 0.4][s] ?? 0.5;
  const woche = { Sa: 1.25, So: 1.35, Fr: 1.1 }[tag] ?? 1;
  const wachstum = 2.2 + 16 * (1 - Math.exp(-tage / 9)); // langsam bekannter
  const z = zufallsQuelle(samen(`besuch|${h}`));
  return Math.max(0, Math.round(wachstum * tagesKurve * woche * (0.7 + z() * 0.6)));
}

// Alle Verkäufe zwischen von und bis (Zeitstempel), Stunde für Stunde ausgewürfelt
const speicher = new Map();
export function ladenStunde(laden, angebote, h) {
  const start = new Date(laden.eroeffnet ?? '2026-12-06T12:00:00+01:00').getTime();
  if (h < Math.floor(start / STUNDE) * STUNDE) return { besucher: 0, verkaeufe: [] };
  const schluessel = `${h}|${angebote.map((a) => `${a.id}:${a.preis}:${a.seit}`).join(',')}|${laden.geschlossen ? 1 : 0}`;
  if (speicher.has(schluessel)) return speicher.get(schluessel);
  const besucher = laden.geschlossen ? 0 : besucherInStunde(start, h);
  const verkaeufe = [];
  const z = zufallsQuelle(samen(`kauf|${h}`));
  for (const a of angebote) {
    if (a.seit > h + STUNDE) continue;
    // teurer = seltener gekauft (aber nicht zu stark), beliebter = öfter
    const quote = 0.022 * beliebtheit(a, h) * Math.pow(10 / Math.max(1, a.preis), 0.55);
    const erwartet = besucher * quote / Math.max(1, angebote.length * 0.45);
    let n = 0, p = Math.exp(-erwartet), summe = p;
    const r = z();
    while (r > summe && n < 6) { n++; p *= erwartet / n; summe += p; }
    for (let i = 0; i < n; i++) {
      const minute = Math.floor(z() * 60);
      const k = zufallsQuelle(samen(`kunde|${h}|${a.id}|${i}`));
      const name = `${VORNAMEN[Math.floor(k() * VORNAMEN.length)]} ${String.fromCharCode(65 + Math.floor(k() * 26))}.`;
      verkaeufe.push({ zeit: h + minute * 60000, angebot: a.id, titel: a.titel, typ: a.typ, preis: a.preis, kunde: name, ort: ORTE[Math.floor(k() * ORTE.length)] });
    }
  }
  verkaeufe.sort((x, y) => x.zeit - y.zeit);
  const ergebnis = { besucher, verkaeufe };
  if (speicher.size > 5000) speicher.clear();
  speicher.set(schluessel, ergebnis);
  return ergebnis;
}

// Zusammenfassung für Laden-Seite und innen.mjs
export function ladenBericht(laden = {}, werke = [], jetzt = Date.now(), tage = 30) {
  const angebote = ladenAngebote(laden, werke);
  // gerechnet wird seit der Eröffnung (höchstens ein Jahr), damit die Kasse stimmt; gezeigt werden die letzten Tage
  const eroeffnet = new Date(laden.eroeffnet ?? '2026-12-06T12:00:00+01:00').getTime();
  const startH = Math.floor(Math.max(eroeffnet, jetzt - 365 * 24 * STUNDE, jetzt - tage * 24 * STUNDE - 0) / STUNDE) * STUNDE;
  const vonH = Math.floor(Math.max(eroeffnet, jetzt - 365 * 24 * STUNDE) / STUNDE) * STUNDE;
  const proTag = new Map(); // "YYYY-MM-DD" -> { umsatz, bestellungen, besucher }
  const tagFmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
  const alle = [];
  const verkauftJe = new Map();
  // gestern bis zur selben Uhrzeit (zum fairen Vergleich, wie in echten Shop-Statistiken)
  const vorTag = jetzt - 24 * STUNDE, vorTagName = tagFmt.format(new Date(vorTag));
  const gesternBisJetzt = { umsatz: 0, bestellungen: 0, besucher: 0 };
  for (let h = Math.min(vonH, startH); h <= jetzt; h += STUNDE) {
    const { besucher, verkaeufe } = ladenStunde(laden, angebote, h);
    const tag = tagFmt.format(new Date(h));
    const t = proTag.get(tag) ?? { tag, umsatz: 0, bestellungen: 0, besucher: 0 };
    const anteil = h + STUNDE > jetzt ? (jetzt - h) / STUNDE : 1; // laufende Stunde nur anteilig
    t.besucher += Math.round(besucher * anteil);
    if (tag === vorTagName && h < vorTag) gesternBisJetzt.besucher += Math.round(besucher * Math.min(1, (vorTag - h) / STUNDE));
    for (const v of verkaeufe) {
      if (v.zeit > jetzt) continue;
      const a = angebote.find((x) => x.id === v.angebot);
      const schon = verkauftJe.get(v.angebot) ?? 0;
      if (a?.auflage && schon >= a.auflage) continue; // ausverkauft
      verkauftJe.set(v.angebot, schon + 1);
      t.umsatz += v.preis; t.bestellungen++;
      if (tag === vorTagName && v.zeit <= vorTag) { gesternBisJetzt.umsatz += v.preis; gesternBisJetzt.bestellungen++; }
      alle.push(v);
    }
    proTag.set(tag, t);
  }
  const alleTage = [...proTag.values()];
  const tageListe = alleTage.slice(-tage);
  const heute = tageListe[tageListe.length - 1] ?? { umsatz: 0, bestellungen: 0, besucher: 0 };
  const gestern = tageListe[tageListe.length - 2] ?? { umsatz: 0, bestellungen: 0, besucher: 0 };
  const summe = (f) => tageListe.reduce((s, t) => s + t[f], 0);
  const gesamt = alleTage.reduce((s, t) => s + t.umsatz, 0);
  const umsatz = summe('umsatz'), bestellungen = summe('bestellungen'), besucher = summe('besucher');
  const bestseller = angebote.map((a) => ({ ...a, verkauft: verkauftJe.get(a.id) ?? 0, umsatz: (verkauftJe.get(a.id) ?? 0) * a.preis,
    ausverkauft: Boolean(a.auflage && (verkauftJe.get(a.id) ?? 0) >= a.auflage) })).sort((x, y) => y.umsatz - x.umsatz);
  const ausgaben = (Array.isArray(laden.ausgaben) ? laden.ausgaben : []).reduce((s, x) => s + (Number(x.betrag) || 0), 0);
  const jetztH = Math.floor(jetzt / STUNDE) * STUNDE;
  const stundenBesucher = ladenStunde(laden, angebote, jetztH).besucher;
  // wer gerade im Laden stöbert (wechselt alle zwei Minuten), mindestens einer, solange in dieser Stunde jemand kommt
  const geradeDa = stundenBesucher ? Math.max(1, Math.round(stundenBesucher / 4 * (0.6 + zufallsQuelle(samen(`da|${Math.floor(jetzt / 120000)}`))() * 0.8))) : 0;
  // Weitere Statistiken (alles aus denselben ausgewürfelten Verkäufen, also auf allen Geräten gleich)
  const fensterStart = tageListe.length ? new Date(`${tageListe[0].tag}T00:00:00+01:00`).getTime() : 0;
  const imFenster = alle.filter((v) => v.zeit >= fensterStart);
  const stdFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' });
  const proStunde = Array.from({ length: 24 }, () => 0);
  for (const v of imFenster) proStunde[Number(stdFmt.format(new Date(v.zeit)))]++;
  const zaehle = (liste, f) => { const m = new Map(); for (const v of liste) { const k = f(v); const e = m.get(k) ?? { name: k, anzahl: 0, umsatz: 0 }; e.anzahl++; e.umsatz += v.preis; m.set(k, e); } return [...m.values()].sort((a, c) => c.umsatz - a.umsatz); };
  const orte = zaehle(imFenster, (v) => v.ort);
  const typen = zaehle(imFenster, (v) => v.typ ?? 'bild');
  const kunden = zaehle(alle, (v) => `${v.kunde} aus ${v.ort}`);
  const stammkunden = kunden.filter((k) => k.anzahl > 1);
  const sieben = (vonTag, bisTag) => tageListe.slice(vonTag, bisTag).reduce((s, t) => ({ umsatz: s.umsatz + t.umsatz, bestellungen: s.bestellungen + t.bestellungen, besucher: s.besucher + t.besucher }), { umsatz: 0, bestellungen: 0, besucher: 0 });
  const woche = sieben(-7), vorwoche = sieben(-14, -7);
  // Woher kommen die Besucher? (fester Anteil pro Tag, leicht schwankend)
  const zq = zufallsQuelle(samen(`quellen|${heute.tag ?? ''}`));
  const quellenRoh = [['Direkt', 0.34], ['Suche', 0.27], ['Empfehlungen', 0.16], ['Rabenpost (Newsletter)', 0.12], ['Soziale Netzwerke', 0.11]].map(([n, a]) => [n, a * (0.8 + zq() * 0.4)]);
  const qs = quellenRoh.reduce((s, [, a]) => s + a, 0);
  const quellen = quellenRoh.map(([name, a]) => ({ name, anteil: a / qs, besucher: Math.round(besucher * a / qs) }));
  const geraete = (() => { const h = 0.58 + zq() * 0.08, t = 0.06 + zq() * 0.03; return [{ name: 'Handy', anteil: h }, { name: 'Computer', anteil: 1 - h - t }, { name: 'Tablet', anteil: t }]; })();
  const koerbe = Math.round(bestellungen * (2.4 + zq() * 0.5));
  const verweil = 95 + Math.round(zq() * 110); // Sekunden
  // Prognose für den laufenden Monat (aus dem Schnitt der letzten 7 Tage)
  const monatFmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' });
  const monat = monatFmt.format(new Date(jetzt));
  const monatBisher = alleTage.filter((t) => t.tag.startsWith(monat)).reduce((s, t) => s + t.umsatz, 0);
  const [jj, mm] = monat.split('-').map(Number);
  const tageImMonat = new Date(Date.UTC(jj, mm, 0)).getUTCDate();
  const heuteNr = Number(String(heute.tag ?? '').slice(8, 10)) || 1;
  const schnitt = woche.umsatz / Math.max(1, Math.min(7, tageListe.length));
  const prognose = monatBisher + schnitt * Math.max(0, tageImMonat - heuteNr);
  return {
    gesternBisJetzt, proStunde, orte, typen, kunden: kunden.length, stammkunden: stammkunden.length, stammAnteil: kunden.length ? stammkunden.length / kunden.length : 0,
    topKunden: stammkunden.slice(0, 5), woche, vorwoche, quellen, geraete, koerbe, abbruch: koerbe ? 1 - bestellungen / koerbe : 0, verweil,
    monatBisher, prognose, stueck: alle.length,
    angebote: bestseller, tage: tageListe, heute, gestern, umsatz, bestellungen, besucher,
    quote: besucher ? bestellungen / besucher : 0, korb: bestellungen ? umsatz / bestellungen : 0,
    letzte: alle.slice(-25).reverse(), gesamt, kasse: gesamt - ausgaben, ausgaben, geradeDa, eroeffnet,
  };
}
