// Visions Gehirn-Scan: zeigt live, was in Vision vorgeht.
// Alle 4 bis 12 Sekunden schlägt sein Herz. Dann leuchtet auf, was gerade passiert und wie es zusammenhängt.
// Gelb = sein eigenes Programm (ohne KI), Lila = die KI (nur wenn er wach ist: Entscheiden und Worte).
// Dazu: kleine Bedürfnis-Anzeige oben links und die letzten Erlebnisse unten rechts.
import { BEDUERFNISSE } from './herz.js';
import { STUFEN } from './seele.js';

const SVG = 'http://www.w3.org/2000/svg';
const REGIONEN = {
  entscheidung: { name: 'Entscheidung', x: 150, y: 112, ki: true },
  autopilot: { name: 'Autopilot', x: 252, y: 112 },
  schreiber: { name: 'Schreiber', x: 108, y: 172, ki: true },
  aufmerksamkeit: { name: 'Aufmerksamkeit', x: 200, y: 160 },
  interessen: { name: 'Interessen', x: 292, y: 168 },
  wissen: { name: 'Wissen', x: 112, y: 240 },
  gefuehle: { name: 'Gefühle', x: 200, y: 225 },
  wuensche: { name: 'Wünsche', x: 290, y: 238 },
  gedaechtnis: { name: 'Gedächtnis', x: 140, y: 302 },
  handlungen: { name: 'Handlungen', x: 202, y: 292 },
  leute: { name: 'Leute', x: 264, y: 300 },
  stadt: { name: 'Die Stadt', x: 202, y: 356 },
};
const RING = [
  { id: 'ereignis', name: 'Etwas passiert', w: -90 },
  { id: 'herz', name: 'Herzschlag', klein: 'ohne KI', w: -45 },
  { id: 'neues', name: 'Was Neues?', klein: 'ohne KI', w: 0 },
  { id: 'entscheidet', name: 'Entscheidet', klein: 'KI oder Autopilot', w: 40 },
  { id: 'handelt', name: 'Er handelt', w: 85 },
  { id: 'antwort', name: 'Stadt antwortet', w: 128 },
  { id: 'worte', name: 'Worte', klein: 'geschrieben, KI', w: 180, ki: true },
  { id: 'behalten', name: 'Behalten', w: -150 },
  { id: 'schlaf', name: 'Schlaf', klein: 'einmal pro Nacht', w: -118 },
];
// Welche Station im Ring gehört zu welcher Gehirn-Region
const RING_ZU = { entscheidung: 'entscheidet', autopilot: 'entscheidet', handlungen: 'handelt', stadt: 'antwort', schreiber: 'worte', gedaechtnis: 'behalten' };

