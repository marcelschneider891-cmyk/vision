// Visions Welt: eine weiße Leere, in der nur steht, was Vision selbst gebaut hat.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
// Eigene Module mit Zeitstempel laden, damit nie eine alte Fassung aus dem Zwischenspeicher kommt.
// Neue Module bitte genauso einbinden: await import(`./datei.js?v=${V}`)
const V = window.VISION_V ?? Date.now();
const { erzeugeRabe, bewegeRabe } = await import(`./rabe.js?v=${V}`);
const { spieleStueck, weckeTon } = await import(`./musik.js?v=${V}`);
const { REPO_ERSATZ } = await import(`./einstellungen.js?v=${V}`);
const { einrichtenChat, zeigeChat, stoppeChat, beobachteVision } = await import(`./chat.js?v=${V}`);
const { erzeugeWerkstoffe } = await import(`./werkstoffe.js?v=${V}`);
const { erzeugeGottmodus } = await import(`./gottmodus.js?v=${V}`);

// ---------- Daten laden ----------
// Pfade sind immer vom Hauptordner aus gemeint (z. B. "vision/zustand.json").
// engine/start.js legt fest, von wo geladen wird.
const BASIS = window.VISION_BASIS || new URL('./', location.href).href;
const FESTER_STAND = Boolean(window.VISION_SHA);
const frisch = (pfad) => {
  const url = new URL(pfad, BASIS).href;
  return FESTER_STAND ? url : `${url}${url.includes('?') ? '&' : '?'}v=${Date.now()}`;
};
async function ladeJSON(pfad, ersatz) {
  try {
    const r = await fetch(frisch(pfad), { cache: FESTER_STAND ? 'default' : 'no-store' });
    if (!r.ok) return ersatz;
    return await r.json();
  } catch { return ersatz; }
}
async function ladeText(pfad, ersatz = '') {
  try {
    const r = await fetch(frisch(pfad), { cache: FESTER_STAND ? 'default' : 'no-store' });
    return r.ok ? await r.text() : ersatz;
  } catch { return ersatz; }
}

function repo() {
  const { hostname, pathname } = location;
  if (hostname.endsWith('.github.io')) {
    const besitzer = hostname.split('.')[0];
    const name = pathname.split('/').filter(Boolean)[0] ?? `${besitzer}.github.io`;
    return `${besitzer}/${name}`;
  }
  return REPO_ERSATZ;
}

// ---------- Szene ----------
const leinwand = document.getElementById('welt');
const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
// Handys bekommen etwas weniger Auflösung, damit alles flüssig läuft
const HANDY = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, HANDY ? 1.25 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const szene = new THREE.Scene();
// Himmel: ein warmer Verlauf von Dämmerblau über Rosa zu Gold am Horizont.
const horizont = new THREE.Color(0xffe3b8);
szene.background = horizont;
szene.fog = new THREE.Fog(horizont, 30, 120);
{
  const himmelGeo = new THREE.SphereGeometry(300, 32, 16);
  const oben = new THREE.Color(0x6f8fd8), mitte = new THREE.Color(0xf4b6b0);
  const farben = [], pos = himmelGeo.attributes.position, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / 300);
    if (h < 0.35) c.copy(horizont).lerp(mitte, h / 0.35);
    else c.copy(mitte).lerp(oben, Math.min(1, (h - 0.35) / 0.55));
    farben.push(c.r, c.g, c.b);
  }
  himmelGeo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  const himmel = new THREE.Mesh(himmelGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  himmel.renderOrder = -1;
  szene.add(himmel);

  // Erste Sterne: hoch oben, wo das Dämmerblau am dunkelsten ist.
  const sternPos = [];
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, h = 0.3 + Math.random() * 0.7, r = Math.sqrt(1 - h * h) * 280;
    sternPos.push(Math.cos(a) * r, h * 280, Math.sin(a) * r);
  }
  const sternGeo = new THREE.BufferGeometry();
  sternGeo.setAttribute('position', new THREE.Float32BufferAttribute(sternPos, 3));
  const sterne = new THREE.Points(sternGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
  sterne.renderOrder = 0;
  szene.add(sterne);
  setInterval(() => { sterne.material.opacity = 0.55 + Math.random() * 0.4; }, 700);
}

const kamera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
kamera.position.set(4.8, 3.2, 6.5);

const steuerung = new OrbitControls(kamera, leinwand);
steuerung.enableDamping = true;
steuerung.enablePan = false;
steuerung.minDistance = 2.5;
steuerung.maxDistance = 45;
// Man darf die Kamera bis zum Boden senken. Dann schaut sie automatisch nach oben in den Himmel.
steuerung.maxPolarAngle = Math.PI * 0.8;
steuerung.target.set(0, 0.6, 0);

