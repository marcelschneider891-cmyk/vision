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
const { erzeugeKameras } = await import(`./kameras.js?v=${V}`);
// Herz, Gehirn-Scan, Seelen-Leiter und Wesen (laufen ohne KI)
const H = await import(`./herz.js?v=${V}`);
const { erzeugeHerz, fundstueckeAm, tagVon, wesenLage } = H;
const { berechneLeiter } = await import(`./seele.js?v=${V}`);
const { erzeugeGehirn } = await import(`./gehirn.js?v=${V}`);
const { erzeugeWesen } = await import(`./wesen.js?v=${V}`);
const { erzeugeTageslicht, lichtWerte } = await import(`./tageslicht.js?v=${V}`);
const { erzeugeFundstuecke } = await import(`./fundstuecke.js?v=${V}`);
const { ladenBericht, ladenAngebote, ladenStunde, betrag, WAEHRUNG } = await import(`./laden.js?v=${V}`);
const { gemaeldeQuelle, ladeGemaelde } = await import(`./malerei.js?v=${V}`);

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
// Schärfe-Stufen: Läuft es zu langsam, wird erst die Schärfe etwas gesenkt, nie aber unter 1 (sonst wirkt alles verpixelt).
// Läuft es wieder flüssig, wird sie wieder hochgedreht.
const DPR = window.devicePixelRatio || 1;
const SCHAERFE = [
  { pr: Math.min(DPR, 2), schatten: 2048 },
  { pr: Math.min(DPR, 1.5), schatten: 2048 },
  { pr: Math.min(DPR, 1.25), schatten: 1024 },
  { pr: 1, schatten: 1024 },
];
const SCHAERFE_START = HANDY ? 1 : 0;
renderer.setPixelRatio(SCHAERFE[SCHAERFE_START].pr);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Filmische Farbwiedergabe: helle Stellen brennen nicht aus, Farben wirken wie mit einer echten Kamera aufgenommen
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

const szene = new THREE.Scene();
// Himmel: ein warmer Verlauf von Dämmerblau über Rosa zu Gold am Horizont.
const horizont = new THREE.Color(0xffe3b8);
szene.background = horizont;
szene.fog = new THREE.Fog(horizont, 30, 120);
let himmelKugel = null, sternPunkte = null; // für Tag und Nacht (engine/tageslicht.js)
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
  himmelKugel = himmel;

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
  setInterval(() => { sterne.material.opacity = (0.55 + Math.random() * 0.4) * (sterne.userData.helligkeit ?? 1); }, 700);
  sternPunkte = sterne;
}

const kamera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
kamera.position.set(4.8, 3.2, 6.5);

const steuerung = new OrbitControls(kamera, leinwand);
steuerung.enableDamping = true;
steuerung.enablePan = false;
steuerung.minDistance = 2.5;
steuerung.maxDistance = 45;
// Man darf die Kamera bis knapp über den Boden senken (nicht darunter). Dann neigt sich der Blick sanft
// nach oben in den Himmel, ohne dass sich der Drehpunkt verschiebt (sonst schwappt das Bild).
steuerung.maxPolarAngle = Math.PI * 0.53;
steuerung.rotateSpeed = 0.7;
steuerung.dampingFactor = 0.08;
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

const hemi = new THREE.HemisphereLight(0xfff0dd, 0xe8c9a8, 2.2);
szene.add(hemi);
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

// Tag und Nacht nach der echten deutschen Uhrzeit. ?licht=tag zeigt immer den Mittag (für Visions Augen).
const IMMER_TAG = new URLSearchParams(location.search).get('licht') === 'tag';
const mittagHeute = () => { const d = new Date(); d.setHours(12, 30, 0, 0); return d.getTime(); };
const tageslicht = erzeugeTageslicht({ THREE, szene, himmel: himmelKugel, sterne: sternPunkte, hemi, sonne, horizont });
const lichtJetzt = () => (IMMER_TAG ? lichtWerte(mittagHeute()) : lichtWerte());
tageslicht.aktualisiere(IMMER_TAG ? mittagHeute() : Date.now());
setInterval(() => tageslicht.aktualisiere(IMMER_TAG ? mittagHeute() : Date.now()), 5000);

// Realistische Spiegelungen: eine weiche Umgebung, die sich in Metall, Glas und glatten Flächen zeigt
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  szene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  szene.environmentIntensity = 0.12;
}

// Der Boden: eine Wiese mit Gras, Blumen, Trampelpfaden, Waldrand, Hügeln und Wolken (engine/landschaft.js)
const { erzeugeLandschaft } = await import(`./landschaft.js?v=${V}`);
const landschaft = erzeugeLandschaft({ THREE, szene, handy: HANDY });
// Schnee: fällt nur manchmal, am ehesten um den kürzesten Tag (engine/schnee.js)
const { erzeugeSchnee } = await import(`./schnee.js?v=${V}`);
const schnee = erzeugeSchnee({ THREE, szene, handy: HANDY });
// Wo steht etwas auf dem Boden? (Raster mit 0,25er Feldern, damit dort kein Gras wächst)
function bodenRaster() {
  const R = 46, F = 0.25, N = Math.ceil((2 * R) / F);
  const belegt = new Uint8Array(N * N);
  const orte = [];
  schoepfungen.updateMatrixWorld(true);
  for (const o of schoepfungen.children) {
    const gesamt = new THREE.Box3().setFromObject(o);
    if (gesamt.isEmpty()) continue;
    const g = gesamt.getSize(new THREE.Vector3()), mitte = gesamt.getCenter(new THREE.Vector3());
    const r = Math.max(g.x, g.z) / 2;
    const e = o.userData.eintrag ?? {};
    if (!e.schwebt && !/strasse|laterne/.test(e.id ?? '') && r > 0.8) orte.push({ x: mitte.x, z: mitte.z, r: Math.min(r, 3.5), gross: true });
    o.traverse((t) => {
      if (!t.isMesh || t.material?.visible === false) return;
      const b = new THREE.Box3().setFromObject(t);
      if (b.isEmpty() || b.min.y > 0.35) return;
      const x0 = Math.max(0, Math.floor((b.min.x - 0.15 + R) / F)), x1 = Math.min(N - 1, Math.floor((b.max.x + 0.15 + R) / F));
      const z0 = Math.max(0, Math.floor((b.min.z - 0.15 + R) / F)), z1 = Math.min(N - 1, Math.floor((b.max.z + 0.15 + R) / F));
      for (let zi = z0; zi <= z1; zi++) belegt.fill(1, zi * N + x0, zi * N + x1 + 1);
    });
  }
  const frei = (x, z) => { const xi = Math.floor((x + R) / F), zi = Math.floor((z + R) / F); return xi < 0 || zi < 0 || xi >= N || zi >= N || !belegt[zi * N + xi]; };
  return { orte, frei };
}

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
  // Wie hell ist es gerade? { tag, nacht, daemmerung } von 0 bis 1 (engine/tageslicht.js), z. B. damit Laternen nachts leuchten
  licht: () => lichtJetzt(),
  // Die Stadtuhr: { zeit, steht }. Wurde sie über 26 Stunden nicht aufgezogen, steht sie (engine/herz.js)
  stadtuhr: () => { const u = herz.jetzt().uhr; return u?.steht ? { zeit: u.aufgezogen + 26 * 3600000, steht: true } : { zeit: Date.now(), steht: false }; },
};
// Bilder aus dem Repository als Textur, z. B. für eine Leinwand: hilfe.bild('vision/geschenke/freund.jpg')
const bildLader = new THREE.TextureLoader();
hilfe.bild = (pfad) => {
  const t = bildLader.load(frisch(pfad));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
      const objekt = await modul.default(THREE, hilfe, eintrag);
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
  try { const { orte, frei } = bodenRaster(); landschaft.aktualisiere(orte, frei); } catch (fehler) { console.warn('Landschaft:', fehler); }
  weltVersion = samen(stand); // aus dem Inhalt der Welt, damit alle Geräte denselben Wert haben
  strecke = null; // Weg neu berechnen, die Welt hat sich geändert
}
let weltVersion = 0;
const kaputteSchoepfungen = [];

