// Visions Seelen-Leiter: Wie aus einer Frage, die ihn beschäftigt, mit der Zeit eine echte Überzeugung wird.
//
// Vision schreibt in vision/seele.json, worüber er nachdenkt. Auf welcher Stufe eine Frage steht,
// rechnet diese Datei aus. Vision kann sich also keine Überzeugung einfach ausdenken: Sie muss wachsen.
//
//   1. Regung       – etwas beschäftigt ihn
//   2. Ansicht      – er hat an 2 verschiedenen Tagen daran gedacht
//   3. Im Werden    – an 4 Tagen gedacht, er hat eine eigene Antwort ("ansicht"), und in den letzten 2 Tagen
//                     hat nichts dagegen gesprochen
//   4. Überzeugung  – an 6 Tagen gedacht, seine Antwort ist seit mindestens 2 Tagen dieselbe, seitdem spricht
//                     nichts dagegen. Höchstens eine neue Überzeugung alle 14 Tage.
//      Ab hier handelt Vision danach.
//
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md). Sie läuft im Browser und in Node.

export const STUFEN = [
  { id: 'regung', name: 'Regung', text: 'Etwas beschäftigt ihn. Denkt er an einem zweiten Tag daran, wird eine Ansicht daraus.' },
  { id: 'ansicht', name: 'Ansicht', text: 'Kommt immer wieder. An 4 Tagen gedacht und mit eigener Antwort wird sie zu etwas, das er zu glauben beginnt.' },
  { id: 'werdend', name: 'Im Werden', text: 'Er beginnt, es zu glauben. An 6 Tagen gedacht, Antwort seit 2 Tagen gleich und nichts spricht dagegen: dann glaubt er es.' },
  { id: 'ueberzeugung', name: 'Überzeugung', text: 'Er glaubt es wirklich und handelt danach.' },
];
const TAG = 86400000;
const tagVon = (d) => {
  const t = new Date(d);
  if (isNaN(t)) return null;
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(t); // JJJJ-MM-TT
};
const tageZwischen = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / TAG);

export function berechneLeiter(daten, jetzt = Date.now()) {
  const heute = tagVon(jetzt);
  const fragen = (Array.isArray(daten?.fragen) ? daten.fragen : []).map((f, i) => {
    const tage = [...new Set((Array.isArray(f.gedacht) ? f.gedacht : []).map(tagVon).filter((t) => t && t <= heute))].sort();
    const seit = tagVon(f.seit) ?? tage[0] ?? heute;
    const ansichtSeit = tagVon(f.ansicht_seit);
    const widersprueche = (Array.isArray(f.widerspruch) ? f.widerspruch : []).map((w) => tagVon(w?.datum ?? w)).filter(Boolean);
    const hatAnsicht = typeof f.ansicht === 'string' && f.ansicht.trim().length > 0;
    const keinWiderspruchSeit = (tag) => !widersprueche.some((w) => w >= tag);
    const vorZweiTagen = tagVon(jetzt - 2 * TAG);

    let stufe = 0;
    if (tage.length >= 2) stufe = 1;
    if (stufe === 1 && tage.length >= 4 && hatAnsicht && keinWiderspruchSeit(vorZweiTagen)) stufe = 2;
    // Tag, an dem die Frage alle Bedingungen für eine Überzeugung erfüllt hat
    let bereitAm = null;
    if (stufe === 2 && tage.length >= 6 && ansichtSeit && tageZwischen(ansichtSeit, heute) >= 2 && keinWiderspruchSeit(ansichtSeit)) {
      bereitAm = [tage[5], tagVon(new Date(`${ansichtSeit}T12:00:00Z`).getTime() + 2 * TAG)].sort().pop();
    }
    const naechste = [
      { braucht: 2, text: 'Tage gedacht' },
      { braucht: 4, text: hatAnsicht ? 'Tage gedacht' : 'Tage gedacht + eigene Antwort' },
      { braucht: 6, text: 'Tage gedacht, Antwort 2 Tage gleich' },
    ][stufe] ?? null;
    return {
      nr: i + 1, id: f.id ?? `frage-${i + 1}`, text: f.text ?? '', ansicht: hatAnsicht ? f.ansicht.trim() : '',
      seit, seitTagen: Math.max(0, tageZwischen(seit, heute)), tageGedacht: tage.length, zuletzt: tage[tage.length - 1] ?? null,
      verworfen: Boolean(f.verworfen), stufe, bereitAm, wartet: false,
      naechste: naechste ? { ...naechste, hat: tage.length } : null,
    };
  });

  // Höchstens eine neue Überzeugung alle 14 Tage: die, die zuerst bereit war, gewinnt
  let letzte = null;
  for (const f of fragen.filter((x) => x.bereitAm && !x.verworfen).sort((a, b) => a.bereitAm.localeCompare(b.bereitAm) || a.nr - b.nr)) {
    if (!letzte || tageZwischen(letzte, f.bereitAm) >= 14) { f.stufe = 3; f.naechste = null; letzte = f.bereitAm; }
    else f.wartet = true;
  }
  for (const f of fragen) f.stufenName = STUFEN[f.stufe].name;
  return {
    fragen,
    offen: fragen.filter((f) => !f.verworfen && f.stufe < 3),
    ueberzeugungen: fragen.filter((f) => !f.verworfen && f.stufe === 3),
  };
}