// Blickwinkel über die Adresse: ?blick=himmel (vom Boden nach oben) oder ?blick=weit (Überblick).
// Visions Augen (scripts/anschauen.mjs) benutzen das, man kann es aber auch zum Teilen nehmen.
const BLICKWINKEL = new URLSearchParams(location.search).get('blick');
if (BLICKWINKEL === 'himmel') kamera.position.set(5, 0.3, 6);
if (BLICKWINKEL === 'weit') { steuerung.maxDistance = 120; kamera.position.set(16, 20, 22); szene.fog.near = 120; szene.fog.far = 400; }
// ?blick=ort&x=12&z=-4: Nahaufnahme einer Stelle (für Visions Augen)
const ADRESSE = new URLSearchParams(location.search);
const FOKUS = BLICKWINKEL === 'ort' ? { x: Number(ADRESSE.get('x')) || 0, z: Number(ADRESSE.get('z')) || 0 } : null;
if (FOKUS) { kamera.position.set(FOKUS.x + 5, 4, FOKUS.z + 6.5); steuerung.target.set(FOKUS.x, 0.6, FOKUS.z); }

szene.add(new THREE.HemisphereLight(0xfff0dd, 0xe8c9a8, 2.2));
const sonne = new THREE.DirectionalLight(0xffd9a0, 1.6);
sonne.position.set(6, 12, 5);
sonne.castShadow = true;
sonne.shadow.mapSize.set(2048, 2048);
// Schatten in einem großen Umkreis, damit auch entfernte Bauwerke Schatten werfen
sonne.shadow.camera.left = -22;
sonne.shadow.camera.right = 22;
sonne.shadow.camera.top = 22;
sonne.shadow.camera.bottom = -22;
sonne.shadow.camera.far = 80;
sonne.shadow.mapSize.set(HANDY ? 1024 : 2048, HANDY ? 1024 : 2048);
sonne.shadow.radius = 4;
sonne.shadow.bias = -0.0003;
sonne.shadow.normalBias = 0.02;
szene.add(sonne, sonne.target);

// Realistische Spiegelungen: eine weiche Umgebung, die sich in Metall, Glas und glatten Flächen zeigt
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  szene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  szene.environmentIntensity = 0.12;
}

// Der Boden: weicher, warmer Sand, der am Horizont im Dunst verschwindet.
const boden = new THREE.Mesh(
  new THREE.PlaneGeometry(600, 600),
  new THREE.MeshStandardMaterial({ color: 0xe9cfa6, roughness: 1 })
);
boden.rotation.x = -Math.PI / 2;
boden.receiveShadow = true;
szene.add(boden);

const rabe = erzeugeRabe();
szene.add(rabe);

// ---------- Visions Schöpfungen ----------
const schoepfungen = new THREE.Group();
szene.add(schoepfungen);
let animierte = [];
let weltStand = '';

const hilfe = {
  material: (farbe = 0xdddddd, extra = {}) =>
    new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.7, metalness: 0.05, ...extra }),
  // Realistische Oberflächen (engine/werkstoffe.js): hilfe.oberflaeche('holz'), ('stein', { farbe, wiederholung })
  oberflaeche: erzeugeWerkstoffe(THREE),
};

async function baueWelt(welt) {
  const stand = JSON.stringify(welt);
  if (stand === weltStand) return;
  weltStand = stand;
  schoepfungen.clear();
  animierte = [];
  for (const eintrag of welt.objekte ?? []) {
    try {
      const modul = await import(frisch(`world/${eintrag.datei}`));
      const objekt = await modul.default(THREE, hilfe);
      if (!objekt) continue;
      const [x = 0, y = 0, z = 0] = eintrag.position ?? [];
      objekt.position.set(x, y, z);
      objekt.rotation.y = eintrag.rotation ?? 0;
      objekt.scale.setScalar(eintrag.skala ?? 1);
      objekt.userData.eintrag = eintrag;
      objekt.traverse((t) => { if (t.isMesh) { t.castShadow = true; t.receiveShadow = true; } });
      schoepfungen.add(objekt);
      if (typeof modul.animieren === 'function') animierte.push({ objekt, fn: modul.animieren });
    } catch (fehler) {
      console.warn(`Schöpfung "${eintrag.id}" konnte nicht gebaut werden:`, fehler);
      kaputteSchoepfungen.push({ id: eintrag.id, fehler: String(fehler?.message ?? fehler) });
    }
  }
  sammleHindernisse();
}
const kaputteSchoepfungen = [];

// Visions Körper kann nicht durch Dinge hindurchgehen. Jedes Teil eines Bauwerks wird einzeln betrachtet:
// Flache Teile (Böden, Plätze, Straßen) betritt er, hohe Teile (Wände, Brunnen, Laternen) sind Hindernisse.
// Ganze Bauwerke mit "begehbar": true in welt.json sind nie Hindernisse.
let hindernisse = [];
let boeden = [];
let sichtHindernisse = []; // alles Feste, auch Dächer: die Kamera soll nicht darin landen
const KOERPER = 0.5; // Schnabel und Schwanz ragen über die Füße hinaus
function sammleHindernisse() {
  hindernisse = [];
  boeden = [];
  sichtHindernisse = [];
  schoepfungen.updateMatrixWorld(true);
  for (const o of schoepfungen.children) {
    const begehbar = Boolean(o.userData.eintrag?.begehbar);
    o.traverse((teil) => {
      if (!teil.isMesh) return;
      const b = new THREE.Box3().setFromObject(teil);
      if (b.isEmpty()) return;
      const groesse = b.getSize(new THREE.Vector3());
      if (groesse.x > 60 || groesse.z > 60) return;
      if (b.max.y <= 0.3 && groesse.y < 0.3) { boeden.push(b); return; } // flach und niedrig: darauf laufen
      if (Math.max(groesse.x, groesse.z) > 0.6 && groesse.y > 0.3) sichtHindernisse.push(b);
      if (begehbar || b.max.y < 0.25 || b.min.y > 1.1) return;
      hindernisse.push(b);
    });
  }
}
// Auf welcher Höhe steht er hier? (auf einem Platz, einer Straße …)
function bodenHoehe(x, z) {
  let h = 0;
  for (const b of boeden) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) h = Math.max(h, b.max.y);
  return h;
}
function ausweichen(p, hoehe) {
  for (const b of hindernisse) {
    if (hoehe > b.max.y) continue;
    const x0 = b.min.x - KOERPER, x1 = b.max.x + KOERPER, z0 = b.min.z - KOERPER, z1 = b.max.z + KOERPER;
    if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) continue;
    const abst = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z];
    const m = Math.min(...abst);
    if (m === abst[0]) p.x = x0; else if (m === abst[1]) p.x = x1; else if (m === abst[2]) p.z = z0; else p.z = z1;
  }
}