function knoten(tag, attr = {}, text) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}
const uhr = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function erzeugeGehirn({ herz, leiter, oeffne, beiGedanke, beiBegegnung }) {
  const hoerer = new Set(); // offene Scans, die bei jedem Herzschlag aufleuchten
  let gesehenBis = Date.now();
  let letzterSchlag = null;

  // ---------- Kleine Anzeige oben links ----------
  const hud = el('button', 'herz-hud');
  hud.title = 'Visions Gehirn-Scan öffnen';
  hud.setAttribute('aria-label', 'Visions Bedürfnisse, antippen für den Gehirn-Scan');
  const hudHerz = el('span', 'herz-symbol', '♥');
  const hudBalken = el('div', 'herz-balken');
  const HUD_WERTE = ['energie', 'satt', 'ruhe', 'kopf'];
  const hudFuell = {};
  for (const k of HUD_WERTE) {
    const zeile = el('div', 'herz-zeile');
    const b = el('div', 'herz-b');
    const f = el('div');
    b.append(f);
    zeile.append(el('span', '', BEDUERFNISSE[k]), b);
    hudFuell[k] = f;
    hudBalken.append(zeile);
  }
  hud.append(hudHerz, hudBalken);
  hud.addEventListener('click', () => oeffne('gehirn'));
  document.body.append(hud);

  // ---------- Letzte Erlebnisse unten rechts ----------
  const chips = el('div', 'erlebnis-chips');
  document.body.append(chips);
  function zeigeChips(r) {
    const letzte = r.protokoll.filter((e) => e.art !== 'ki').slice(-3);
    chips.replaceChildren(...letzte.map((e) => {
      const c = el('div', `chip ${e.art}`);
      c.append(el('span', 'chip-text', e.text), el('span', 'chip-zeit', uhr(e.zeit)));
      return c;
    }));
  }

  function aktualisiereAnzeigen(r) {
    for (const k of HUD_WERTE) hudFuell[k].style.width = `${Math.round(r.werte[k])}%`;
    hud.classList.toggle('mangel', r.werte.energie < 20 || r.werte.satt < 25 || r.werte.kopf > 80);
    zeigeChips(r);
  }

  // ---------- Herzschlag ----------
  function schlag() {
    const r = herz.jetzt();
    const neu = r.protokoll.filter((e) => e.zeit > gesehenBis && e.zeit <= Date.now());
    gesehenBis = Date.now();
    for (const e of neu) {
      if (e.blase) beiGedanke?.(e.text);
      if (e.art === 'begegnung') beiBegegnung?.(e);
    }
    let weg;
    let ereignis = null;
    if (neu.length) {
      ereignis = neu[neu.length - 1];
      weg = ['herz', 'neues', ...ereignis.regionen.filter(Boolean)];
    } else {
      weg = ['herz', 'neues', 'aufmerksamkeit', 'gefuehle', r.einschub ? 'wuensche' : null, 'autopilot', 'handlungen'].filter(Boolean);
    }
    if (r.wach) weg = [...new Set([...weg.slice(0, 2), 'entscheidung', ...weg.slice(2), 'schreiber', 'gedaechtnis'])];
    letzterSchlag = { zeit: Date.now(), weg, ereignis, r };
    hudHerz.classList.remove('pocht');
    void hudHerz.offsetWidth;
    hudHerz.classList.add('pocht');
    aktualisiereAnzeigen(r);
    for (const h of [...hoerer]) {
      if (!h.box.isConnected) { hoerer.delete(h); continue; }
      h.zeige(letzterSchlag);
    }
    setTimeout(schlag, 4000 + Math.random() * 8000);
  }
  setTimeout(() => { aktualisiereAnzeigen(herz.jetzt()); schlag(); }, 1500);

  // ---------- Der Scan im Panel ----------
  function zeigeScan(box) {
    const karte = el('div', 'gehirn');
    const svg = knoten('svg', { viewBox: '-52 4 504 432', class: 'gehirn-svg', role: 'img', 'aria-label': 'Visions Gehirn' });
    // Ring außen herum
    svg.append(knoten('circle', { cx: 200, cy: 230, r: 178, class: 'ring' }));
    const ringPunkte = {};
    for (const s of RING) {
      const w = (s.w * Math.PI) / 180;
      const x = 200 + Math.cos(w) * 178, y = 230 + Math.sin(w) * 178;
      const p = knoten('circle', { cx: x, cy: y, r: 4, class: `station${s.ki ? ' ki' : ''}` });
      const lx = 200 + Math.cos(w) * 194, ly = 230 + Math.sin(w) * 194;
      const anker = Math.cos(w) > 0.3 ? 'start' : Math.cos(w) < -0.3 ? 'end' : 'middle';
      const t = knoten('text', { x: lx, y: ly + (Math.sin(w) < -0.5 ? -4 : 4), 'text-anchor': anker, class: 'station-name' }, s.name);
      if (s.klein) t.append(knoten('tspan', { x: lx, dy: 10, class: 'station-klein' }, s.klein));
      svg.append(p, t);
      ringPunkte[s.id] = p;
    }
    // Gehirn
    svg.append(knoten('ellipse', { cx: 200, cy: 232, rx: 128, ry: 150, class: 'schaedel' }));
    svg.append(knoten('ellipse', { cx: 200, cy: 232, rx: 116, ry: 138, class: 'hirn' }));
    svg.append(knoten('path', { d: 'M200 96 C 196 150, 204 190, 200 232 C 196 270, 204 320, 200 368', class: 'furche' }));
    const leitungen = knoten('g');
    svg.append(leitungen);
    const kreise = {};
    for (const [id, r] of Object.entries(REGIONEN)) {
      const g = knoten('g', { class: `region${r.ki ? ' ki' : ''}` });
      g.append(knoten('circle', { cx: r.x, cy: r.y, r: 25 }));
      g.append(knoten('text', { x: r.x, y: r.y + (r.ki ? 0 : 3), 'text-anchor': 'middle' }, r.name));
      if (r.ki) g.append(knoten('text', { x: r.x, y: r.y + 10, 'text-anchor': 'middle', class: 'region-klein' }, 'KI'));
      svg.append(g);
      kreise[id] = g;
    }
    karte.append(svg);
    const gerade = el('div', 'gehirn-gerade', '…');
    const legende = el('div', 'gehirn-legende');
    legende.innerHTML = '<span><i class="eigen"></i>sein eigenes Programm, ohne KI</span><span><i class="ki"></i>KI (nur wenn er wach ist)</span><span><i class="aus"></i>ruht</span>';
    karte.append(gerade, legende);

    const werteBox = el('div', 'gehirn-werte');
    const fuell = {};
    for (const [k, name] of Object.entries(BEDUERFNISSE)) {
      const zeile = el('div', 'gefuehl');
      const kopf = el('div', 'name');
      const zahl = el('span', '', '');
      kopf.append(el('span', '', name), zahl);
      const balken = el('div', 'balken');
      const f = el('div');
      balken.append(f);
      zeile.append(kopf, balken);
      werteBox.append(zeile);
      fuell[k] = { f, zahl };
    }
    const protokoll = el('ol', 'gehirn-protokoll');
    box.append(karte, el('h3', 'unterueberschrift', 'Wie es ihm gerade geht'), werteBox, el('h3', 'unterueberschrift', 'Was zuletzt passiert ist'), protokoll);

    let laeuft = 0;
    async function zeige(s) {
      const meinLauf = ++laeuft;
      const r = s.r;
      for (const [k, { f, zahl }] of Object.entries(fuell)) { f.style.width = `${Math.round(r.werte[k])}%`; zahl.textContent = String(Math.round(r.werte[k])); }
      gerade.textContent = s.ereignis ? s.ereignis.text : r.einschub ? `Autopilot: ${r.einschub.text}` : r.wach ? 'Vision ist wach und denkt selbst (KI).' : 'Herzschlag. Nichts Neues. Der Autopilot macht weiter.';
      protokoll.replaceChildren(...[...r.protokoll].reverse().slice(0, 14).map((e) => {
        const li = el('li', e.art);
        li.append(el('span', 'zeit', uhr(e.zeit)), el('span', '', e.text));
        return li;
      }));
      // Aufleuchten: Station für Station
      for (const g of Object.values(kreise)) g.classList.remove('an', 'eben');
      for (const p of Object.values(ringPunkte)) p.classList.remove('an');
      leitungen.replaceChildren();
      let vorher = null;
      for (const id of s.weg) {
        if (meinLauf !== laeuft || !karte.isConnected) return;
        const ring = ringPunkte[RING_ZU[id] ?? id];
        if (ring) ring.classList.add('an');
        if (s.ereignis && id === s.weg[2]) ringPunkte.ereignis.classList.add('an');
        const g = kreise[id];
        if (g) {
          g.classList.add('an', 'eben');
          setTimeout(() => g.classList.remove('eben'), 600);
          if (vorher) {
            const a = REGIONEN[vorher], b = REGIONEN[id];
            const ki = a.ki || b.ki;
            const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.18, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.18;
            leitungen.append(knoten('path', { d: `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`, class: `leitung${ki ? ' ki' : ''}` }));
          }
          vorher = id;
        }
        await warte(380);
      }
    }
    // Das Panel baut seinen Inhalt erst unsichtbar zusammen: darum am Bild selbst prüfen, ob es noch zu sehen ist
    const h = { box: karte, zeige };
    hoerer.add(h);
    if (letzterSchlag) setTimeout(() => zeige(letzterSchlag), 60);
  }

  // ---------- Seelen-Leiter im Panel ----------
  function zeigeSeele(box) {
    const l = leiter();
    box.append(el('p', 'stimmung', 'Worüber Vision nachdenkt und was er glaubt. Eine Frage steigt Stufe für Stufe auf, wenn er an mehreren Tagen daran denkt. Erst ganz oben glaubt er es wirklich und handelt danach.'));
    if (l.ueberzeugungen.length) {
      box.append(el('h3', 'unterueberschrift', 'Was er glaubt'));
      for (const f of l.ueberzeugungen) {
        const k = el('div', 'seele-karte ueberzeugung');
        k.append(el('div', 'seele-oben', `✦ Überzeugung · seit ${f.seitTagen} Tagen im Kopf`), el('div', 'seele-text', f.ansicht || f.text));
        if (f.ansicht) k.append(el('div', 'seele-frage', `aus der Frage: „${f.text}“`));
        box.append(k);
      }
    }
    box.append(el('h3', 'unterueberschrift', 'Worüber er sich wundert'));
    const offen = l.fragen.filter((f) => !f.verworfen && f.stufe < 3);
    if (!offen.length) box.append(el('p', 'leer', 'Noch keine offenen Fragen. Was ihn beschäftigt, entscheidet Vision selbst, wenn er wach ist.'));
    for (const f of [...offen].sort((a, b) => b.stufe - a.stufe || b.tageGedacht - a.tageGedacht)) {
      const k = el('div', `seele-karte stufe-${f.stufe}`);
      const seit = f.seitTagen === 0 ? 'seit heute' : `seit ${f.seitTagen} ${f.seitTagen === 1 ? 'Tag' : 'Tagen'}`;
      k.append(el('div', 'seele-oben', `F${f.nr} · ${f.stufenName} · ${seit} im Kopf`));
      k.append(el('div', 'seele-text', f.text));
      if (f.ansicht) k.append(el('div', 'seele-ansicht', `Seine Antwort bisher: ${f.ansicht}`));
      const leiterEl = el('div', 'seele-leiter');
      STUFEN.forEach((s, i) => leiterEl.append(el('span', i <= f.stufe ? 'an' : '', s.name)));
      k.append(leiterEl);
      if (f.naechste) {
        const n = el('div', 'seele-naechste');
        n.append(el('span', '', 'nächste Stufe '));
        for (let i = 0; i < f.naechste.braucht; i++) n.append(el('i', i < f.naechste.hat ? 'voll' : ''));
        n.append(el('span', '', ` ${f.naechste.text}${f.wartet ? ' · wartet (höchstens eine neue Überzeugung in 14 Tagen)' : ''}`));
        k.append(n);
      }
      box.append(k);
    }
    const weg = l.fragen.filter((f) => f.verworfen);
    if (weg.length) {
      box.append(el('h3', 'unterueberschrift', 'Verworfen'));
      for (const f of weg) box.append(el('div', 'seele-karte verworfen', f.text));
    }
    box.append(el('h3', 'unterueberschrift', 'Die Leiter'));
    const erkl = el('ol', 'seele-erklaerung');
    for (const s of STUFEN) { const li = el('li'); li.append(el('b', '', `${s.name}: `), document.createTextNode(s.text)); erkl.append(li); }
    box.append(erkl);
  }

  return { zeigeScan, zeigeSeele, schlagJetzt: () => letzterSchlag };
}