// Visions Körper kann nicht durch Dinge hindurchgehen. Jedes Teil eines Bauwerks wird einzeln betrachtet:
// Flache Teile (Böden, Plätze, Straßen) betritt er, hohe Teile (Wände, Brunnen, Laternen) sind Hindernisse.
// Bei Bauwerken mit "begehbar": true in welt.json (z. B. ein Platz) kann man auf alles bis 0,6 Höhe drauf;
// was höher ist (ein Brunnen, eine Laterne mitten auf dem Platz), bleibt ein Hindernis.
let hindernisse = [];
let boeden = [];
let sichtHindernisse = []; // alles Feste, auch Dächer: die Kamera soll nicht darin landen
let sichtTeile = []; // dieselben Teile mit ihrem 3D-Körper, um sie durchsichtig zu machen, wenn sie Vision verdecken
const verdeckt = new Set();
const verblasst = new Map(); // Teil -> { original, kopie }
const KOERPER = 0.5; // Schnabel und Schwanz ragen über die Füße hinaus
function sammleHindernisse() {
  hindernisse = [];
  boeden = [];
  sichtHindernisse = [];
  sichtTeile = [];
  verblasst.clear();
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
      if (Math.max(groesse.x, groesse.z) > 0.6 && groesse.y > 0.3) { sichtHindernisse.push(b); sichtTeile.push({ box: b, teil }); }
      if (b.max.y < 0.25 || b.min.y > 1.1) return;
      if (begehbar && b.max.y <= 0.6) { if (Math.min(groesse.x, groesse.z) > 1) boeden.push(b); return; }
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

// ---------- Herz und Wesen ----------
const herz = erzeugeHerz();
let seeleDaten = { fragen: [] };
let innenDaten = {};   // was Visions Freunde selbst denken (world/innen.json, gehört ihnen)
let wesenListe = [];
const fundstuecke = erzeugeFundstuecke({ THREE, szene, gueltig: (p) => gueltig(p), bodenHoehe, herz, fundstueckeAm, tagVon });
const freundGezeigt = new Map(); // "id|Text" -> wann zuletzt ein Gedanke eines Freundes gezeigt wurde
const naechsterFreundGedanke = new Map();
const wesen = erzeugeWesen({ THREE, szene, hilfe, frisch, gueltig: (p) => gueltig(p), bodenHoehe, kamera, frei: (x, z) => !steckt(x, z, 0.35), weltStand: () => weltVersion, wesenLage });

// ---------- Verhalten ----------
let zustand = {};
let ziel = new THREE.Vector3();
let aktuellerPlan = null;

const MODUS = {
  schlafen: 'schlafen', sitzen: 'sitzen', ausruhen: 'sitzen',
  nachdenken: 'nachdenken', lesen: 'nachdenken', traeumen: 'nachdenken', beobachten: 'nachdenken', lernen: 'nachdenken',
  bauen: 'arbeiten', malen: 'arbeiten', musik: 'arbeiten', schreiben: 'arbeiten', arbeiten: 'arbeiten', sammeln: 'arbeiten', basteln: 'arbeiten',
  fliegen: 'fliegen', umherlaufen: 'stehen', spazieren: 'stehen', stehen: 'stehen',
  essen: 'arbeiten', trinken: 'arbeiten', fuettern: 'arbeiten', kaffee: 'arbeiten', aufziehen: 'arbeiten',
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

// Wird ein Bedürfnis zu stark, übernimmt sein Autopilot (engine/herz.js) für eine Weile den Tagesplan
function planFuerJetzt() {
  const normal = planNachTagesplan();
  const einschub = herz.einschub(Date.now());
  if (einschub) return { ...einschub, vorOrt: normal?.ort ?? einschub.ort };
  return normal;
}
function planNachTagesplan() {
  const plan = Array.isArray(zustand.tagesplan) ? zustand.tagesplan : [];
  if (!plan.length) return null;
  const jetzt = Date.now();
  const mitZeit = plan.map((p) => ({ ...p, zeit: zeitpunkt(p.ab, jetzt) })).filter((p) => p.zeit !== null);
  mitZeit.sort((a, b) => a.zeit - b.zeit);
  const vorbei = mitZeit.filter((p) => p.zeit <= jetzt);
  if (vorbei.length) {
    const i = mitZeit.indexOf(vorbei[vorbei.length - 1]);
    return { ...mitZeit[i], vorOrt: mitZeit[i - 1]?.ort ?? mitZeit[mitZeit.length - 1].ort };
  }
  // Alles liegt noch vor uns: dann gilt der letzte Eintrag, und zwar seit gestern
  const letzter = mitZeit[mitZeit.length - 1];
  if (!letzter) return null;
  return { ...letzter, zeit: letzter.zeit - 86400000, vorOrt: mitZeit[mitZeit.length - 2]?.ort ?? letzter.ort };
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

// ---------- Fahrplan: wo Vision wann ist ----------
// Alle Geräte rechnen denselben Weg aus. Er hängt nur von Visions Tagesplan, seiner Welt und der Uhrzeit ab,
// nicht vom Zufall des einzelnen Geräts. Darum sehen Handy und PC immer dasselbe.
function samen(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function zufallsQuelle(start) {
  let x = start || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
}
function punktNahe(zufall, [x, z], rMin, rMax) {
  const w = zufall() * Math.PI * 2;
  const r = rMin + zufall() * (rMax - rMin);
  return [x + Math.cos(w) * r, z + Math.sin(w) * r];
}
const hilfsPunkt = new THREE.Vector3();
function steckt(x, z, rand = KOERPER) {
  for (const h of hindernisse) if (x > h.min.x - rand && x < h.max.x + rand && z > h.min.z - rand && z < h.max.z + rand) return true;
  return false;
}
function gueltig([x, z]) {
  hilfsPunkt.set(x, 0, z);
  for (let i = 0; i < 6 && steckt(hilfsPunkt.x, hilfsPunkt.z, KOERPER - 0.01); i++) ausweichen(hilfsPunkt, 0);
  if (!steckt(hilfsPunkt.x, hilfsPunkt.z, KOERPER - 0.01)) return [hilfsPunkt.x, hilfsPunkt.z];
  // eingeklemmt zwischen mehreren Dingen: den nächsten freien Platz im Kreis drumherum suchen
  for (let r = 0.5; r <= 8; r += 0.5) {
    for (let k = 0; k < 16; k++) {
      const w = (k / 16) * Math.PI * 2;
      const px = x + Math.cos(w) * r, pz = z + Math.sin(w) * r;
      if (!steckt(px, pz)) return [px, pz];
    }
  }
  return [hilfsPunkt.x, hilfsPunkt.z];
}
// Wie hoch ist das Höchste (auch Dächer) entlang eines Weges? Darüber muss er fliegen.
function hoechstesAufWeg(a, b, rand = 0.8) {
  let top = 0;
  const x0 = Math.min(a[0], b[0]) - rand, x1 = Math.max(a[0], b[0]) + rand;
  const z0 = Math.min(a[1], b[1]) - rand, z1 = Math.max(a[1], b[1]) + rand;
  const laenge = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const schritte = Math.max(1, Math.ceil(laenge / 0.4));
  for (const h of [...sichtHindernisse, ...hindernisse]) {
    if (h.max.y <= top || h.max.x < x0 || h.min.x > x1 || h.max.z < z0 || h.min.z > z1) continue;
    for (let i = 0; i <= schritte; i++) {
      const x = a[0] + (b[0] - a[0]) * (i / schritte), z = a[1] + (b[1] - a[1]) * (i / schritte);
      if (x > h.min.x - rand && x < h.max.x + rand && z > h.min.z - rand && z < h.max.z + rand) { top = h.max.y; break; }
    }
  }
  return top;
}
window.visionHindernisse = () => hindernisse.map((h) => [h.min.x, h.min.y, h.min.z, h.max.x, h.max.y, h.max.z]);
window.visionWesen = () => wesen;
// Führt der gerade Weg durch ein Hindernis? Dann fliegt er drüber.
function wegVersperrt(a, b) {
  const laenge = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const schritte = Math.ceil(laenge / 0.5);
  for (let i = 1; i < schritte; i++) {
    const x = a[0] + (b[0] - a[0]) * (i / schritte), z = a[1] + (b[1] - a[1]) * (i / schritte);
    for (const h of hindernisse) if (x > h.min.x - KOERPER && x < h.max.x + KOERPER && z > h.min.z - KOERPER && z < h.max.z + KOERPER) return true;
  }
  return false;
}
function wanderZiel(zufall, mitte) {
  const orte = sehenswertes();
  const wahl = zufall();
  if (orte.length && wahl < 0.45) return punktNahe(zufall, orte[Math.floor(zufall() * orte.length)], 1.4, 2.6);
  if (wahl < 0.75) return punktNahe(zufall, [0, 0], 2, weltRadius());
  return punktNahe(zufall, mitte, 1, 5);
}

const UNRUHIG = new Set(['nachdenken', 'arbeiten', 'sitzen']);
let strecke = null;

function neueStrecke(eintrag) {
  const aktivitaet = eintrag?.aktivitaet ?? 'schlafen';
  const modus = MODUS[aktivitaet] ?? 'stehen';
  const ort = Array.isArray(eintrag?.ort) ? eintrag.ort : [0, 0];
  const vorOrt = Array.isArray(eintrag?.vorOrt) ? eintrag.vorOrt : ort;
  const tempo = 1; // feste Geschwindigkeit, damit sich sein Weg nicht bei jeder Gefühlsänderung neu berechnet
  const start = eintrag?.zeit ?? Date.now();
  const zufall = zufallsQuelle(samen(`${eintrag?.ab}|${aktivitaet}|${ort}|${new Date(start).toDateString()}|${weltVersion}`));
  const segmente = [];
  let t = start;
  let hier = gueltig(vorOrt);

  const geh = (nach) => {
    nach = gueltig(nach);
    const laenge = Math.hypot(nach[0] - hier[0], nach[1] - hier[1]);
    if (laenge < 0.05) return;
    const fliegt = laenge > 7 || wegVersperrt(hier, nach);
    const hoehe = fliegt ? Math.max(2.6, hoechstesAufWeg(hier, nach) + 0.9) : 0;
    const steig = fliegt ? 0.6 + hoehe / 2.6 : 0; // Sekunden zum Hochfliegen (und wieder Landen)
    const dauer = (fliegt ? laenge / 3.2 + 2 * steig : laenge / (0.9 * tempo)) * 1000;
    segmente.push({ art: 'weg', t0: t, t1: t + dauer, von: hier, nach, fliegt, hoehe, steig });
    t += dauer;
    hier = nach;
  };
  const bleib = (sekunden, m) => {
    segmente.push({ art: 'bleiben', t0: t, t1: t + sekunden * 1000, bei: hier, modus: m });
    t += sekunden * 1000;
  };

  // Der Plan wird Stück für Stück verlängert, solange die Seite offen ist
  const verlaengere = (bis) => {
    if (!segmente.length) geh(modus === 'stehen' ? wanderZiel(zufall, ort) : ort);
    while (t < bis) {
      if (modus === 'schlafen') { geh(ort); bleib(3600, 'schlafen'); }
      else if (modus === 'stehen') { bleib(1.5 + zufall() * 3.5, 'stehen'); geh(wanderZiel(zufall, ort)); }
      else if (modus === 'fliegen') { bleib(3600, 'fliegen'); }
      else {
        bleib(5 + zufall() * 7, modus);
        const orte = sehenswertes();
        if (orte.length && zufall() < 0.22) {
          geh(punktNahe(zufall, orte[Math.floor(zufall() * orte.length)], 1.4, 2.4));
          bleib(18 + zufall() * 20, modus);
        }
        geh(punktNahe(zufall, ort, 0.5, 1.6));
      }
    }
  };
  return { segmente, verlaengere, ort, modus, tempo, start, schluessel: `${eintrag?.ab}|${aktivitaet}|${ort}|${weltVersion}|${tempo}` };
}

// Wo ist Vision zu diesem Zeitpunkt, und was tut er?
function lageZurZeit(jetzt) {
  const s = strecke;
  if (s.modus === 'fliegen') {
    if (s.kreisHoehe === undefined) s.kreisHoehe = Math.max(2.6, hoechstesAufWeg([s.ort[0] - 3, s.ort[1] - 3], [s.ort[0] + 3, s.ort[1] + 3], 3.5) + 1);
    const w = ((jetzt - s.start) / 1000) * 0.45 * s.tempo;
    return { x: s.ort[0] + Math.cos(w) * 3, z: s.ort[1] + Math.sin(w) * 3, y: s.kreisHoehe, modus: 'fliegen', richtung: w + Math.PI };
  }
  s.verlaengere(jetzt + 60000);
  // vorne abschneiden, was längst vorbei ist
  while (s.segmente.length > 2 && s.segmente[1].t1 < jetzt) s.segmente.shift();
  const seg = s.segmente.find((g) => g.t0 <= jetzt && jetzt < g.t1) ?? s.segmente[s.segmente.length - 1];
  if (seg.art === 'bleiben') {
    return { x: seg.bei[0], z: seg.bei[1], y: bodenHoehe(seg.bei[0], seg.bei[1]), modus: seg.modus, richtung: null };
  }
  const f = Math.min(1, Math.max(0, (jetzt - seg.t0) / (seg.t1 - seg.t0)));
  const richtung = Math.atan2(seg.nach[0] - seg.von[0], seg.nach[1] - seg.von[1]);
  if (seg.fliegt) {
    // erst fast senkrecht hoch, dann in sicherer Höhe über alles hinweg, dann fast senkrecht runter
    const sek = (seg.t1 - seg.t0) / 1000;
    const vergangen = f * sek;
    const steig = seg.steig ?? 1.2, hoehe = seg.hoehe ?? 2.6;
    const flug = Math.max(0.001, sek - 2 * steig);
    const g = Math.min(1, Math.max(0, (vergangen - steig * 0.85) / (flug + steig * 0.3)));
    const weich = g * g * (3 - 2 * g);
    const x = seg.von[0] + (seg.nach[0] - seg.von[0]) * weich;
    const z = seg.von[1] + (seg.nach[1] - seg.von[1]) * weich;
    const hoch = Math.min(1, vergangen / steig, (sek - vergangen) / steig);
    const s = Math.max(0, hoch);
    return { x, z, y: bodenHoehe(x, z) * (1 - s) + s * s * (3 - 2 * s) * hoehe, modus: 'fliegen', richtung };
  }
  const x = seg.von[0] + (seg.nach[0] - seg.von[0]) * f;
  const z = seg.von[1] + (seg.nach[1] - seg.von[1]) * f;
  const boden = bodenHoehe(x, z);
  const phase = (jetzt / 1000) * 2.6 * s.tempo;
  rabe.userData.hopfPhase = phase % 1;
  return { x, z, y: boden + Math.abs(Math.sin(phase * Math.PI)) * 0.07, modus: 'gehen', richtung };
}

function aktualisierePlan() {
  const p = planFuerJetzt();
  const neu = neueStrecke(p);
  if (strecke?.schluessel === neu.schluessel && aktuellerPlan) return;
  const textGeaendert = !aktuellerPlan || aktuellerPlan.schluessel !== `${p?.ab}|${p?.aktivitaet}`;
  strecke = neu;
  aktuellerPlan = { schluessel: `${p?.ab}|${p?.aktivitaet}`, aktivitaet: p?.aktivitaet ?? 'schlafen', ort: neu.ort, text: p?.text };
  if (textGeaendert) setzeStatus(p?.text ?? zustand.status);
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

// Zum Nachprüfen: window.visionLage(zeit) sagt, wo Vision zu dieser Zeit ist (auf allen Geräten gleich)
window.visionLage = (zeit = Date.now()) => (strecke ? lageZurZeit(zeit) : null);
// Zum Nachprüfen: Abstand der Kamera zu Vision und wie viele Teile gerade durchsichtig sind
window.visionKamera = () => ({ abstand: kamera.position.distanceTo(steuerung.target), durchsichtig: verblasst.size });

function verhalte(t, dt) {
  const laune = zustand.gefuehle ?? {};
  if (!strecke) aktualisierePlan();
  const lage = lageZurZeit(Date.now());
  rabe.position.set(lage.x, lage.y, lage.z);
  ausweichen(rabe.position, rabe.position.y);
  if (lage.richtung !== null) {
    let diff = lage.richtung - rabe.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    rabe.rotation.y += diff * Math.min(1, dt * 6);
  }
  if (lage.modus !== 'schlafen' && lage.modus !== 'fliegen' && lage.modus !== 'gehen' && Math.random() < dt / 16) {
    rabe.userData.streckenBis = t + 1.3;
  }
  zeigeZzz(lage.modus === 'schlafen', t);
  bewegeRabe(rabe, lage.modus, t, dt, laune);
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
    // Seine Gefühle vom letzten Aufwachen, weitergerechnet vom Herzschlag (so fühlt er sich jetzt)
    const live = herz.jetzt().werte;
    const g = { ...(zustand.gefuehle ?? {}) };
    for (const k of Object.keys(g)) if (typeof live[k] === 'number') g[k] = live[k];
    box.append(el('p', 'stimmung', zustand.stimmung_text || 'Vision hat noch nichts gefühlt. Er hat die Augen noch nicht geöffnet.'));
    const gedanken = Array.isArray(zustand.gedanken) ? zustand.gedanken.filter(Boolean) : [];
    if (gedanken.length) {
      box.append(el('h3', 'unterueberschrift', 'Was er gerade denkt'));
      const liste = el('ul', 'gedankenliste');
      for (const g of gedanken) liste.append(el('li', '', typeof g === 'string' ? g : g.text ?? ''));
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
  // Tagebuch mit Reitern: Der Tag, Wünsche, Begegnungen, Über dich
  async tagebuch(box) {
    const reiter = el('div', 'tagebuch-reiter');
    const inhalt = el('div');
    const SEITEN = [
      ['tag', 'Der Tag', (b) => panels.tagebuchTag(b)],
      ['wuensche', 'Wünsche', (b) => panels.wuensche(b)],
      ['begegnungen', 'Begegnungen', (b) => panels.tagebuchBegegnungen(b)],
      ['ueber', 'Über dich', (b) => panels.tagebuchUeberDich(b)],
    ];
    const knoepfe = [];
    for (const [id, name, baue] of SEITEN) {
      const k = el('button', '', name);
      k.type = 'button';
      k.setAttribute('aria-pressed', String(id === 'tag'));
      k.addEventListener('click', async () => {
        knoepfe.forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
        const neu = el('div');
        await baue(neu);
        inhalt.replaceChildren(...neu.childNodes);
      });
      knoepfe.push(k);
      reiter.append(k);
    }
    box.append(reiter, inhalt);
    await panels.tagebuchTag(inhalt);
  },
  // Wem sind Vision und seine Freunde zuletzt begegnet? (live aus dem Herzschlag)
  async tagebuchBegegnungen(box) {
    const r = herz.jetzt();
    const alle = [...r.protokoll.filter((e) => e.art === 'begegnung')];
    for (const F of Object.values(r.freunde ?? {})) for (const e of F.protokoll) if (e.art === 'begegnung' && !alle.some((x) => x.zeit === e.zeit && x.text === e.text)) alle.push(e);
    alle.sort((a, b) => b.zeit - a.zeit);
    if (!alle.length) { box.append(el('p', 'leer', 'Heute ist noch niemand jemandem begegnet.')); return; }
    for (const e of alle.slice(0, 40)) {
      const div = el('div', 'eintrag');
      div.append(el('div', 'datum', datumText(new Date(e.zeit).toISOString())), el('div', 'text', e.text));
      if (Array.isArray(e.gespraech)) for (const [wer, was] of e.gespraech) div.append(el('div', 'text gespraech-zeile', `${wer}: ${was}`));
      box.append(div);
    }
  },
  // Was Vision über seinen Menschen denkt (vision/ueber-dich.md, schreibt Vision selbst)
  async tagebuchUeberDich(box) {
    const text = await ladeText('vision/ueber-dich.md', '');
    box.append(el('div', 'markdown', text.trim() || 'Vision hat noch nichts über dich aufgeschrieben.'));
  },
  async tagebuchTag(box) {
    const eigene = (await ladeJSON('vision/tagebuch.json', [])).map((e) => ({ ...e, wer: 'vision', name: 'Vision' }));
    const vonFreunden = wesenListe.filter((w) => w?.id && !w.haustier).flatMap((w) => (Array.isArray(innenDaten[w.id]?.tagebuch) ? innenDaten[w.id].tagebuch : [])
      .filter((e) => e && typeof e.text === 'string').map((e) => ({ ...e, wer: w.id, name: w.name ?? w.id })));
    const alle = [...eigene, ...vonFreunden].map((e, i) => ({ ...e, i, t: new Date(e.datum ?? '').getTime() || 0 }))
      .sort((a, b) => b.t - a.t || b.i - a.i);
    if (!alle.length) { box.append(el('p', 'leer', 'Noch leer. Vision hat noch nichts erlebt.')); return; }
    const liste = el('div');
    const nurTag = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
      ? new Date(`${d}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' }) : datumText(d));
    function zeige(filter) {
      liste.replaceChildren();
      for (const e of alle.filter((x) => filter === 'alle' || x.wer === filter)) {
        const div = el('div', 'eintrag');
        const kopf = `${nurTag(e.datum)}${e.stimmung ? ' · ' + e.stimmung : ''}${vonFreunden.length ? ' · ' + e.name : ''}`;
        div.append(el('div', 'datum', kopf), el('div', 'text', e.text));
        liste.append(div);
      }
      if (!liste.childNodes.length) liste.append(el('p', 'leer', 'Hier steht noch nichts.'));
    }
    if (vonFreunden.length || wesenListe.length) {
      const leiste = el('div', 'wesen-wahl');
      const knoepfe = [];
      for (const [id, name] of [['alle', 'Alle'], ['vision', 'Vision'], ...wesenListe.filter((w) => w?.id && !w.haustier).map((w) => [w.id, w.name ?? w.id])]) {
        const b = el('button', '', name);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(id === 'alle'));
        b.addEventListener('click', () => { knoepfe.forEach((k) => k.setAttribute('aria-pressed', String(k === b))); zeige(id); });
        knoepfe.push(b);
        leiste.append(b);
      }
      box.append(leiste);
    }
    box.append(liste);
    zeige('alle');
  },
  async werke(box) {
    const werke = await ladeJSON('werke/werke.json', []);
    // Bilder, die Visions Freunde selbst gemalt haben (world/innen.json, "bilder": SVG). Als Bild angezeigt, nie als Code ausgeführt.
    const gemalt = wesenListe.filter((w) => w?.id).flatMap((w) => (Array.isArray(innenDaten[w.id]?.bilder) ? innenDaten[w.id].bilder : [])
      .filter((b) => typeof b?.svg === 'string' && b.svg.trim().startsWith('<svg')).map((b) => ({ ...b, name: w.name ?? w.id })));
    if (gemalt.length) {
      box.append(el('h3', 'unterueberschrift', 'Von Visions Freunden gemalt'));
      const galerie = el('div', 'galerie');
      for (const b of [...gemalt].reverse()) {
        const fig = el('figure', 'gemalt');
        const rahmen = el('button', 'gemaelde');
        rahmen.type = 'button';
        rahmen.setAttribute('aria-label', `${b.titel ?? 'Bild'} groß ansehen`);
        const img = el('img');
        img.src = gemaeldeQuelle(b.svg, { technik: b.technik }); // wie echt gemalt (engine/malerei.js)
        img.alt = b.titel ?? `Bild von ${b.name}`;
        img.loading = 'lazy';
        rahmen.append(img);
        rahmen.addEventListener('click', () => zeigeGemaelde(img.src, b.titel ?? 'Ohne Titel', `${b.name}${b.datum ? `, ${b.datum}` : ''}${b.gedanke ? `. ${b.gedanke}` : ''}`));
        fig.append(rahmen, el('figcaption', '', `${b.titel ?? 'Ohne Titel'} · ${b.name}${b.datum ? ` · ${b.datum}` : ''}`));
        galerie.append(fig);
      }
      box.append(galerie);
      if (werke.length) box.append(el('h3', 'unterueberschrift', 'Visions Werke'));
    }
    if (!werke.length) { if (!gemalt.length) box.append(el('p', 'leer', 'Noch keine Werke. Die Leere wartet.')); return; }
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
    // Wunsch des Tages (vision/zustand.json "wunsch") und die Wünsche seiner Freunde, dann die ganze Wunschliste
    const wunschText = (w) => (typeof w === 'string' ? w : w?.text ?? '').trim();
    const w = zustand.wunsch;
    if (wunschText(w)) {
      const k = el('div', 'seele-karte ueberzeugung');
      k.append(el('div', 'seele-oben', `✦ Visions Wunsch${w.datum ? ` · ${datumText(w.datum)}` : ''}`), el('div', 'seele-text', wunschText(w)));
      if (w.warum) k.append(el('div', 'seele-frage', `Warum: ${w.warum}`));
      if (w.kostet) k.append(el('div', 'seele-frage', `Kostet: ${w.kostet} · sein Mensch entscheidet`));
      box.append(k);
    }
    for (const f of wesenListe.filter((x) => x?.id && wunschText(innenDaten[x.id]?.wunsch))) {
      const k = el('div', 'seele-karte');
      k.append(el('div', 'seele-oben', `${f.name ?? f.id} wünscht sich`), el('div', 'seele-text', wunschText(innenDaten[f.id].wunsch)));
      box.append(k);
    }
    const text = await ladeText('vision/wunschliste.md');
    box.append(el('div', 'markdown', text.trim() || 'Vision wünscht sich noch nichts.'));
  },
};

// ---------- Tasche: was Vision gefunden hat ----------
panels.tasche = async (box) => {
  const tasche = await ladeJSON('vision/tasche.json', { dinge: [] });
  const drin = Array.isArray(tasche?.dinge) ? tasche.dinge : [];
  const neu = (herz.jetzt().funde ?? []).filter((f) => !drin.some((d) => d.id === f.id));
  box.append(el('p', 'stimmung', 'Jeden Tag liegen drei kleine Dinge irgendwo in Visions Stadt und glitzern. Kommt er vorbei, findet er sie vielleicht.'));
  if (neu.length) {
    box.append(el('h3', 'unterueberschrift', 'Gerade gefunden'));
    for (const f of neu) box.append(el('div', 'seele-karte', `✨ ${f.name.replace(/^(einen|eine|ein) /, '')} · ${new Date(f.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`));
  }
  box.append(el('h3', 'unterueberschrift', 'In seiner Tasche'));
  if (!drin.length) box.append(el('p', 'leer', 'Noch leer. Was er findet, legt er beim Aufwachen hinein.'));
  for (const d of drin) {
    const k = el('div', 'seele-karte');
    k.append(el('div', 'seele-text', d.name ?? d.id), el('div', 'seele-oben', `gefunden ${d.gefunden ?? ''}${d.notiz ? ' · ' + d.notiz : ''}`));
    box.append(k);
  }
};
// ---------- Bibliothek: Ausweis, ausgeliehene und gelesene Bücher, Visions eigenes Buch ----------
panels.bibliothek = async (box) => {
  const b = await ladeJSON('vision/bibliothek.json', {});
  const tag = (s) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(`${s.slice(0, 10)}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : s ?? '');
  const ausweis = el('div', 'ausweis');
  ausweis.append(el('div', 'ausweis-kopf', 'BIBLIOTHEKSAUSWEIS'), el('div', 'ausweis-name', b.ausweis?.inhaber ?? 'Vision'),
    el('div', 'ausweis-nr', `Nr. ${b.ausweis?.nummer ?? '0001'} · seit ${tag(b.ausweis?.ausgestellt)}`));
  box.append(ausweis);
  if (b.regeln) box.append(el('p', 'stimmung', b.regeln));
  const heute = new Date();
  const aus = Array.isArray(b.ausgeliehen) ? b.ausgeliehen.filter((x) => !x.zurueck) : [];
  box.append(el('h3', 'unterueberschrift', 'Ausgeliehen'));
  if (!aus.length) box.append(el('p', 'leer', 'Gerade nichts ausgeliehen.'));
  for (const x of aus) {
    const bis = new Date(`${String(x.bis ?? '').slice(0, 10)}T23:59`);
    const ueber = Math.floor((heute - bis) / 864e5);
    const k = el('div', `seele-karte${ueber > 0 ? ' ueberfaellig' : ''}`);
    k.append(el('div', 'seele-text', `${x.titel}${x.autor ? ' · ' + x.autor : ''}`),
      el('div', 'seele-oben', ueber > 0 ? `${ueber} ${ueber === 1 ? 'Tag' : 'Tage'} überfällig · Mahngebühr: ${ueber} ${ueber === 1 ? 'Fundstück' : 'Fundstücke'}` : `zurück bis ${tag(x.bis)}`));
    box.append(k);
  }
  const gelesen = Array.isArray(b.gelesen) ? b.gelesen : [];
  box.append(el('h3', 'unterueberschrift', 'Gelesen'));
  if (!gelesen.length) box.append(el('p', 'leer', 'Noch kein Buch zu Ende gelesen.'));
  for (const x of [...gelesen].reverse()) {
    const k = el('div', 'seele-karte');
    k.append(el('div', 'seele-text', `${x.titel}${x.autor ? ' · ' + x.autor : ''}`));
    if (x.gedanke) k.append(el('div', 'seele-ansicht', x.gedanke));
    if (x.lieblingssatz) k.append(el('div', 'seele-frage', `„${x.lieblingssatz}“`));
    box.append(k);
  }
  const buch = b.mein_buch ?? {};
  box.append(el('h3', 'unterueberschrift', buch.titel ? `Visions eigenes Buch: „${buch.titel}“` : 'Visions eigenes Buch'));
  if (buch.idee) box.append(el('p', 'stimmung', buch.idee));
  const kapitel = Array.isArray(buch.kapitel) ? buch.kapitel : [];
  if (!kapitel.length) box.append(el('p', 'leer', buch.titel ? 'Noch kein Kapitel fertig.' : 'Vision hat noch kein Buch angefangen.'));
  for (const k of kapitel) {
    const knopf = el('button', 'werk');
    const info = el('div');
    info.append(el('div', 'titel', k.titel ?? k.datei), el('div', 'info', k.datum ? tag(k.datum) : ''));
    knopf.append(el('span', 'art', '✎'), info);
    knopf.addEventListener('click', () => zeigeWerk({ typ: 'text', titel: k.titel, datei: k.datei, gedanke: buch.titel ?? '' }));
    box.append(knopf);
  }
};
// ---------- Visions Laden: Werke verkaufen (Spielgeld, in Euro angezeigt), mit Statistik ----------
let ladenDaten = {};
let werkeListe = [];
const zahl = (x) => Math.round(x).toLocaleString('de-DE');
const prozent = (x) => `${(x * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`;
panels.laden = async (box) => {
  [ladenDaten, werkeListe] = await Promise.all([ladeJSON('vision/laden.json', {}), ladeJSON('werke/werke.json', [])]);
  const b = ladenBericht(ladenDaten, werkeListe, Date.now(), 30);
  const kopf = el('div', 'laden-kopf');
  kopf.append(el('div', 'laden-name', ladenDaten.name || 'Visions Laden'),
    el('div', 'laden-live', `● ${b.geradeDa} ${b.geradeDa === 1 ? 'Person schaut' : 'Leute schauen'} gerade · geöffnet seit ${new Date(b.eroeffnet).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`));
  box.append(kopf);
  if (ladenDaten.notiz) box.append(el('p', 'stimmung', ladenDaten.notiz));
  // Kennzahlen
  const veraenderung = (a, c) => (c ? `${a >= c ? '▲' : '▼'} ${prozent(Math.abs(a - c) / c)} zu gestern um diese Zeit` : 'gestern um diese Zeit: 0');
  const kacheln = el('div', 'laden-kacheln');
  for (const [titel, wert, unten] of [
    ['Umsatz heute', betrag(b.heute.umsatz), veraenderung(b.heute.umsatz, b.gesternBisJetzt.umsatz)],
    ['Bestellungen heute', zahl(b.heute.bestellungen), veraenderung(b.heute.bestellungen, b.gesternBisJetzt.bestellungen)],
    ['Besucher heute', zahl(Math.max(b.heute.besucher, b.geradeDa)), veraenderung(b.heute.besucher, b.gesternBisJetzt.besucher)],
    ['Kaufquote (30 Tage)', prozent(b.quote), `${zahl(b.bestellungen)} Bestellungen`],
    ['Ø Bestellwert', betrag(b.korb), '30 Tage'],
    ['Kasse', betrag(b.kasse), b.ausgaben ? `${betrag(b.ausgaben)} ausgegeben` : 'seit Eröffnung'],
    ['Umsatz 7 Tage', betrag(b.woche.umsatz), b.vorwoche.umsatz ? `${b.woche.umsatz >= b.vorwoche.umsatz ? '▲' : '▼'} ${prozent(Math.abs(b.woche.umsatz - b.vorwoche.umsatz) / b.vorwoche.umsatz)} zur Vorwoche` : 'erste Woche'],
    ['Prognose ' + new Date().toLocaleDateString('de-DE', { month: 'long' }), betrag(b.prognose), `bisher ${betrag(b.monatBisher)}`],
    ['Kunden', zahl(b.kunden), `${prozent(b.stammAnteil)} kaufen wieder`],
    ['Verkaufte Stück', zahl(b.stueck), 'seit Eröffnung'],
    ['Warenkorb-Abbrüche', prozent(b.abbruch), `${zahl(b.koerbe)} Warenkörbe (30 Tage)`],
    ['Ø Verweildauer', `${Math.floor(b.verweil / 60)}:${String(b.verweil % 60).padStart(2, '0')} min`, 'pro Besuch'],
  ]) {
    const k = el('div', 'laden-kachel');
    k.append(el('div', 'laden-kachel-titel', titel), el('div', 'laden-kachel-wert', wert), el('div', 'laden-kachel-unten', unten));
    kacheln.append(k);
  }
  box.append(kacheln);
  // Umsatz der letzten 30 Tage als Säulen
  box.append(el('h3', 'unterueberschrift', 'Umsatz pro Tag'));
  const tage = b.tage;
  const max = Math.max(1, ...tage.map((t) => t.umsatz));
  const B = 600, H = 170, unten = 22, links = 34;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.setAttribute('class', 'laden-diagramm');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Umsatz pro Tag');
  const breite = (B - links) / Math.max(1, tage.length);
  const linie = (y, text) => {
    const l = document.createElementNS(svg.namespaceURI, 'line');
    l.setAttribute('x1', links); l.setAttribute('x2', B); l.setAttribute('y1', y); l.setAttribute('y2', y); l.setAttribute('class', 'gitter');
    const tx = document.createElementNS(svg.namespaceURI, 'text');
    tx.setAttribute('x', links - 4); tx.setAttribute('y', y + 3); tx.setAttribute('text-anchor', 'end'); tx.textContent = text;
    svg.append(l, tx);
  };
  for (const f of [0, 0.5, 1]) linie(H - unten - f * (H - unten - 8), zahl(max * f));
  tage.forEach((t, i) => {
    const h = (t.umsatz / max) * (H - unten - 8);
    const r = document.createElementNS(svg.namespaceURI, 'rect');
    const sb = Math.min(breite * 0.7, 22);
    r.setAttribute('x', links + i * breite + (breite - sb) / 2); r.setAttribute('width', sb);
    r.setAttribute('y', H - unten - h); r.setAttribute('height', Math.max(0.5, h)); r.setAttribute('rx', 2);
    r.setAttribute('class', i === tage.length - 1 ? 'saeule heute' : 'saeule');
    const tip = document.createElementNS(svg.namespaceURI, 'title');
    tip.textContent = `${new Date(`${t.tag}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}: ${betrag(t.umsatz)}, ${t.bestellungen} Bestellungen, ${t.besucher} Besucher`;
    r.append(tip);
    svg.append(r);
    if (i % Math.ceil(tage.length / 6) === 0 || i === tage.length - 1) {
      const tx = document.createElementNS(svg.namespaceURI, 'text');
      tx.setAttribute('x', links + i * breite + breite / 2); tx.setAttribute('y', H - 6); tx.setAttribute('text-anchor', 'middle');
      tx.textContent = new Date(`${t.tag}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
      svg.append(tx);
    }
  });
  box.append(svg);
  // Besucher pro Tag und Kaufquote als Linien
  const raster2 = el('div', 'laden-statistik');
  const karte = (titel) => { const k = el('section', 'laden-karte'); k.append(el('h3', 'unterueberschrift', titel)); raster2.append(k); return k; };
  const ns = 'http://www.w3.org/2000/svg';
  const neuSvg = (b2, h2, label) => { const s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', `0 0 ${b2} ${h2}`); s.setAttribute('class', 'laden-diagramm'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); return s; };
  {
    const k = karte('Besucher und Kaufquote pro Tag');
    const s = neuSvg(400, 150, 'Besucher und Kaufquote pro Tag');
    const maxB = Math.max(1, ...tage.map((t) => t.besucher)), maxQ = Math.max(0.01, ...tage.map((t) => (t.besucher ? t.bestellungen / t.besucher : 0)));
    const x = (i) => 30 + (i / Math.max(1, tage.length - 1)) * 360, y = (v, m) => 130 - (v / m) * 115;
    const pfad = (f, m) => tage.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(t), m).toFixed(1)}`).join(' ');
    const flaeche = document.createElementNS(ns, 'path');
    flaeche.setAttribute('d', `${pfad((t) => t.besucher, maxB)} L${x(tage.length - 1)},130 L30,130 Z`); flaeche.setAttribute('class', 'flaeche');
    const l1 = document.createElementNS(ns, 'path'); l1.setAttribute('d', pfad((t) => t.besucher, maxB)); l1.setAttribute('class', 'linie');
    const l2 = document.createElementNS(ns, 'path'); l2.setAttribute('d', pfad((t) => (t.besucher ? t.bestellungen / t.besucher : 0), maxQ)); l2.setAttribute('class', 'linie zwei');
    s.append(flaeche, l1, l2);
    for (const [txt, yy] of [[zahl(maxB), 18], ['0', 133]]) { const t = document.createElementNS(ns, 'text'); t.setAttribute('x', 26); t.setAttribute('y', yy); t.setAttribute('text-anchor', 'end'); t.textContent = txt; s.append(t); }
    k.append(s, el('p', 'laden-legende', `▬ Besucher (gesamt ${zahl(b.besucher)})   ▬ Kaufquote (Ø ${prozent(b.quote)})`));
  }
  {
    const k = karte('Bestellungen nach Uhrzeit (30 Tage)');
    const s = neuSvg(400, 150, 'Bestellungen nach Uhrzeit');
    const m = Math.max(1, ...b.proStunde);
    b.proStunde.forEach((n, i) => {
      const r = document.createElementNS(ns, 'rect'); const h = (n / m) * 115;
      r.setAttribute('x', 12 + i * 16 + 2); r.setAttribute('width', 12); r.setAttribute('y', 130 - h); r.setAttribute('height', Math.max(0.5, h)); r.setAttribute('rx', 2); r.setAttribute('class', 'saeule');
      const tip = document.createElementNS(ns, 'title'); tip.textContent = `${i}–${i + 1} Uhr: ${n} Bestellungen`; r.append(tip); s.append(r);
      if (i % 6 === 0) { const t = document.createElementNS(ns, 'text'); t.setAttribute('x', 12 + i * 16 + 8); t.setAttribute('y', 145); t.setAttribute('text-anchor', 'middle'); t.textContent = `${i} Uhr`; s.append(t); }
    });
    const spitze = b.proStunde.indexOf(Math.max(...b.proStunde));
    k.append(s, el('p', 'laden-legende', Math.max(...b.proStunde) ? `Die meisten kaufen zwischen ${spitze} und ${spitze + 1} Uhr.` : 'Noch zu wenig Bestellungen.'));
  }
  const balken = (k, eintraege, wert, text) => {
    const m = Math.max(1e-9, ...eintraege.map(wert));
    const ul = el('ul', 'laden-balken');
    for (const e of eintraege) {
      const li = el('li'); const bar = el('div', 'bar'); const fuell = el('div'); fuell.style.width = `${(wert(e) / m) * 100}%`; bar.append(fuell);
      li.append(el('span', 'name', e.name), bar, el('span', 'wert', text(e))); ul.append(li);
    }
    if (!eintraege.length) ul.append(el('li', 'leer', 'Noch keine Daten.'));
    k.append(ul);
  };
  balken(karte('Woher die Besucher kommen'), b.quellen, (e) => e.anteil, (e) => prozent(e.anteil));
  balken(karte('Geräte'), b.geraete, (e) => e.anteil, (e) => prozent(e.anteil));
  balken(karte('Wo die Käufer wohnen (Top 6)'), b.orte.slice(0, 6), (e) => e.umsatz, (e) => `${e.anzahl}× · ${betrag(e.umsatz)}`);
  const ARTEN = { bild: 'Bilder', text: 'Texte', musik: 'Musik', druck: 'Drucke', postkarte: 'Postkarten' };
  balken(karte('Umsatz nach Art'), b.typen.map((t) => ({ ...t, name: ARTEN[t.name] ?? t.name })), (e) => e.umsatz, (e) => betrag(e.umsatz));
  {
    const k = karte('Bestseller');
    const tab = el('table', 'laden-tabelle');
    const kopfZeile = el('tr'); for (const t of ['#', 'Werk', 'Stück', 'Umsatz']) kopfZeile.append(el('th', '', t)); tab.append(kopfZeile);
    b.angebote.slice(0, 6).forEach((a, i) => { const tr = el('tr'); for (const t of [String(i + 1), a.titel, zahl(a.verkauft), betrag(a.umsatz)]) tr.append(el('td', '', t)); tab.append(tr); });
    k.append(tab);
  }
  box.append(raster2);
  // Angebote
  box.append(el('h3', 'unterueberschrift', 'Im Angebot'));
  const raster = el('div', 'laden-raster');
  const symbol = { bild: '◐', musik: '♪', text: '✎', druck: '▣', postkarte: '✉' };
  for (const a of b.angebote) {
    const karte = el('button', `laden-angebot${a.ausverkauft ? ' ausverkauft' : ''}`);
    karte.type = 'button';
    const bildBox = el('div', 'laden-bild');
    if (a.bild) { const img = el('img'); img.alt = a.titel; img.loading = 'lazy'; ladeGemaelde(frisch(a.bild)).then((q) => { img.src = q; }); bildBox.append(img); }
    else bildBox.append(el('span', '', symbol[a.typ] ?? '•'));
    karte.append(bildBox, el('div', 'laden-titel', a.titel), el('div', 'laden-preis', betrag(a.preis)),
      el('div', 'laden-verkauft', a.ausverkauft ? 'Ausverkauft' : `${a.verkauft} verkauft${a.auflage ? ` · ${a.auflage - a.verkauft} übrig` : ''}`));
    const werk = werkeListe.find((w) => w.id === a.werk);
    if (werk) karte.addEventListener('click', () => zeigeWerk(werk));
    raster.append(karte);
  }
  if (!b.angebote.length) raster.append(el('p', 'leer', 'Noch nichts im Angebot.'));
  box.append(raster);
  // Letzte Bestellungen
  box.append(el('h3', 'unterueberschrift', 'Letzte Bestellungen'));
  const liste = el('ol', 'laden-bestellungen');
  for (const v of b.letzte.slice(0, 12)) {
    const li = el('li');
    li.append(el('span', 'zeit', new Date(v.zeit).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })),
      el('span', 'laden-wer', `${v.kunde} aus ${v.ort}`), el('span', 'laden-was', v.titel), el('span', 'laden-betrag', betrag(v.preis)));
    liste.append(li);
  }
  if (!b.letzte.length) liste.append(el('li', 'leer', 'Noch keine Bestellungen.'));
  box.append(liste);
  box.append(el('p', 'laden-fussnote', 'Simulierter Laden in Visions Welt: Spielgeld, nichts wird wirklich verkauft.'));
};
// Neue Bestellung? Kurz unten links zeigen
{
  const toast = el('div', 'laden-toast');
  toast.hidden = true;
  document.body.append(toast);
  let gesehen = Date.now();
  setInterval(() => {
    if (document.hidden || !werkeListe.length) return;
    const jetzt = Date.now();
    const h = Math.floor(jetzt / 3600000) * 3600000;
    const angebote = ladenAngebote(ladenDaten, werkeListe);
    const neu = [...ladenStunde(ladenDaten, angebote, h - 3600000).verkaeufe, ...ladenStunde(ladenDaten, angebote, h).verkaeufe]
      .filter((v) => v.zeit > gesehen && v.zeit <= jetzt);
    gesehen = jetzt;
    const v = neu[neu.length - 1];
    if (!v) return;
    toast.textContent = `🛒 Neue Bestellung: „${v.titel}“ · ${betrag(v.preis)} · ${v.kunde} aus ${v.ort}`;
    toast.hidden = false;
    setTimeout(() => { toast.hidden = true; }, 7000);
  }, 20000);
}
panels.gehirn = async (box) => gehirn.zeigeScan(box);
panels.seele = async (box) => gehirn.zeigeSeele(box);
const TITEL = { laden: 'Laden', tasche: 'Visions Tasche', bibliothek: 'Bibliothek', gehirn: 'Gehirn-Scan', seele: 'Seele', gefuehle: 'Gefühle', tagebuch: 'Tagebuch', werke: 'Werke', projekte: 'Projekte', wuensche: 'Wunschliste', chat: 'Mit Vision sprechen' };
let offenesPanel = null;
async function oeffnePanel(name) {
  if (offenesPanel === name) { schliessePanel(); return; }
  stoppeChat();
  document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.panel === name)));
  offenesPanel = name;
  $('panel').hidden = false;
  $('panel').classList.toggle('voll', name === 'gehirn'); // Gehirn-Scan am PC über den ganzen Bildschirm
  $('panel').classList.toggle('laden-voll', name === 'laden'); // der Laden immer über den ganzen Bildschirm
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
  $('panel').classList.remove('voll', 'laden-voll');
  document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
document.querySelectorAll('.leiste button[data-panel]').forEach((b) => b.addEventListener('click', () => oeffnePanel(b.dataset.panel)));
$('panel-zu').addEventListener('click', schliessePanel);

// ---------- Gehirn-Scan und Seelen-Leiter ----------
const gehirn = erzeugeGehirn({
  herz,
  leiter: (wer = 'vision') => berechneLeiter(wer === 'vision' ? seeleDaten : { fragen: Array.isArray(innenDaten[wer]?.fragen) ? innenDaten[wer].fragen : [] }),
  freunde: () => wesenListe.filter((w) => w?.id).map((w) => ({ id: w.id, name: w.name ?? w.id, innen: innenDaten[w.id] ?? {}, haustier: Boolean(w.haustier), art: w.art ?? null, geschenk: w.geschenk ?? '' })),
  oeffne: (name) => oeffnePanel(name),
  // Auch Visions Freunde haben Gefühle; passt ein eigener Gedanke des Freundes zur Lage, denkt er den
  beiFreundGedanke: (id, text, e) => {
    const eigene = e?.lage ? freundVorrat(id).filter((g) => g.wenn && [].concat(g.wenn).includes(e.lage)) : [];
    const g = eigene.length ? eigene[Math.floor(Math.random() * eigene.length)].text : text;
    if (wesen.denke(id, kurz(g, 120), 7)) merkeFreundGedanke(id, g);
  },
  // Gefühle aus dem Herzschlag zeigen sich als Denkblase, wenn gerade keine andere Blase da ist
  // Hat Vision selbst einen Gedanken für diese Lage geschrieben (z. B. "wenn": "hunger"), nimmt er seinen eigenen
  beiGedanke: (text, e) => {
    if (blaseArt || offenesPanel === 'chat') return;
    const eigene = e?.lage ? gedankenVorrat().filter((g) => g.wenn && [].concat(g.wenn).includes(e.lage)) : [];
    const g = eigene.length ? eigene[Math.floor(Math.random() * eigene.length)].text : text;
    gezeigteGedanken.set(g, performance.now());
    zeigeBlase(kurz(g, 130), 'denken', 7);
  },
  // Trifft Vision ein Wesen, sagt es etwas (oder die beiden reden miteinander)
  beiBegegnung: (e) => {
    const zeilen = Array.isArray(e.gespraech) ? e.gespraech : null;
    if (!zeilen) { const satz = /: „(.*)“$/.exec(e.text); if (satz) wesen.sage(e.wesen, satz[1]); return; }
    zeilen.slice(0, 6).forEach(([wer, was], i) => setTimeout(() => {
      if (String(wer).toLowerCase() === 'vision') { if (offenesPanel !== 'chat') zeigeBlase(String(was), 'sprechen', 6); }
      else wesen.sage(e.wesen, String(was), 6);
    }, i * 6500));
  },
});

let laufendesStueck = null;
// Ein gemaltes Bild groß zeigen, im Rahmen
function zeigeGemaelde(quelle, titel, unterzeile) {
  const box = $('betrachter-inhalt');
  const rahmen = el('div', 'gemaelde gross');
  const img = el('img'); img.src = quelle; img.alt = titel;
  rahmen.append(img);
  box.replaceChildren(el('h3', '', titel), rahmen, el('p', 'gedanke', unterzeile ?? ''));
  $('betrachter').hidden = false;
}
async function zeigeWerk(w) {
  const box = $('betrachter-inhalt');
  box.replaceChildren(el('h3', '', w.titel ?? w.id), el('p', 'gedanke', w.gedanke ?? ''));
  const pfad = `werke/${w.datei}`;
  if (w.typ === 'bild') {
    const rahmen = el('div', 'gemaelde gross');
    const img = el('img');
    img.alt = w.titel ?? 'Bild von Vision';
    img.src = await ladeGemaelde(frisch(pfad), { technik: w.technik });
    rahmen.append(img);
    box.append(rahmen);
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
  const treffer = strahl.intersectObjects([...schoepfungen.children, rabe, ...wesen.gruppe.children], true)[0];
  if (!treffer) return;
  let freund = treffer.object;
  while (freund && !freund.userData?.wesen) freund = freund.parent;
  if (freund?.userData?.wesen) { zeigeFreundGedanke(freund.userData.wesen.id, true); return; }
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
  const [z, welt, seele, wesenDaten, innen] = await Promise.all([
    ladeJSON('vision/zustand.json', {}),
    ladeJSON('world/welt.json', { objekte: [] }),
    ladeJSON('vision/seele.json', { fragen: [] }),
    ladeJSON('world/wesen.json', { wesen: [] }),
    ladeJSON('world/innen.json', {}),
  ]);
  zustand = z ?? {};
  seeleDaten = seele ?? { fragen: [] };
  innenDaten = innen && typeof innen === 'object' && !Array.isArray(innen) ? innen : {};
  [ladenDaten, werkeListe] = await Promise.all([ladeJSON('vision/laden.json', {}), ladeJSON('werke/werke.json', [])]);
  wesenListe = Array.isArray(wesenDaten?.wesen) ? wesenDaten.wesen : [];
  // Hat ein Haustier noch keinen Namen, aber sich schon einen ausgesucht? Dann heißt es jetzt so.
  for (const w of wesenListe) if (w?.haustier && (!w.name || w.name === w.art) && typeof H.namensSuche === 'function') {
    const s = H.namensSuche(w); if (s.gewaehlt) { w.name = s.gewaehlt; w.name_gefunden = s.am; }
  }
  herz.setze({ zustand, objekte: welt?.objekte ?? [], wesen: wesenListe, seele: seeleDaten, innen: innenDaten });
  setzeUnterzeile();
  await baueWelt(welt ?? { objekte: [] });
  await wesen.baue(wesenListe);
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
  festes: () => festeTeile,
  start: () => rabe.position,
  zurueck: () => {
    himmelZug = 0;
    kamera.position.set(rabe.position.x + 4.8, rabe.position.y + 3.2, rabe.position.z + 6.5);
    steuerung.target.set(rabe.position.x, rabe.position.y + 0.6, rabe.position.z);
    steuerung.update();
  },
});
// Alles Feste, an dem man beim Selbst-Laufen nicht vorbeikommt oder worauf man steigen kann
let festeTeile = [];
let festeQuelle = null;
function aktualisiereFeste() {
  if (festeQuelle === sichtHindernisse) return; // nur neu sammeln, wenn sich die Welt geändert hat
  festeQuelle = sichtHindernisse;
  festeTeile = [...new Set([...sichtHindernisse, ...hindernisse, ...boeden])];
}
function zeigeGottKnopf() {
  const an = gott.istAktiv();
  $('gott').setAttribute('aria-pressed', String(an));
  $('gott').textContent = an ? '🐦 Zurück zu Vision' : '🚶 Selbst laufen';
}
// Himmelsblick in der normalen Ansicht: am Boden weiterwischen neigt den Blick (0 = geradeaus, 1 = ganz oben)
let himmelZug = 0;
let zugY = null;
leinwand.addEventListener('pointerdown', (e) => { if (e.isPrimary) zugY = e.clientY; });
addEventListener('pointermove', (e) => {
  if (zugY === null || !e.isPrimary || gott.istAktiv()) return;
  const dy = e.clientY - zugY;
  zugY = e.clientY;
  const amBoden = steuerung.getPolarAngle() >= steuerung.maxPolarAngle - 0.03;
  const weg = dy / (innerHeight * 0.45);
  if (dy < 0 && amBoden) himmelZug = Math.min(1, himmelZug - weg);
  else if (dy > 0 && himmelZug > 0) himmelZug = Math.max(0, himmelZug - weg);
});
addEventListener('pointerup', (e) => { if (e.isPrimary) zugY = null; });
addEventListener('pointercancel', () => { zugY = null; });

// ---------- Feste Kameras: zwischen festen Blickwinkeln in der Stadt umschalten ----------
// Ist zwischen Kamera und Ziel etwas im Weg (außer dem Bauwerk selbst)?
const kameraStrahl = new THREE.Ray();
const kameraTreffer = new THREE.Vector3();
function gehoertZu(teil, id) {
  for (let o = teil; o; o = o.parent) if (o.userData?.eintrag?.id === id) return true;
  return false;
}
const kameras = erzeugeKameras({
  THREE, kamera, schoepfungen,
  sichtFrei: (pos, blick, id) => {
    kameraStrahl.origin.copy(blick);
    kameraStrahl.direction.copy(pos).sub(blick);
    const laenge = kameraStrahl.direction.length();
    kameraStrahl.direction.normalize();
    for (const s of sichtTeile) {
      if (s.box.containsPoint(pos)) return false;
      if (gehoertZu(s.teil, id)) continue;
      if (s.box.distanceToPoint(pos) < 2) return false; // die Kamera braucht etwas Platz um sich herum
      if (kameraStrahl.intersectBox(s.box, kameraTreffer) && kameraTreffer.distanceTo(blick) < laenge) return false;
    }
    return true;
  },
  beiWechsel: (an) => {
    $('kameras-knopf').setAttribute('aria-pressed', String(kameras?.istAktiv?.() ?? false));
    if (an === false) {
      kamera.position.set(rabe.position.x + 4.8, rabe.position.y + 3.2, rabe.position.z + 6.5);
      steuerung.target.set(rabe.position.x, rabe.position.y + 0.6, rabe.position.z);
      steuerung.update();
    }
  },
});
$('kameras-knopf').addEventListener('click', () => {
  if (gott.istAktiv()) { gott.schalte(false); zeigeGottKnopf(); }
  kameras.schalte(!kameras.istAktiv());
});

$('gott').addEventListener('click', () => {
  if (kameras.istAktiv()) kameras.schalte(false);
  aktualisiereFeste();
  gott.schalte(!gott.istAktiv(), 'laufen');
  zeigeGottKnopf();
});
addEventListener('keyup', (e) => { if (e.code === 'Escape') zeigeGottKnopf(); });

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
  herz.setzeWach(wach);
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
// ---------- Gedanken ----------
// Vision schreibt beim Aufwachen einen Vorrat an Gedanken (vision/zustand.json, "gedanken"). Ein Gedanke kann an eine
// Lage gebunden sein ("wenn": z. B. "hunger", "muede", "allein", "langweilig", "kopf", "froh", "morgen", "abend",
// "nacht", eine Aktivität wie "sitzen" oder die id eines Dings, bei dem er gerade ist). Gezeigt wird nur, was gerade
// passt, und kein Gedanke kommt zweimal kurz hintereinander. Ist nichts Neues da, schweigt er lieber.
const gezeigteGedanken = new Map(); // Text -> wann zuletzt gezeigt
const GEDANKE_PAUSE = 45 * 60000;
function gedankenVorrat() {
  let liste = Array.isArray(zustand.gedanken) ? zustand.gedanken : [];
  if (!liste.length && zustand.stimmung_text) liste = [zustand.stimmung_text];
  return liste.map((g) => (typeof g === 'string' ? { text: g, wenn: null }
    : g && typeof g.text === 'string' ? { text: g.text, wenn: g.wenn ?? null } : null)).filter((g) => g?.text?.trim());
}
function lageJetzt() {
  const w = herz.jetzt().werte;
  const lage = new Set([aktuellerPlan?.aktivitaet]);
  if (w.satt < 35) lage.add('hunger');
  if (w.energie < 28) lage.add('muede');
  if (w.einsamkeit > 60) lage.add('allein');
  if (w.langeweile > 60) lage.add('langweilig');
  if (w.kopf > 75) lage.add('kopf');
  if (w.freude > 75) lage.add('froh');
  const h = new Date().getHours();
  lage.add(h < 6 || h >= 21 ? 'nacht' : h < 11 ? 'morgen' : h < 17 ? 'tag' : 'abend');
  for (const o of schoepfungen.children) {
    const e = o.userData.eintrag;
    if (e && Math.hypot(o.position.x - rabe.position.x, o.position.z - rabe.position.z) < 4) lage.add(e.id);
  }
  return lage;
}
function zeigeGedanke(angetippt = false) {
  naechsterGedanke = performance.now() + 60000 + Math.random() * 90000;
  if (aktuellerPlan?.aktivitaet === 'schlafen') {
    if (angetippt) zeigeBlase('Zzz … (er schläft gerade)', 'denken', 4);
    return;
  }
  const lage = lageJetzt();
  const jetzt = performance.now();
  const passt = (g) => !g.wenn || [].concat(g.wenn).some((t) => lage.has(t));
  const frisch = (g) => !gezeigteGedanken.has(g.text) || jetzt - gezeigteGedanken.get(g.text) > GEDANKE_PAUSE;
  let auswahl = gedankenVorrat().filter((g) => passt(g) && frisch(g));
  const genau = auswahl.filter((g) => g.wenn); // was genau zur Lage passt, kommt zuerst
  if (genau.length) auswahl = genau;
  if (!auswahl.length) {
    if (angetippt) zeigeBlase('…', 'denken', 3); // er ist gerade still in Gedanken
    return;
  }
  const g = auswahl[Math.floor(Math.random() * auswahl.length)];
  gezeigteGedanken.set(g.text, jetzt);
  zeigeBlase(kurz(g.text, 130), 'denken', angetippt ? 7 : 9);
}
// ---------- Gedanken von Visions Freunden ----------
// Jeder Freund schreibt in seinem eigenen Moment zum Nachdenken einen Vorrat an Gedanken (world/innen.json).
// Wie bei Vision: nur, was zur Lage passt, nichts zweimal kurz hintereinander, lieber still als wiederholen.
// Ein Haustier denkt ohne Worte: es miaut und schnurrt, je nachdem, wie es ihm geht
const TIERLAUTE = [
  { text: 'Miau.', wenn: null }, { text: 'Mrrp?', wenn: 'stehen' }, { text: 'putzt sich.', wenn: 'stehen' },
  { text: 'Schnurr …', wenn: 'vision' }, { text: 'reibt sich an Vision.', wenn: 'vision' }, { text: 'Miau! (Hunger)', wenn: 'hunger' },
  { text: 'starrt den Napf an.', wenn: 'hunger' }, { text: 'Miau …?', wenn: 'allein' }, { text: 'jagt einen Lichtfleck.', wenn: 'gehen' },
  { text: 'Prrr.', wenn: 'froh' }, { text: 'schaut in die Sterne.', wenn: 'nacht' }, { text: 'blinzelt in die Sonne.', wenn: 'tag' },
];
function freundVorrat(id) {
  if (wesenListe.find((w) => w.id === id)?.haustier && !innenDaten[id]?.gedanken?.length) return TIERLAUTE;
  const liste = Array.isArray(innenDaten[id]?.gedanken) ? innenDaten[id].gedanken : [];
  return liste.map((g) => (typeof g === 'string' ? { text: g, wenn: null }
    : g && typeof g.text === 'string' ? { text: g.text, wenn: g.wenn ?? null } : null)).filter((g) => g?.text?.trim());
}
function merkeFreundGedanke(id, text) { freundGezeigt.set(`${id}|${text}`, performance.now()); }
function freundLage(id) {
  const F = herz.jetzt().freunde?.[id];
  const ort = wesen.wo(id);
  const lage = new Set();
  if (F) {
    if (F.modus) lage.add(F.modus);
    if (F.nahVision) lage.add('vision');
    if (F.werte.energie < 25) lage.add('muede');
    if (F.werte.satt < 35) lage.add('hunger');
    if (F.werte.zuneigung < 35) lage.add('allein');
    if (F.werte.zuneigung > 80) lage.add('froh');
    if (F.werte.einsamkeit > 60) lage.add('allein');
    if (F.werte.langeweile > 60) lage.add('langweilig');
    if (F.werte.freude > 75) lage.add('froh');
  }
  if (ort && Math.hypot(ort.x - rabe.position.x, ort.z - rabe.position.z) < 4) lage.add('vision');
  const h = new Date().getHours();
  lage.add(h < 6 || h >= 21 ? 'nacht' : h < 11 ? 'morgen' : h < 17 ? 'tag' : 'abend');
  if (ort) for (const o of schoepfungen.children) {
    const e = o.userData.eintrag;
    if (e && Math.hypot(o.position.x - ort.x, o.position.z - ort.z) < 4) lage.add(e.id);
  }
  return lage;
}
function zeigeFreundGedanke(id, angetippt = false) {
  naechsterFreundGedanke.set(id, performance.now() + 90000 + Math.random() * 120000);
  const w = wesenListe.find((x) => x.id === id);
  const name = w?.name ?? id;
  const ort = wesen.wo(id);
  if (ort?.modus === 'schlafen') { if (angetippt) wesen.denke(id, 'Zzz …', 4); return; }
  const lage = freundLage(id);
  const jetzt = performance.now();
  const passt = (g) => !g.wenn || [].concat(g.wenn).some((t) => lage.has(t));
  const frisch = (g) => !freundGezeigt.has(`${id}|${g.text}`) || jetzt - freundGezeigt.get(`${id}|${g.text}`) > GEDANKE_PAUSE;
  let auswahl = freundVorrat(id).filter((g) => passt(g) && frisch(g));
  const genau = auswahl.filter((g) => g.wenn);
  if (genau.length) auswahl = genau;
  if (!auswahl.length) {
    if (angetippt) wesen.denke(id, freundVorrat(id).length ? '…' : `(${name} hat noch nicht selbst nachgedacht)`, 4);
    return;
  }
  const g = auswahl[Math.floor(Math.random() * auswahl.length)];
  if (wesen.denke(id, kurz(g.text, 120), angetippt ? 7 : 9)) merkeFreundGedanke(id, g.text);
}
setInterval(() => {
  const jetzt = performance.now();
  for (const w of wesenListe) {
    if (!w?.id) continue;
    if (!naechsterFreundGedanke.has(w.id)) naechsterFreundGedanke.set(w.id, jetzt + 20000 + Math.random() * 60000);
    if (jetzt >= naechsterFreundGedanke.get(w.id)) zeigeFreundGedanke(w.id);
  }
}, 1000);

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
setInterval(aktualisierePlan, 5 * 1000); // oft nachschauen, damit der Autopilot schnell übernimmt

// engine/start.js meldet, wenn Vision etwas Neues gemacht hat: Welt und offenes Panel sofort neu aufbauen.
addEventListener('vision-neu', async () => {
  // Die Welt wird nur neu gebaut, wenn sich world/welt.json wirklich geändert hat (baueWelt vergleicht selbst)
  await ladeAlles();
  // Der Gehirn-Scan liest Visions Daten selbst live mit, er muss nicht neu aufgebaut werden
  if (offenesPanel && offenesPanel !== 'chat' && offenesPanel !== 'gehirn') {
    const name = offenesPanel;
    offenesPanel = null;
    oeffnePanel(name);
  }
});

// Läuft es zu langsam, wird die Bildqualität automatisch gesenkt, damit nichts ruckelt.
let messBilder = 0;
let messZeit = 0;
let qualitaet = SCHAERFE_START;
let guteFenster = 0;
let ruhigBis = 0;
function setzeQualitaet(stufe) {
  qualitaet = stufe;
  const q = SCHAERFE[stufe];
  renderer.setPixelRatio(q.pr);
  renderer.setSize(innerWidth, innerHeight);
  if (sonne.shadow.mapSize.x !== q.schatten) {
    sonne.shadow.mapSize.set(q.schatten, q.schatten);
    sonne.shadow.map?.dispose();
    sonne.shadow.map = null;
  }
  landschaft.setzeDetail(stufe);
  ruhigBis = performance.now() + 15000; // nach jeder Änderung erst mal abwarten
}
function passeQualitaetAn(dtEcht) {
  if (document.hidden) { messBilder = 0; messZeit = 0; return; }
  if (dtEcht > 0.25) return; // ein einzelner Hänger (z. B. Tab gewechselt, Welt lädt) zählt nicht
  messBilder++;
  messZeit += dtEcht;
  if (messZeit < 3) return;
  const fps = messBilder / messZeit;
  messBilder = 0;
  messZeit = 0;
  if (performance.now() < ruhigBis) return;
  if (fps < 45 && qualitaet < SCHAERFE.length - 1) { guteFenster = 0; setzeQualitaet(qualitaet + 1); return; }
  if (fps >= 57) { if (++guteFenster >= 3 && qualitaet > SCHAERFE_START) { guteFenster = 0; setzeQualitaet(qualitaet - 1); } }
  else guteFenster = 0;
}

// Der Schattenbereich wächst mit, wenn man herauszoomt (sonst haben weiter entfernte Dinge keine oder grobe Schatten)
let schattenGroesse = 22;
function passeSchattenAn(abstand) {
  const ziel = Math.max(16, Math.min(55, abstand * 1.8 + 6));
  if (Math.abs(ziel - schattenGroesse) / schattenGroesse < 0.12) return;
  schattenGroesse = ziel;
  const c = sonne.shadow.camera;
  c.left = -ziel; c.right = ziel; c.top = ziel; c.bottom = -ziel;
  c.far = Math.max(80, ziel * 3);
  c.updateProjectionMatrix();
}

// Durchsichtig machen, was die Sicht auf Vision versperrt (mit eigener Kopie des Materials, damit sonst nichts verblasst)
function blendeVerdeckte(dt) {
  for (const teil of verdeckt) {
    if (verblasst.has(teil) || !teil.parent) continue;
    const original = teil.material;
    const kopiere = (m) => { const k = m.clone(); k.transparent = true; k.depthWrite = false; k.userData.zielDeckkraft = m.opacity ?? 1; return k; };
    const kopie = Array.isArray(original) ? original.map(kopiere) : kopiere(original);
    teil.material = kopie;
    verblasst.set(teil, { original, kopie });
  }
  const schritt = Math.min(1, dt * 6);
  for (const [teil, { original, kopie }] of verblasst) {
    const ziel = verdeckt.has(teil) ? 0.22 : 1;
    let fertig = true;
    for (const m of Array.isArray(kopie) ? kopie : [kopie]) {
      const voll = m.userData.zielDeckkraft ?? 1;
      m.opacity += (ziel * voll - m.opacity) * schritt;
      if (Math.abs(m.opacity - voll) > 0.02) fertig = false;
    }
    if (ziel === 1 && fertig) {
      teil.material = original;
      for (const m of Array.isArray(kopie) ? kopie : [kopie]) m.dispose();
      verblasst.delete(teil);
    }
  }
}
let sichtAbstand = 999;
let himmelBlick = 0;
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
    try { fn(objekt, t, dt, hilfe); } catch { /* eine kaputte Animation soll die Welt nicht anhalten */ }
  }
  landschaft.bewege(t, lichtJetzt());
  try { schnee.bewege(t, dt, kamera.position); } catch { /* Schnee ist nur Zierde */ }
  wesen.aktualisiere(t, dt, herz.orte(), (id) => herz.jetzt().freunde?.[id]?.halt ?? null);
  fundstuecke.aktualisiere(t, herz.orte());
  if (gott.istAktiv()) {
    aktualisiereFeste();
    gott.aktualisiere(dt);
    sonne.position.set(kamera.position.x + tageslicht.richtung.x, tageslicht.richtung.y, kamera.position.z + tageslicht.richtung.z);
    sonne.target.position.set(kamera.position.x, 0, kamera.position.z);
    renderer.render(szene, kamera);
    positioniereBlase();
    requestAnimationFrame(schleife);
    return;
  }
  if (kameras.istAktiv()) {
    kameras.aktualisiere();
    const z = kameras.ziel() ?? rabe.position, sr2 = tageslicht.richtung;
    sonne.position.set(z.x + sr2.x * 1.6, sr2.y * 1.6, z.z + sr2.z * 1.6);
    sonne.target.position.set(z.x, 0, z.z);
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
  // Blick in den Himmel: Wer die Kamera bis zum Boden gesenkt hat und weiter wischt, neigt den Blick nach oben
  // Tiefster Punkt der Kamera: knapp über dem Boden, passend zum Abstand (so muss sie nie festgehalten werden)
  const kamAbstand = Math.max(0.01, kamera.position.distanceTo(steuerung.target));
  steuerung.maxPolarAngle = Math.PI / 2 + Math.asin(Math.min(0.95, Math.max(0, (steuerung.target.y - 0.35) / kamAbstand)));
  const nachOben = BLICKWINKEL === 'himmel' ? 1 : himmelZug;
  himmelBlick += (nachOben - himmelBlick) * Math.min(1, dt * 8);
  // Solange man in den Himmel schaut, bleibt die Kamera unten (sonst fährt sie beim Zurückwischen gleichzeitig hoch)
  steuerung.minPolarAngle = himmelZug > 0 ? steuerung.maxPolarAngle - 0.002 : 0;
  // Die Kamera folgt seiner Höhe über dem Boden, aber nicht jedem einzelnen Hüpfer (sonst zittert das ganze Bild)
  const fliegtGerade = rabe.position.y - bodenHoehe(rabe.position.x, rabe.position.z) > 0.25;
  const zielY = (FOKUS ? 0 : (fliegtGerade ? rabe.position.y : bodenHoehe(rabe.position.x, rabe.position.z))) + 0.6;
  const dy = (zielY - steuerung.target.y) * Math.min(1, dt * 2);
  steuerung.target.y += dy;
  kamera.position.y += dy; // die Kamera hebt und senkt sich mit Vision
  passeSchattenAn(kamera.position.distanceTo(steuerung.target));
  const sonnenWeg = Math.max(1, schattenGroesse / 22); // bei großem Schattenbereich steht die Sonne weiter weg
  const sr = tageslicht.richtung;
  sonne.position.set(rabe.position.x + sr.x * sonnenWeg, sr.y * sonnenWeg, rabe.position.z + sr.z * sonnenWeg);
  sonne.target.position.copy(rabe.position);
  steuerung.update();
  if (kamera.position.y < 0.3) kamera.position.y = 0.3; // nie unter den Boden
  // Steht ein Gebäude zwischen Kamera und Vision, rückt die Kamera für dieses Bild näher heran
  echteKameraPos.copy(kamera.position);
  sichtStrahl.origin.copy(steuerung.target);
  sichtStrahl.direction.copy(kamera.position).sub(steuerung.target);
  const kameraAbstand = sichtStrahl.direction.length();
  sichtStrahl.direction.normalize();
  // Steht etwas zwischen Kamera und Vision, wird es halb durchsichtig. Der Zoom bleibt, wie man ihn eingestellt hat.
  verdeckt.clear();
  for (const s of sichtTeile) {
    if (s.box.containsPoint(steuerung.target)) continue;
    if (sichtStrahl.intersectBox(s.box, sichtTreffer) && sichtTreffer.distanceTo(steuerung.target) < kameraAbstand) verdeckt.add(s.teil);
  }
  blendeVerdeckte(dt);
  // Blick in den Himmel: nur die Kamera neigt sich (die Steuerung richtet sie jedes Bild neu aus, nichts schaukelt sich auf)
  if (himmelBlick > 0.001) kamera.rotateX(himmelBlick * himmelBlick * (3 - 2 * himmelBlick) * 1.05); // sanfter Übergang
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