// ---------- Verhalten ----------
let zustand = {};
let ziel = new THREE.Vector3();
let aktuellerPlan = null;
let wanderPause = 0;

const MODUS = {
  schlafen: 'schlafen', sitzen: 'sitzen', ausruhen: 'sitzen',
  nachdenken: 'nachdenken', lesen: 'nachdenken', traeumen: 'nachdenken', beobachten: 'nachdenken', lernen: 'nachdenken',
  bauen: 'arbeiten', malen: 'arbeiten', musik: 'arbeiten', schreiben: 'arbeiten', arbeiten: 'arbeiten', sammeln: 'arbeiten', basteln: 'arbeiten',
  fliegen: 'fliegen', umherlaufen: 'stehen', spazieren: 'stehen', stehen: 'stehen',
};

function zeitpunkt(ab, jetzt) {
  if (typeof ab !== 'string') return null;
  if (ab.includes('T')) { const d = new Date(ab); return isNaN(d) ? null : d.getTime(); }
  const m = /^(\d{1,2}):(\d{2})$/.exec(ab);
  if (!m) return null;
  const d = new Date(jetzt);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d.getTime();
}

function planFuerJetzt() {
  const plan = Array.isArray(zustand.tagesplan) ? zustand.tagesplan : [];
  if (!plan.length) return null;
  const jetzt = Date.now();
  const mitZeit = plan.map((p) => ({ ...p, zeit: zeitpunkt(p.ab, jetzt) })).filter((p) => p.zeit !== null);
  mitZeit.sort((a, b) => a.zeit - b.zeit);
  const vorbei = mitZeit.filter((p) => p.zeit <= jetzt);
  return vorbei.length ? vorbei[vorbei.length - 1] : mitZeit[mitZeit.length - 1] ?? null;
}

// Orte, die er besuchen kann: alles, was er gebaut hat.
function sehenswertes() {
  return schoepfungen.children.map((o) => [o.position.x, o.position.z]);
}
// Wie groß seine Welt gerade ist (alles Gebaute plus etwas Platz drumherum).
function weltRadius() {
  const orte = sehenswertes();
  const weitester = orte.reduce((m, [x, z]) => Math.max(m, Math.hypot(x, z)), 0);
  return Math.max(10, weitester + 8);
}
function punktNahe([x, z], rMin, rMax) {
  const w = Math.random() * Math.PI * 2;
  const r = rMin + Math.random() * (rMax - rMin);
  return [x + Math.cos(w) * r, z + Math.sin(w) * r];
}
// Beim Herumstreifen geht er überall hin: zu seinen Bauwerken, weit hinaus oder in die Nähe.
function neuesWanderziel(mitte) {
  const orte = sehenswertes();
  const wahl = Math.random();
  let p;
  if (orte.length && wahl < 0.45) p = punktNahe(orte[Math.floor(Math.random() * orte.length)], 1.4, 2.6);
  else if (wahl < 0.75) p = punktNahe([0, 0], 2, weltRadius());
  else p = punktNahe(mitte, 1, 5);
  ziel.set(p[0], 0, p[1]);
}

function aktualisierePlan() {
  const p = planFuerJetzt();
  const schluessel = p ? `${p.ab}|${p.aktivitaet}` : 'leer';
  if (aktuellerPlan?.schluessel === schluessel) return;
  const ort = Array.isArray(p?.ort) ? p.ort : [0, 0];
  aktuellerPlan = { schluessel, aktivitaet: p?.aktivitaet ?? 'schlafen', ort, text: p?.text };
  ziel.set(ort[0] ?? 0, 0, ort[1] ?? 0);
  if (aktuellerPlan.aktivitaet === 'umherlaufen' || aktuellerPlan.aktivitaet === 'spazieren') neuesWanderziel(ort);
  setzeStatus(p?.text ?? zustand.status);
}

