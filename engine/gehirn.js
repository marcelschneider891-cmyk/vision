// Visions Gehirn-Scan: zeigt live, was in Vision vorgeht.
// Alle 4 bis 12 Sekunden schlägt sein Herz. Dann leuchtet auf, was gerade passiert und wie es zusammenhängt.
// Gelb = sein eigenes Programm (ohne KI), Lila = die KI (nur wenn er wach ist: Entscheiden und Worte).
// Dazu: kleine Bedürfnis-Anzeige oben links und die letzten Erlebnisse unten rechts.
// Als Namensraum geladen: Ist herz.js im Browser-Speicher noch eine ältere Version, fehlt höchstens ein Wert, statt dass alles abbricht
import * as H from './herz.js';
const BEDUERFNISSE = H.BEDUERFNISSE;
const FREUND_BEDUERFNISSE = H.FREUND_BEDUERFNISSE ?? { energie: 'Energie', freude: 'Freude', neugier: 'Staunen', einsamkeit: 'Einsamkeit', langeweile: 'Langeweile' };
const HAUSTIER_BEDUERFNISSE = H.HAUSTIER_BEDUERFNISSE ?? { satt: 'Satt', zuneigung: 'Zuneigung', energie: 'Energie', freude: 'Freude', langeweile: 'Langeweile' };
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
const genitiv = (name) => (/[sxzß]$/i.test(name) ? `${name}’` : `${name}s`);
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---------- MRT-Bild eines Gehirns (von oben geschnitten), als SVG gezeichnet ----------
const MX = 200, MY = 232, RX = 116, RY = 140;
// Umriss: vorne etwas schmaler, hinten breiter, leicht unregelmäßig
function umrissRadius(w, s = 1) {
  const vorne = Math.sin(w) < 0 ? 1 - 0.06 * Math.abs(Math.sin(w)) : 1 + 0.02 * Math.sin(w);
  return s * vorne * (1 + 0.012 * Math.sin(w * 7) + 0.008 * Math.sin(w * 13 + 1));
}
function umrissPfad(s = 1, zacken = 0, zackenZahl = 0) {
  let d = '';
  for (let i = 0; i <= 180; i++) {
    const w = (i / 180) * Math.PI * 2;
    const r = umrissRadius(w, s) + zacken * Math.sin(w * zackenZahl) * (0.6 + 0.4 * Math.sin(w * 3.3));
    const x = MX + Math.cos(w) * RX * r, y = MY + Math.sin(w) * RY * r;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}
let mrtNr = 0;
function mrtGehirn() {
  const id = `mrt${++mrtNr}`;
  const g = knoten('g', { class: 'mrt' });
  const defs = knoten('defs');
  defs.innerHTML = `
    <filter id="${id}-rauschen" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.1 -0.35" result="k"/>
      <feComposite in="k" in2="SourceGraphic" operator="in" result="kk"/>
      <feBlend in="SourceGraphic" in2="kk" mode="overlay"/>
    </filter>
    <radialGradient id="${id}-rinde" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#9c9890"/><stop offset="80%" stop-color="#8a867f"/><stop offset="100%" stop-color="#6f6b65"/>
    </radialGradient>
    <radialGradient id="${id}-mark" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#d6d1c7"/><stop offset="100%" stop-color="#b9b3a8"/>
    </radialGradient>
    <filter id="${id}-korn" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.35" numOctaves="1" seed="3"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.4 -1.25"/>
    </filter>
    <filter id="${id}-flecken" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="11"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -1.15"/>
    </filter>
    <clipPath id="${id}-clip"><path d="${umrissPfad(1)}"/></clipPath>
    <clipPath id="${id}-kopf"><path d="${umrissPfad(1.17)}"/></clipPath>`;
  g.append(defs);
  // Kopfhaut, Schädelknochen, Hirnwasser
  g.append(knoten('path', { d: umrissPfad(1.17), fill: '#3b3936', stroke: '#6d6963', 'stroke-width': 2 }));
  g.append(knoten('path', { d: umrissPfad(1.115), fill: 'none', stroke: '#ebe7df', 'stroke-width': 9, filter: `url(#${id}-rauschen)` }));
  g.append(knoten('path', { d: umrissPfad(1.06), fill: '#0d0d0f' }));
  // Hirnrinde (grau) mit Windungen
  const hirn = knoten('g', { 'clip-path': `url(#${id}-clip)`, filter: `url(#${id}-rauschen)` });
  hirn.append(knoten('path', { d: umrissPfad(1), fill: `url(#${id}-rinde)` }));
  // Mark (heller, innen) mit zackigem Rand, wo die Windungen hineinreichen
  hirn.append(knoten('path', { d: umrissPfad(0.74, 0.035, 26), fill: `url(#${id}-mark)` }));
  // Furchen: dunkle, gewundene Linien vom Rand nach innen
  let zufall = 12345;
  const zz = () => { zufall = (zufall * 16807) % 2147483647; return zufall / 2147483647; };
  let furchen = '';
  for (let i = 0; i < 64; i++) {
    const w = (i / 64) * Math.PI * 2 + zz() * 0.05;
    const tief = 0.7 + zz() * 0.12;
    let d = '';
    for (let j = 0; j <= 8; j++) {
      const f = 1.02 - (j / 8) * (1.02 - tief);
      const ww = w + Math.sin(j * 1.7 + i) * 0.035 + (zz() - 0.5) * 0.02;
      const r = umrissRadius(ww, f);
      d += `${j ? 'L' : 'M'}${(MX + Math.cos(ww) * RX * r).toFixed(1)} ${(MY + Math.sin(ww) * RY * r).toFixed(1)}`;
    }
    furchen += d;
  }
  hirn.append(knoten('path', { d: furchen, fill: 'none', stroke: '#1d1c1a', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.9 }));
  // feine Windungen dazwischen
  let fein = '';
  for (let i = 0; i < 90; i++) {
    const w = zz() * Math.PI * 2, r0 = 0.8 + zz() * 0.17;
    const a = umrissRadius(w, r0), b2 = umrissRadius(w + 0.05, r0 - 0.06);
    fein += `M${(MX + Math.cos(w) * RX * a).toFixed(1)} ${(MY + Math.sin(w) * RY * a).toFixed(1)} Q${(MX + Math.cos(w + 0.06) * RX * (a - 0.02)).toFixed(1)} ${(MY + Math.sin(w + 0.06) * RY * (a - 0.02)).toFixed(1)} ${(MX + Math.cos(w + 0.05) * RX * b2).toFixed(1)} ${(MY + Math.sin(w + 0.05) * RY * b2).toFixed(1)}`;
  }
  hirn.append(knoten('path', { d: fein, fill: 'none', stroke: '#3a3835', 'stroke-width': 1.2, opacity: 0.7 }));
  // Mittelspalt zwischen den beiden Hirnhälften
  hirn.append(knoten('path', { d: `M${MX} ${MY - RY * 1.02} C ${MX - 4} ${MY - 90}, ${MX + 4} ${MY - 40}, ${MX} ${MY - 22} M${MX} ${MY + 30} C ${MX - 4} ${MY + 70}, ${MX + 3} ${MY + 110}, ${MX} ${MY + RY * 1.02}`, fill: 'none', stroke: '#111', 'stroke-width': 3.5 }));
  // Hirnkammern (dunkle Schmetterlingsform in der Mitte)
  hirn.append(knoten('path', { d: `M${MX - 3} ${MY - 30} C ${MX - 20} ${MY - 34}, ${MX - 30} ${MY - 10}, ${MX - 24} ${MY + 6} C ${MX - 18} ${MY + 20}, ${MX - 34} ${MY + 34}, ${MX - 26} ${MY + 44} C ${MX - 14} ${MY + 36}, ${MX - 6} ${MY + 18}, ${MX - 3} ${MY + 4} Z M${MX + 3} ${MY - 30} C ${MX + 20} ${MY - 34}, ${MX + 30} ${MY - 10}, ${MX + 24} ${MY + 6} C ${MX + 18} ${MY + 20}, ${MX + 34} ${MY + 34}, ${MX + 26} ${MY + 44} C ${MX + 14} ${MY + 36}, ${MX + 6} ${MY + 18}, ${MX + 3} ${MY + 4} Z`, fill: '#161514' }));
  g.append(hirn);
  // MRT-Körnung: helle Pünktchen über dem ganzen Kopf, dunkle Flecken im Gewebe
  const kasten = { x: MX - RX * 1.2, y: MY - RY * 1.2, width: RX * 2.4, height: RY * 2.4 };
  g.append(knoten('rect', { ...kasten, filter: `url(#${id}-flecken)`, 'clip-path': `url(#${id}-clip)`, opacity: 0.55 }));
  g.append(knoten('rect', { ...kasten, filter: `url(#${id}-korn)`, 'clip-path': `url(#${id}-kopf)`, opacity: 0.32 }));
  // leichte Abdunklung, damit die leuchtenden Regionen gut zu sehen sind
  g.append(knoten('path', { d: umrissPfad(1), fill: 'rgba(8,8,10,0.28)' }));
  return g;
}

// freunde(): Visions Freunde [{ id, name, innen }]; leiter(id): Seelen-Leiter von Vision (id 'vision') oder einem Freund
export function erzeugeGehirn({ herz, leiter, freunde = () => [], oeffne, beiGedanke, beiBegegnung, beiFreundGedanke }) {
  const hoerer = new Set(); // offene Scans, die bei jedem Herzschlag aufleuchten
  let gesehenBis = Date.now();
  let letzterSchlag = null;
  const schlagFreund = {}; // auch jeder Freund hat seinen eigenen Herzschlag
  const freundName = (id) => freunde().find((f) => f.id === id)?.name ?? id;
  // Knöpfe, um zwischen Vision und seinen Freunden zu wechseln (nur wenn es Freunde gibt)
  function wahlLeiste(aktuell, beiWahl, mitTieren = true) {
    const liste = freunde().filter((f) => mitTieren || !f.haustier);
    if (!liste.length) return null;
    const leiste = el('div', 'wesen-wahl');
    const knoepfe = [];
    for (const [id, name] of [['vision', 'Vision'], ...liste.map((f) => [f.id, f.name])]) {
      const b = el('button', '', name);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === aktuell));
      b.addEventListener('click', () => { knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b))); beiWahl(id); });
      knoepfe.push(b);
      leiste.append(b);
    }
    return leiste;
  }
  let naechsterSchlag = Date.now() + 1500;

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
    const seit = gesehenBis;
    const neu = r.protokoll.filter((e) => e.zeit > seit && e.zeit <= Date.now());
    gesehenBis = Date.now();
    for (const [id, F] of Object.entries(r.freunde ?? {})) {
      const neuF = F.protokoll.filter((e) => e.zeit > seit && e.zeit <= Date.now());
      for (const e of neuF) if (e.blase) beiFreundGedanke?.(id, e.text, e);
      const ereignisF = neuF.length ? neuF[neuF.length - 1] : null;
      const wegF = ereignisF ? ['herz', 'neues', ...ereignisF.regionen.filter(Boolean)]
        : F.wach === false ? ['herz', 'neues', 'gefuehle', 'gedaechtnis'] : ['herz', 'neues', 'aufmerksamkeit', 'gefuehle', 'interessen', 'handlungen'];
      schlagFreund[id] = { zeit: Date.now(), weg: wegF, ereignis: ereignisF, r: { ...F, wach: false, freund: id } };
    }
    for (const e of neu) {
      if (e.blase) beiGedanke?.(e.text, e);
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
      const s = h.wer() === 'vision' ? letzterSchlag : schlagFreund[h.wer()];
      if (s) h.zeige(s);
    }
    const pause = 4000 + Math.random() * 8000;
    naechsterSchlag = Date.now() + pause;
    setTimeout(schlag, pause);
  }
  setTimeout(() => { aktualisiereAnzeigen(herz.jetzt()); schlag(); }, 1500);

  // ---------- Der Scan im Panel ----------
  function zeigeScan(box) {
    let wer = 'vision';
    const karte = el('div', 'gehirn');
    const kopfzeile = el('div', 'gehirn-kopf');
    const liveUhr = el('span', 'gehirn-uhr', '');
    const puls = el('span', 'gehirn-puls', '');
    const titel = el('span', 'gehirn-titel', 'Visions Gehirn');
    kopfzeile.append(titel, el('span', 'gehirn-live', '● LIVE'), liveUhr, puls);
    karte.append(kopfzeile);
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
    // Gehirn wie auf einem MRT-Bild (Schnitt von oben)
    svg.append(mrtGehirn());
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
    let fuell = {};
    function baueWerte() {
      fuell = {};
      werteBox.replaceChildren();
      const tier = wer !== 'vision' && freunde().find((f) => f.id === wer)?.haustier;
      for (const [k, name] of Object.entries(wer === 'vision' ? BEDUERFNISSE : tier ? HAUSTIER_BEDUERFNISSE : FREUND_BEDUERFNISSE)) {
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
    }
    baueWerte();
    const protokoll = el('ol', 'gehirn-protokoll');
    const ich = el('p', 'freund-ich', '');
    ich.hidden = true;
    const ansicht = el('div', 'gehirn-ansicht');
    const rechts = el('div', 'gehirn-rechts');
    const wahl = wahlLeiste('vision', (id) => {
      wer = id;
      const name = id === 'vision' ? 'Vision' : freundName(id);
      const f = freunde().find((x) => x.id === id);
      const ueberschrift = f?.haustier && f.art === name ? `Gehirn der ${name}` : `${genitiv(name)} Gehirn`;
      titel.textContent = ueberschrift;
      svg.setAttribute('aria-label', ueberschrift);
      const innen = f?.innen ?? {};
      ich.textContent = id === 'vision' ? '' : f?.haustier ? `${f.geschenk || 'Ein Haustier.'} Ein Tier denkt ohne Worte und braucht keine KI: Futter, Zuneigung und Schlaf reichen.`
        : innen.ich || innen.stimmung_text || `${name} hat noch nicht selbst nachgedacht. Das passiert in einem eigenen kurzen Moment, jede Stunde, wenn ${name} wach ist.`;
      ich.hidden = id === 'vision';
      legende.innerHTML = id === 'vision'
        ? '<span><i class="eigen"></i>sein eigenes Programm, ohne KI</span><span><i class="ki"></i>KI (nur wenn er wach ist)</span><span><i class="aus"></i>ruht</span>'
        : f?.haustier ? '<span><i class="eigen"></i>Herz und Instinkt, ohne KI</span><span><i class="aus"></i>ruht</span>'
        : `<span><i class="eigen"></i>${name}s Herz, ohne KI</span><span><i class="ki"></i>eigene KI (kurzer Moment zum Nachdenken, jede Stunde)</span><span><i class="aus"></i>ruht</span>`;
      baueWerte();
      protokollStand = '';
      auffrischen();
      const s = id === 'vision' ? letzterSchlag : schlagFreund[id];
      if (s) zeige(s);
    });
    if (wahl) rechts.append(wahl);
    rechts.append(ich, el('h3', 'unterueberschrift', 'Wie es gerade geht'), werteBox, el('h3', 'unterueberschrift', 'Was zuletzt passiert ist'), protokoll);
    ansicht.append(karte, rechts);
    box.append(ansicht);

    // Werte, Protokoll und Uhr laufen jede Sekunde mit, nicht nur beim Herzschlag
    let protokollStand = '';
    function datenJetzt() {
      const r = herz.jetzt();
      if (wer === 'vision') return r;
      const F = r.freunde?.[wer];
      return F ? { ...F, wach: false, freund: wer } : { werte: {}, protokoll: [], wach: false, freund: wer };
    }
    function auffrischen() {
      const r = datenJetzt();
      for (const [k, { f, zahl }] of Object.entries(fuell)) { const w = Math.round(r.werte[k] ?? 0); f.style.width = `${w}%`; zahl.textContent = String(w); }
      const stand = wer + r.protokoll.map((e) => e.zeit).join(',');
      if (stand !== protokollStand) {
        protokollStand = stand;
        protokoll.replaceChildren(...[...r.protokoll].reverse().slice(0, 30).map((e) => {
          const li = el('li', e.art);
          li.append(el('span', 'zeit', uhr(e.zeit)), el('span', '', e.text));
          return li;
        }));
      }
      liveUhr.textContent = new Date().toLocaleTimeString('de-DE');
      const bis = Math.max(0, Math.round((naechsterSchlag - Date.now()) / 1000));
      puls.textContent = r.wach ? 'wach · KI denkt' : `${r.freund && r.modus === 'schlafen' ? 'schläft · ' : ''}nächster Herzschlag in ${bis} s`;
    }
    auffrischen();
    let weg = 0; // das Panel baut erst unsichtbar zusammen, darum ein paar Sekunden Geduld, bevor die Uhr stoppt
    const takt = setInterval(() => {
      if (!karte.isConnected) { if (++weg > 3) clearInterval(takt); return; }
      weg = 0;
      auffrischen();
    }, 1000);

    let laeuft = 0;
    async function zeige(s) {
      const meinLauf = ++laeuft;
      const r = s.r;
      auffrischen();
      const fn = r.freund ? freundName(r.freund) : null;
      gerade.textContent = s.ereignis ? s.ereignis.text : r.einschub ? `Autopilot: ${r.einschub.text}` : r.wach ? 'Vision ist wach und denkt selbst (KI).'
        : fn ? (r.modus === 'schlafen' ? `${fn} schläft. Das Herz schlägt ruhig weiter.` : r.nahVision ? `${fn} ist bei Vision.` : `Herzschlag. ${fn} ist unterwegs in der Stadt.`)
        : 'Herzschlag. Nichts Neues. Der Autopilot macht weiter.';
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
    const h = { box: karte, zeige, wer: () => wer };
    hoerer.add(h);
    if (letzterSchlag) setTimeout(() => zeige(letzterSchlag), 60);
  }

  // ---------- Seelen-Leiter im Panel ----------
  function zeigeSeele(aussen) {
    const inhalt = el('div');
    const wahl = wahlLeiste('vision', (id) => { inhalt.replaceChildren(); seeleVon(inhalt, id); }, false);
    if (wahl) aussen.append(wahl);
    aussen.append(inhalt);
    seeleVon(inhalt, 'vision');
  }
  function seeleVon(box, wer) {
    const l = leiter(wer);
    const N = wer === 'vision' ? 'Vision' : freundName(wer);
    if (wer !== 'vision') {
      const innen = freunde().find((f) => f.id === wer)?.innen ?? {};
      if (innen.ich) box.append(el('p', 'freund-ich', innen.ich));
    }
    box.append(el('p', 'stimmung', `Worüber ${N} nachdenkt und was ${wer === 'vision' ? 'er' : N} glaubt. Eine Frage steigt Stufe für Stufe auf, wenn ${wer === 'vision' ? 'er' : N} an mehreren Tagen daran denkt. Erst ganz oben ist es eine Überzeugung, nach der gehandelt wird.`));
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
    if (!offen.length) box.append(el('p', 'leer', wer === 'vision' ? 'Noch keine offenen Fragen. Was ihn beschäftigt, entscheidet Vision selbst, wenn er wach ist.' : `Noch keine offenen Fragen. Was ${N} beschäftigt, entscheidet ${N} selbst im eigenen Moment zum Nachdenken.`));
    for (const f of [...offen].sort((a, b) => b.stufe - a.stufe || b.tageGedacht - a.tageGedacht)) {
      const k = el('div', `seele-karte stufe-${f.stufe}`);
      const seit = f.seitTagen === 0 ? 'seit heute' : `seit ${f.seitTagen} ${f.seitTagen === 1 ? 'Tag' : 'Tagen'}`;
      k.append(el('div', 'seele-oben', `F${f.nr} · ${f.stufenName} · ${seit} im Kopf`));
      k.append(el('div', 'seele-text', f.text));
      if (f.ansicht) k.append(el('div', 'seele-ansicht', `Antwort bisher: ${f.ansicht}`));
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