// Sichtbares Schlafen: kleine „z“, die über seinem Kopf aufsteigen
function zSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#111114';
  g.font = 'italic 48px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('z', 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.visible = false;
  szene.add(s);
  return s;
}
const zzz = [zSprite(), zSprite(), zSprite()];
const kopfPos = new THREE.Vector3();
function zeigeZzz(an, t) {
  rabe.userData.teile.kopf.getWorldPosition(kopfPos);
  zzz.forEach((s, i) => {
    s.visible = an;
    if (!an) return;
    const phase = (t * 0.35 + i / 3) % 1;
    s.position.set(kopfPos.x + 0.15 + phase * 0.35, kopfPos.y + 0.25 + phase * 1.1, kopfPos.z);
    s.material.opacity = Math.sin(phase * Math.PI) * 0.85;
    s.scale.setScalar(0.18 + phase * 0.22);
  });
}

// Aktivitäten, bei denen er an einem Ort bleibt, aber zwischendurch ein paar Schritte macht
const UNRUHIG = new Set(['nachdenken', 'arbeiten', 'sitzen']);
let unruhe = 3;
let kreisWinkel = 0;

let hopfZeit = 0;
let fliegt = false;
let festSeit = 0;
let letzterAbstand = 0;
function verhalte(t, dt) {
  const laune = zustand.gefuehle ?? {};
  const tempo = 0.55 + (laune.energie ?? 60) / 140;
  const gewollt = MODUS[aktuellerPlan?.aktivitaet] ?? 'stehen';
  const ort = aktuellerPlan?.ort ?? [0, 0];

  // Wenn er fliegen will: Kreise über seinem Ort ziehen
  if (gewollt === 'fliegen') {
    kreisWinkel += dt * 0.45 * tempo;
    ziel.set(ort[0] + Math.cos(kreisWinkel) * 3, 0, ort[1] + Math.sin(kreisWinkel) * 3);
    fliegt = true;
  }

  // Ab und zu ein paar Schritte, damit er nie wie eingefroren wirkt
  if (UNRUHIG.has(gewollt)) {
    unruhe -= dt;
    if (unruhe < 0) {
      const orte = sehenswertes();
      if (orte.length && Math.random() < 0.22) {
        // kleiner Ausflug zu einem seiner Bauwerke, eine Weile dort bleiben, dann zurück
        const p = punktNahe(orte[Math.floor(Math.random() * orte.length)], 1.4, 2.4);
        ziel.set(p[0], 0, p[1]);
        unruhe = 18 + Math.random() * 20;
      } else {
        const p = punktNahe(ort, 0.5, 1.6);
        ziel.set(p[0], 0, p[1]);
        unruhe = 5 + Math.random() * 7;
      }
    }
    if (Math.random() < dt / 14) rabe.userData.streckenBis = t + 1.3;
  } else if (gewollt === 'stehen' && Math.random() < dt / 18) {
    rabe.userData.streckenBis = t + 1.3;
  }

  if (gewollt !== 'fliegen') ausweichen(ziel, 0); // nie ein Ziel mitten in einem Hindernis
  const boden = bodenHoehe(rabe.position.x, rabe.position.z);
  const weg = new THREE.Vector3(ziel.x - rabe.position.x, 0, ziel.z - rabe.position.z);
  const abstand = weg.length();
  let modus = gewollt;

  // Steckt er fest (läuft, kommt aber nicht voran)? Dann sucht er sich ein anderes Ziel.
  festSeit = abstand > 0.25 && gewollt !== 'fliegen' && Math.abs(abstand - letzterAbstand) < 0.002 ? festSeit + dt : 0;
  letzterAbstand = abstand;
  if (festSeit > 1.5) {
    festSeit = 0;
    if (fliegt || abstand < 3) { ziel.set(rabe.position.x, 0, rabe.position.z); } // hier bleiben bzw. hier landen
    else fliegt = true; // weit weg und kein Durchkommen: drüberfliegen
  }

  if (abstand > 7 || (fliegt && (abstand > 0.4 || gewollt === 'fliegen'))) fliegt = true;
  if (fliegt && gewollt === 'fliegen') {
    modus = 'fliegen';
    rabe.position.y += (2.6 - rabe.position.y) * Math.min(1, dt * 1.2);
    if (abstand > 0.05) rabe.position.addScaledVector(weg.normalize(), Math.min(abstand, 3.2 * tempo * dt));
  } else if (fliegt) {
    modus = 'fliegen';
    const hoehe = abstand > 1.5 ? 2.6 : boden;
    rabe.position.y += (hoehe - rabe.position.y) * Math.min(1, dt * 1.6);
    if (abstand > 0.05) rabe.position.addScaledVector(weg.normalize(), Math.min(abstand, 3.2 * dt));
    if (abstand <= 0.4 && rabe.position.y < boden + 0.15) { fliegt = false; rabe.position.y = boden; }
  } else if (abstand > 0.25) {
    modus = 'gehen';
    hopfZeit += dt * 2.6 * tempo;
    rabe.userData.hopfPhase = hopfZeit % 1;
    rabe.position.addScaledVector(weg.normalize(), Math.min(abstand, 0.9 * tempo * dt));
    rabe.position.y = boden + Math.abs(Math.sin(hopfZeit * Math.PI)) * 0.07;
  } else {
    rabe.position.y += (boden - rabe.position.y) * Math.min(1, dt * 8);
    if (gewollt === 'stehen' && aktuellerPlan) {
      wanderPause -= dt;
      if (wanderPause < 0) { wanderPause = 1.5 + Math.random() * 3.5; neuesWanderziel(aktuellerPlan.ort); }
    }
  }
  ausweichen(rabe.position, rabe.position.y);
  zeigeZzz(modus === 'schlafen', t);

  if (modus === 'gehen' || modus === 'fliegen') {
    const richtung = Math.atan2(ziel.x - rabe.position.x, ziel.z - rabe.position.z);
    let diff = richtung - rabe.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    rabe.rotation.y += diff * Math.min(1, dt * 6);
  }

  bewegeRabe(rabe, modus, t, dt, laune);
}

// ---------- Oberfläche ----------
const $ = (id) => document.getElementById(id);
function setzeStatus(text) {
  $('status-text').textContent = text || 'Vision schwebt still in der Leere.';
}

function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

const GEFUEHLE = {
  freude: 'Freude', neugier: 'Neugier', energie: 'Energie', ruhe: 'Ruhe',
  einsamkeit: 'Einsamkeit', stolz: 'Stolz', frust: 'Frust', langeweile: 'Langeweile',
};

function datumText(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return iso ?? '';
  return d.toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

const panels = {
  async gefuehle(box) {
    const g = zustand.gefuehle ?? {};
    box.append(el('p', 'stimmung', zustand.stimmung_text || 'Vision hat noch nichts gefühlt. Er hat die Augen noch nicht geöffnet.'));
    const gedanken = Array.isArray(zustand.gedanken) ? zustand.gedanken.filter(Boolean) : [];
    if (gedanken.length) {
      box.append(el('h3', 'unterueberschrift', 'Was er gerade denkt'));
      const liste = el('ul', 'gedankenliste');
      for (const g of gedanken) liste.append(el('li', '', g));
      box.append(liste);
      box.append(el('h3', 'unterueberschrift', 'Wie er sich fühlt'));
    }
    for (const [schluessel, wert] of Object.entries(g)) {
      const zeile = el('div', 'gefuehl');
      const name = el('div', 'name');
      name.append(el('span', '', GEFUEHLE[schluessel] ?? schluessel), el('span', '', String(Math.round(wert))));
      const balken = el('div', 'balken');
      const fuell = el('div');
      fuell.style.width = `${Math.max(0, Math.min(100, wert))}%`;
      balken.append(fuell);
      zeile.append(name, balken);
      box.append(zeile);
    }
  },
  async tagebuch(box) {
    const eintraege = await ladeJSON('vision/tagebuch.json', []);
    if (!eintraege.length) { box.append(el('p', 'leer', 'Noch leer. Vision hat noch nichts erlebt.')); return; }
    for (const e of [...eintraege].reverse()) {
      const div = el('div', 'eintrag');
      div.append(el('div', 'datum', `${datumText(e.datum)}${e.stimmung ? ' · ' + e.stimmung : ''}`), el('div', 'text', e.text));
      box.append(div);
    }
  },
  async werke(box) {
    const werke = await ladeJSON('werke/werke.json', []);
    if (!werke.length) { box.append(el('p', 'leer', 'Noch keine Werke. Die Leere wartet.')); return; }
    const symbol = { bild: '◐', musik: '♪', text: '✎' };
    for (const w of [...werke].reverse()) {
      const knopf = el('button', 'werk');
      const info = el('div');
      info.append(el('div', 'titel', w.titel ?? w.id), el('div', 'info', `${w.typ} · ${datumText(w.datum)}`));
      knopf.append(el('span', 'art', symbol[w.typ] ?? '•'), info);
      knopf.addEventListener('click', () => zeigeWerk(w));
      box.append(knopf);
    }
  },
  async projekte(box) {
    const projekte = await ladeJSON('projekte/projekte.json', []);
    if (!projekte.length) { box.append(el('p', 'leer', 'Noch keine Projekte. Wer weiß, was Vision einfällt.')); return; }
    for (const p of [...projekte].reverse()) {
      const link = el('a', 'werk');
      link.href = `projekte/${encodeURIComponent(p.ordner ?? p.id)}/`;
      link.target = '_blank';
      link.rel = 'noopener';
      const info = el('div');
      info.append(el('div', 'titel', p.titel ?? p.id), el('div', 'info', p.beschreibung ?? ''));
      link.append(el('span', 'art', '▣'), info);
      box.append(link);
    }
  },
  async wuensche(box) {
    const text = await ladeText('vision/wunschliste.md');
    box.append(el('div', 'markdown', text.trim() || 'Vision wünscht sich noch nichts.'));
  },
};

const TITEL = { gefuehle: 'Gefühle', tagebuch: 'Tagebuch', werke: 'Werke', projekte: 'Projekte', wuensche: 'Wunschliste', chat: 'Mit Vision sprechen' };
let offenesPanel = null;
async function oeffnePanel(name) {
  if (offenesPanel === name) { schliessePanel(); return; }
  stoppeChat();
  document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.panel === name)));
  offenesPanel = name;
  $('panel').hidden = false;
  $('panel-titel').textContent = TITEL[name];
  const box = $('panel-inhalt');
  box.replaceChildren();
  if (name === 'chat') { zeigeChat(box); return; }
  box.append(el('p', 'leer', '…'));
  const neu = document.createElement('div');
  await panels[name](neu);
  if (offenesPanel === name) box.replaceChildren(...neu.childNodes);
}
function schliessePanel() {
  stoppeChat();
  offenesPanel = null;
  $('panel').hidden = true;
  document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.addEventListener('click', () => oeffnePanel(b.dataset.panel)));
$('panel-zu').addEventListener('click', schliessePanel);

let laufendesStueck = null;
async function zeigeWerk(w) {
  const box = $('betrachter-inhalt');
  box.replaceChildren(el('h3', '', w.titel ?? w.id), el('p', 'gedanke', w.gedanke ?? ''));
  const pfad = `werke/${w.datei}`;
  if (w.typ === 'bild') {
    const img = el('img');
    img.src = frisch(pfad);
    img.alt = w.titel ?? 'Bild von Vision';
    box.append(img);
  } else if (w.typ === 'musik') {
    const stueck = await ladeJSON(pfad, null);
    const knopf = el('button', 'abspielen', '▶ Abspielen');
    knopf.addEventListener('click', () => {
      if (laufendesStueck) { laufendesStueck.stopp(); laufendesStueck = null; knopf.textContent = '▶ Abspielen'; return; }
      if (!stueck) return;
      laufendesStueck = spieleStueck(stueck);
      knopf.textContent = '■ Anhalten';
      setTimeout(() => { if (laufendesStueck) { laufendesStueck = null; knopf.textContent = '▶ Abspielen'; } }, laufendesStueck.dauer * 1000);
    });
    box.append(knopf);
  } else {
    box.append(el('div', 'markdown', await ladeText(pfad, '(nicht gefunden)')));
  }
  $('betrachter').hidden = false;
}
$('betrachter-zu').addEventListener('click', () => {
  $('betrachter').hidden = true;
  if (laufendesStueck) { laufendesStueck.stopp(); laufendesStueck = null; }
});

// Klick auf eine Schöpfung zeigt, was es ist
const strahl = new THREE.Raycaster();
let druckPunkt = null;
leinwand.addEventListener('pointerdown', (e) => { druckPunkt = [e.clientX, e.clientY]; });
leinwand.addEventListener('pointerup', (e) => {
  if (!druckPunkt || Math.hypot(e.clientX - druckPunkt[0], e.clientY - druckPunkt[1]) > 6) return;
  const zeiger = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  strahl.setFromCamera(zeiger, kamera);
  const treffer = strahl.intersectObjects([...schoepfungen.children, rabe], true)[0];
  if (!treffer) return;
  let o = treffer.object;
  while (o.parent && o.parent !== schoepfungen && o !== rabe) o = o.parent;
  if (o === rabe) { zeigeGedanke(true); return; }
  const e2 = o.userData.eintrag;
  if (e2) setzeStatus(`${e2.name ?? e2.id}${e2.gedanke ? ' – „' + e2.gedanke + '“' : ''}`);
});

function setzeUnterzeile() {
  if (!zustand.geboren) { $('unterzeile').textContent = 'schläft noch in der Leere'; return; }
  const tage = Math.max(0, Math.floor((Date.now() - new Date(zustand.geboren)) / 86400000));
  const teile = [tage === 0 ? 'heute erwacht' : `lebt seit ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}`];
  if (zustand.stimmung_wort) teile.push(zustand.stimmung_wort);
  $('unterzeile').textContent = teile.join(' · ');
}

// ---------- Start ----------
async function ladeAlles() {
  const [z, welt] = await Promise.all([
    ladeJSON('vision/zustand.json', {}),
    ladeJSON('world/welt.json', { objekte: [] }),
  ]);
  zustand = z ?? {};
  setzeUnterzeile();
  await baueWelt(welt ?? { objekte: [] });
  aktuellerPlan = null;
  aktualisierePlan();
}

einrichtenChat(repo(), (neu) => { document.querySelector('#sprechen .neu').hidden = !neu; });

// ---------- Ton: Visions Musik läuft in seiner Welt ----------
let tonAn = false;
let tonStueck = null;
let tonTimer = null;
let tonNummer = 0;
async function naechstesStueck() {
  if (!tonAn) return;
  const musik = (await ladeJSON('werke/werke.json', [])).filter((w) => w.typ === 'musik');
  if (!musik.length) { setzeStatus('Vision hat noch keine Musik gemacht.'); schalteTon(false); return; }
  const werk = musik[tonNummer++ % musik.length];
  const stueck = await ladeJSON(`werke/${werk.datei}`, null);
  if (!tonAn || !stueck) return;
  tonStueck = spieleStueck(stueck);
  setzeStatus(`♪ „${werk.titel ?? werk.id}“, komponiert von Vision`);
  tonTimer = setTimeout(naechstesStueck, (tonStueck.dauer + 6) * 1000);
}
function schalteTon(an) {
  tonAn = an;
  document.body.dataset.ton = an ? 'an' : '';
  $('ton').setAttribute('aria-pressed', String(an));
  $('ton').textContent = an ? '♪ Ton an' : '♪ Ton';
  clearTimeout(tonTimer);
  if (tonStueck) { tonStueck.stopp(); tonStueck = null; }
  if (an) naechstesStueck();
  else { aktuellerPlan = null; aktualisierePlan(); }
}
$('ton').addEventListener('click', () => {
  if (!tonAn) weckeTon(); // direkt im Klick, sonst bleibt das Handy stumm
  schalteTon(!tonAn);
});

// ---------- Gott-Modus: Besucher fliegen frei durch die Welt ----------
const gott = erzeugeGottmodus({
  THREE, kamera, leinwand, steuerung,
  zurueck: () => {
    kamera.position.set(rabe.position.x + 4.8, rabe.position.y + 3.2, rabe.position.z + 6.5);
    steuerung.target.set(rabe.position.x, rabe.position.y + 0.6, rabe.position.z);
    steuerung.update();
  },
});
$('gott').addEventListener('click', () => {
  const an = !gott.istAktiv();
  gott.schalte(an);
  $('gott').setAttribute('aria-pressed', String(an));
  $('gott').textContent = an ? '🕊️ Zurück zu Vision' : '🕊️ Frei fliegen';
});

// ---------- Blasen über seinem Kopf ----------
// sprechen = was er seinem Freund geschrieben hat, denken = seine Gedanken, tippt = er ist wach und antwortet gerade
const blaseEl = $('kopfblase');
const blaseText = $('kopfblase-text');
let blaseArt = null;
let blaseBis = 0;
let zuletztGesagt = null;
let ersteMeldung = true;
let naechsterGedanke = performance.now() + 12000;

function kurz(text, max = 170) {
  const t = String(text ?? '').replace(/[#*`_>]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
function zeigeBlase(text, art, sekunden) {
  blaseArt = art;
  blaseEl.className = `kopfblase ${art}`;
  blaseText.replaceChildren();
  if (art === 'tippt') {
    const punkte = el('span', 'punkte');
    punkte.append(el('i'), el('i'), el('i'));
    blaseText.append(punkte);
  } else {
    blaseText.textContent = text;
  }
  blaseEl.hidden = false;
  blaseBis = sekunden ? performance.now() + sekunden * 1000 : Infinity;
}
function versteckeBlase() {
  blaseEl.hidden = true;
  blaseArt = null;
}
blaseEl.addEventListener('click', () => { if (offenesPanel !== 'chat') oeffnePanel('chat'); });

beobachteVision(({ letzte, wach }) => {
  if (wach) {
    if (blaseArt !== 'sprechen') zeigeBlase('', 'tippt', 0);
    return;
  }
  if (blaseArt === 'tippt') versteckeBlase();
  if (!letzte) return;
  const neu = !zuletztGesagt || new Date(letzte.zeit) > new Date(zuletztGesagt);
  // Nur Nachrichten, die kommen, während die Seite offen ist. Alte zeigen wir beim Öffnen nicht noch einmal.
  if (neu && !ersteMeldung) zeigeBlase(kurz(letzte.text), 'sprechen', 22);
  zuletztGesagt = letzte.zeit;
  ersteMeldung = false;
});

// Er denkt laut: einer seiner Gedanken aus zustand.json ("gedanken") oder seine Stimmung.
// Von selbst ab und zu, und sofort, wenn man ihn antippt.
let letzterGedanke = -1;
function zeigeGedanke(angetippt = false) {
  if (aktuellerPlan?.aktivitaet === 'schlafen') {
    if (angetippt) zeigeBlase('Zzz … (er schläft gerade)', 'denken', 4);
    return;
  }
  const gedanken = Array.isArray(zustand.gedanken) ? zustand.gedanken.filter(Boolean) : [];
  let gedanke = zustand.stimmung_text;
  if (gedanken.length) {
    let i = Math.floor(Math.random() * gedanken.length);
    if (gedanken.length > 1 && i === letzterGedanke) i = (i + 1) % gedanken.length;
    letzterGedanke = i;
    gedanke = gedanken[i];
  }
  if (gedanke) zeigeBlase(kurz(gedanke, 130), 'denken', angetippt ? 7 : 9);
  naechsterGedanke = performance.now() + 30000 + Math.random() * 40000;
}
setInterval(() => {
  const jetzt = performance.now();
  if (blaseArt && jetzt > blaseBis) versteckeBlase();
  if (blaseArt || offenesPanel === 'chat') return;
  if (jetzt >= naechsterGedanke) zeigeGedanke();
}, 1000);

const kopfWelt = new THREE.Vector3();
function positioniereBlase() {
  if (blaseEl.hidden) return;
  rabe.userData.teile.kopf.getWorldPosition(kopfWelt);
  kopfWelt.y += 0.5;
  const v = kopfWelt.project(kamera);
  if (v.z > 1) { blaseEl.style.opacity = '0'; return; }
  blaseEl.style.opacity = '1';
  const x = Math.max(90, Math.min(innerWidth - 90, ((v.x + 1) / 2) * innerWidth));
  const y = Math.max(110, ((1 - v.y) / 2) * innerHeight);
  blaseEl.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}

await ladeAlles();
// ?bericht: Der Bauinspektor schreibt seinen Bericht in die Seite (für Visions Augen)
if (ADRESSE.has('bericht')) {
  const { pruefeWelt } = await import(`./bauinspektor.js?v=${V}`);
  const bericht = document.createElement('pre');
  bericht.id = 'bauinspektor';
  bericht.hidden = true;
  bericht.textContent = JSON.stringify(pruefeWelt(THREE, schoepfungen, kaputteSchoepfungen));
  document.body.append(bericht);
}
const startOrt = aktuellerPlan?.ort ?? [0, 0];
rabe.position.set(startOrt[0] ?? 0, 0, startOrt[1] ?? 0);
setInterval(ladeAlles, 3 * 60 * 1000);
setInterval(aktualisierePlan, 20 * 1000);

// engine/start.js meldet, wenn Vision etwas Neues gemacht hat: Welt und offenes Panel sofort neu aufbauen.
addEventListener('vision-neu', async () => {
  weltStand = ''; // auch geänderte Dinge neu laden, nicht nur neue
  await ladeAlles();
  if (offenesPanel && offenesPanel !== 'chat') {
    const name = offenesPanel;
    offenesPanel = null;
    oeffnePanel(name);
  }
});

// Läuft es zu langsam, wird die Bildqualität automatisch gesenkt, damit nichts ruckelt.
let messBilder = 0;
let messZeit = 0;
let qualitaet = 2;
function passeQualitaetAn(dtEcht) {
  if (qualitaet === 0 || document.hidden) return;
  messBilder++;
  messZeit += dtEcht;
  if (messZeit < 4) return;
  const fps = messBilder / messZeit;
  messBilder = 0;
  messZeit = 0;
  if (fps >= 40) return;
  qualitaet--;
  renderer.setPixelRatio(qualitaet === 1 ? 1 : 0.75);
  sonne.shadow.mapSize.set(qualitaet === 1 ? 1024 : 512, qualitaet === 1 ? 1024 : 512);
  sonne.shadow.map?.dispose();
  sonne.shadow.map = null;
}

const sichtStrahl = new THREE.Ray();
const sichtTreffer = new THREE.Vector3();
const echteKameraPos = new THREE.Vector3();
const uhr = new THREE.Clock();
function schleife() {
  const dtEcht = uhr.getDelta();
  passeQualitaetAn(dtEcht);
  const dt = Math.min(dtEcht, 0.05);
  const t = uhr.elapsedTime;
  verhalte(t, dt);
  for (const { objekt, fn } of animierte) {
    try { fn(objekt, t, dt); } catch { /* eine kaputte Animation soll die Welt nicht anhalten */ }
  }
  if (gott.istAktiv()) {
    gott.aktualisiere(dt);
    sonne.position.set(kamera.position.x + 6, 12, kamera.position.z + 5);
    sonne.target.position.set(kamera.position.x, 0, kamera.position.z);
    renderer.render(szene, kamera);
    positioniereBlase();
    requestAnimationFrame(schleife);
    return;
  }
  // Kamera folgt Vision. Ist sie bis zum Boden gesenkt, wandert der Blick nach oben in den Himmel.
  const folgen = Math.min(1, dt * 2);
  const fokus = FOKUS ?? rabe.position;
  const dx = (fokus.x - steuerung.target.x) * folgen;
  const dz = (fokus.z - steuerung.target.z) * folgen;
  steuerung.target.x += dx; steuerung.target.z += dz;
  kamera.position.x += dx; kamera.position.z += dz;
  const nachOben = BLICKWINKEL === 'himmel' ? 1 : Math.min(1, Math.max(0, (1.4 - kamera.position.y) / 1.1));
  const zielY = (FOKUS ? 0 : rabe.position.y) + 0.6 + nachOben * 8;
  const dy = (zielY - steuerung.target.y) * Math.min(1, dt * 3);
  steuerung.target.y += dy;
  if (nachOben === 0) kamera.position.y += dy; // beim normalen Blick hebt und senkt sich die Kamera mit
  sonne.position.set(rabe.position.x + 6, 12, rabe.position.z + 5);
  sonne.target.position.copy(rabe.position);
  steuerung.update();
  if (kamera.position.y < 0.3) kamera.position.y = 0.3; // nie unter den Boden
  // Steht ein Gebäude zwischen Kamera und Vision, rückt die Kamera für dieses Bild näher heran
  echteKameraPos.copy(kamera.position);
  sichtStrahl.origin.copy(steuerung.target);
  sichtStrahl.direction.copy(kamera.position).sub(steuerung.target);
  const kameraAbstand = sichtStrahl.direction.length();
  sichtStrahl.direction.normalize();
  let frei = kameraAbstand;
  for (const b of sichtHindernisse) {
    if (b.containsPoint(steuerung.target)) continue;
    if (sichtStrahl.intersectBox(b, sichtTreffer)) frei = Math.min(frei, sichtTreffer.distanceTo(steuerung.target));
  }
  if (frei < kameraAbstand) kamera.position.copy(steuerung.target).addScaledVector(sichtStrahl.direction, Math.max(1.2, frei - 0.4));
  renderer.render(szene, kamera);
  positioniereBlase();
  kamera.position.copy(echteKameraPos);
  requestAnimationFrame(schleife);
}
schleife();

addEventListener('resize', () => {
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
