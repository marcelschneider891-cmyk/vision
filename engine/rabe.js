// Visions Körper: ein Rabe aus einfachen Formen.
// Der Rabe schaut in Richtung +z. Der Ursprung liegt zwischen seinen Füßen.
import * as THREE from 'three';

export function erzeugeRabe() {
  const feder = new THREE.MeshStandardMaterial({ color: 0x17181f, roughness: 0.5, metalness: 0.18, flatShading: true });
  const tief = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.45, metalness: 0.2, flatShading: true });
  const horn = new THREE.MeshStandardMaterial({ color: 0x23242b, roughness: 0.3, metalness: 0.35, flatShading: true });
  const auge = new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.08, metalness: 0.1 });
  const glanz = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const ei = (r = 0.5, d = 1) => new THREE.IcosahedronGeometry(r, d);
  const schatten = (m) => { m.castShadow = true; return m; };

  const rabe = new THREE.Group();
  rabe.name = 'Vision';

  // Rumpf
  const rumpf = new THREE.Group();
  rumpf.position.y = 0.6;
  rabe.add(rumpf);

  const koerper = schatten(new THREE.Mesh(ei(0.5, 1), feder));
  koerper.scale.set(0.72, 0.68, 1.12);
  koerper.rotation.x = -0.32;
  rumpf.add(koerper);

  const brust = schatten(new THREE.Mesh(ei(0.5, 1), tief));
  brust.scale.set(0.6, 0.55, 0.7);
  brust.position.set(0, -0.06, 0.18);
  rumpf.add(brust);

  // Kopf
  const kopf = new THREE.Group();
  kopf.position.set(0, 0.36, 0.42);
  rumpf.add(kopf);

  const schaedel = schatten(new THREE.Mesh(ei(0.27, 1), feder));
  schaedel.scale.set(0.95, 0.95, 1.05);
  kopf.add(schaedel);

  const schnabel = schatten(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 6), horn));
  schnabel.rotation.x = Math.PI / 2;
  schnabel.scale.set(1, 1, 0.8);
  schnabel.position.set(0, -0.04, 0.38);
  kopf.add(schnabel);

  // Kehlfedern, typisch für Raben
  const kehle = schatten(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), feder));
  kehle.rotation.x = Math.PI * 0.85;
  kehle.position.set(0, -0.2, 0.08);
  kopf.add(kehle);

  const augen = [];
  for (const seite of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(seite * 0.17, 0.06, 0.15);
    const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), auge);
    const licht = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), glanz);
    licht.position.set(seite * 0.022, 0.018, 0.032);
    a.add(kugel, licht);
    kopf.add(a);
    augen.push(a);
  }

  // Flügel: echte, flache Flügel mit Armteil, Handteil und gespreizten Schwungfedern ("Fingern", typisch für Raben).
  // Gebaut für die rechte Seite (zeigt nach +x); die linke ist gespiegelt.
  // schlag: Auf und Ab (z) · gier/rolle: Zusammenlegen an den Körper · hand: das äußere Stück schwingt etwas nach
  const fluegel = [];
  const federStueck = (laenge, breite, mat) => {
    const geo = new THREE.BoxGeometry(laenge, 0.014, breite);
    geo.translate(laenge / 2, 0, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getX(i) > laenge * 0.6) pos.setZ(i, pos.getZ(i) * 0.55); // spitz zulaufen
    geo.computeVertexNormals();
    return schatten(new THREE.Mesh(geo, mat));
  };
  for (const seite of [-1, 1]) {
    const schlag = new THREE.Group();
    const wurzel = new THREE.Group(); // die linke Seite ist ein Spiegelbild der rechten (samt aller Bewegungen)
    wurzel.position.set(seite * 0.24, 0.14, 0.1);
    wurzel.scale.x = seite;
    wurzel.add(schlag);
    const gier = new THREE.Group();
    const rolle = new THREE.Group();
    schlag.add(gier);
    gier.add(rolle);
    // Armteil: Deckfedern vorne, Armschwingen hinten
    const arm = schatten(new THREE.Mesh(ei(0.5, 1), feder));
    arm.scale.set(0.52, 0.08, 0.38);
    arm.position.set(0.24, 0, -0.04);
    rolle.add(arm);
    for (let i = 0; i < 5; i++) {
      const f = federStueck(0.3, 0.13, i % 2 ? tief : feder);
      f.position.set(0.05 + i * 0.085, -0.004, -0.08);
      f.rotation.y = Math.PI / 2 - 0.1 - i * 0.05;
      rolle.add(f);
    }
    // Handteil mit fünf gespreizten Handschwingen
    const hand = new THREE.Group();
    hand.position.set(0.47, 0, -0.02);
    rolle.add(hand);
    const handDecke = schatten(new THREE.Mesh(ei(0.5, 1), feder));
    handDecke.scale.set(0.32, 0.07, 0.28);
    handDecke.position.set(0.12, 0.004, -0.03);
    hand.add(handDecke);
    const schwingen = [];
    for (let i = 0; i < 5; i++) {
      const f = federStueck(0.38 - i * 0.03, 0.1, tief);
      f.position.set(0.16 + i * 0.015, -0.006, 0.02 - i * 0.05);
      f.rotation.y = 0.05 + i * 0.17;
      hand.add(f);
      schwingen.push(f);
    }
    rumpf.add(wurzel);
    fluegel.push({ seite, schlag, gier, rolle, hand, schwingen });
  }

  // Schwanz: ein Fächer, beim Raben keilförmig
  const schwanz = new THREE.Group();
  schwanz.position.set(0, -0.06, -0.5);
  rumpf.add(schwanz);
  const faecher = schatten(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 4), tief));
  faecher.rotation.x = -Math.PI / 2 - 0.35;
  faecher.rotation.y = Math.PI / 4;
  faecher.scale.set(1, 1, 0.22);
  faecher.position.set(0, -0.08, -0.26);
  schwanz.add(faecher);

  // Beine
  const beine = [];
  for (const seite of [-1, 1]) {
    const bein = new THREE.Group();
    bein.position.set(seite * 0.12, 0.42, 0.04);
    const knochen = schatten(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6), horn));
    knochen.position.y = -0.21;
    bein.add(knochen);
    for (const winkel of [-0.45, 0, 0.45]) {
      const zeh = schatten(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.16), horn));
      zeh.position.set(Math.sin(winkel) * 0.06, -0.41, Math.cos(winkel) * 0.06);
      zeh.rotation.y = winkel;
      bein.add(zeh);
    }
    const hinten = schatten(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.1), horn));
    hinten.position.set(0, -0.41, -0.05);
    bein.add(hinten);
    rabe.add(bein);
    beine.push(bein);
  }

  rabe.userData.teile = { rumpf, kopf, augen, fluegel, schwanz, beine };
  return rabe;
}

// Bewegt Visions Körperteile passend zu dem, was er gerade tut.
// modus: stehen | gehen | schlafen | nachdenken | arbeiten | fliegen | sitzen
export function bewegeRabe(rabe, modus, t, dt, laune) {
  const { rumpf, kopf, augen, fluegel, schwanz, beine } = rabe.userData.teile;
  const ud = rabe.userData;
  const tempo = 0.6 + (laune.energie ?? 60) / 100;
  const weich = (aktuell, ziel, k = 6) => aktuell + (ziel - aktuell) * Math.min(1, dt * k);

  // Grundhaltung
  let rumpfY = 0.6, rumpfNeigung = 0, kopfNeigung = 0, kopfDrehung = 0, kopfVor = 0.42;
  let ausbreiten = 0, schlagen = 0, augenZu = 0, schwanzWippen = 0, beinHub = 0;

  // Blinzeln
  ud.blinzel = (ud.blinzel ?? 2) - dt;
  if (ud.blinzel < 0) { ud.blinzel = 2 + Math.random() * 4; ud.blinzelAb = t; }
  if (ud.blinzelAb && t - ud.blinzelAb < 0.14) augenZu = 1;

  // Kopf schaut ab und zu woanders hin
  ud.blick = (ud.blick ?? 1.5) - dt;
  if (ud.blick < 0) {
    ud.blick = 1.2 + Math.random() * 3;
    ud.blickZiel = { dreh: (Math.random() - 0.5) * 1.2, neig: (Math.random() - 0.5) * 0.5 };
  }
  const blick = ud.blickZiel ?? { dreh: 0, neig: 0 };
  const atem = Math.sin(t * 2.2) * 0.012;

  switch (modus) {
    case 'gehen': {
      const phase = ud.hopfPhase ?? 0;
      rumpfY = 0.6 + Math.abs(Math.sin(phase * Math.PI)) * 0.04;
      rumpfNeigung = 0.12;
      kopfNeigung = Math.sin(phase * Math.PI * 2) * 0.12;
      beinHub = Math.sin(phase * Math.PI);
      schwanzWippen = Math.sin(phase * Math.PI * 2) * 0.1;
      break;
    }
    case 'schlafen':
      rumpfY = 0.48;
      rumpfNeigung = 0.18;
      kopfNeigung = 0.55;
      kopfVor = 0.3;
      kopfDrehung = 0.5;
      augenZu = 1;
      break;
    case 'sitzen':
      rumpfY = 0.48;
      kopfNeigung = blick.neig;
      kopfDrehung = blick.dreh;
      break;
    case 'nachdenken':
      kopfNeigung = -0.35 + Math.sin(t * 0.7) * 0.05;
      kopfDrehung = Math.sin(t * 0.4) * 0.5;
      break;
    case 'arbeiten': {
      // Picken und werkeln mit dem Schnabel
      const pick = Math.max(0, Math.sin(t * 5 * tempo));
      rumpfNeigung = 0.25 + pick * 0.3;
      kopfNeigung = 0.3 + pick * 0.6;
      kopfDrehung = Math.sin(t * 0.9) * 0.25;
      schwanzWippen = pick * 0.15;
      break;
    }
    case 'fliegen': {
      ausbreiten = 1;
      // Steigt er, schlägt er kräftig. Fliegt er geradeaus, gleitet er und schlägt nur ab und zu.
      const steigt = (rabe.position.y - (ud.letzteHoehe ?? rabe.position.y)) / Math.max(dt, 0.001);
      ud.letzteHoehe = rabe.position.y;
      ud.kraft = weich(ud.kraft ?? 1, Math.abs(steigt) > 0.3 ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.9)) ** 6, 2);
      ud.flugPhase = (ud.flugPhase ?? 0) + dt * 7.5 * tempo * (0.6 + 0.4 * ud.kraft);
      schlagen = Math.sin(ud.flugPhase) * ud.kraft;
      rumpfNeigung = 0.08 - schlagen * 0.04;
      kopfNeigung = -0.12;
      break;
    }
    default:
      kopfNeigung = blick.neig;
      kopfDrehung = blick.dreh;
      schwanzWippen = Math.sin(t * 1.3) * 0.04;
  }

  // Ab und zu streckt er die Flügel und schüttelt sich
  if (ud.streckenBis && t < ud.streckenBis && modus !== 'schlafen' && modus !== 'fliegen') {
    ausbreiten = 0.75;
    schlagen = Math.sin(t * 14) * 0.35;
    kopfNeigung = -0.2;
  }

  rumpf.position.y = weich(rumpf.position.y, rumpfY + atem);
  rumpf.rotation.x = weich(rumpf.rotation.x, rumpfNeigung, 4);
  kopf.rotation.x = weich(kopf.rotation.x, kopfNeigung, 7);
  kopf.rotation.y = weich(kopf.rotation.y, kopfDrehung, 5);
  kopf.position.z = weich(kopf.position.z, kopfVor, 4);
  schwanz.rotation.x = weich(schwanz.rotation.x, schwanzWippen, 8);

  for (const a of augen) a.scale.y = weich(a.scale.y, augenZu ? 0.1 : 1, 25);

  // Flügel: zusammengelegt liegen sie flach am Körper und zeigen nach hinten, ausgebreitet bilden sie eine breite Fläche
  ud.offen = weich(ud.offen ?? 0, ausbreiten, 5);
  const offen = ud.offen, zu = 1 - offen;
  for (const f of fluegel) {
    f.gier.rotation.y = zu * 1.5;
    f.rolle.rotation.x = zu * -1.45;
    f.gier.position.x = zu * 0.1;
    f.gier.position.y = zu * 0.1;
    f.rolle.scale.z = 1 - zu * 0.5; // zusammengelegt liegen die Federn eng übereinander und hängen nicht unter den Bauch
    f.gier.rotation.z = zu * -0.12;
    const hoch = offen * (0.12 + schlagen * 0.62);
    f.schlag.rotation.z = weich(f.schlag.rotation.z, hoch, 16);
    f.schlag.rotation.x = offen * schlagen * 0.08;
    // das Handteil schwingt hinterher und knickt beim Zusammenlegen ein
    const nachschwingen = offen * Math.sin((ud.flugPhase ?? t * 7) - 0.9) * 0.3 * (modus === 'fliegen' ? (ud.kraft ?? 1) : 0.6);
    f.hand.rotation.z = weich(f.hand.rotation.z, nachschwingen, 16);
    f.hand.rotation.y = zu * 0.25;
    // zusammengelegt liegen die Schwungfedern übereinander, ausgebreitet spreizen sie sich wie Finger
    f.schwingen.forEach((s, i) => { s.rotation.y = 0.05 + i * (0.03 + 0.14 * offen); });
  }

  beine.forEach((b, i) => {
    const hub = modus === 'gehen' ? Math.max(0, beinHub * (i ? 1 : 0.6)) * 0.06 : 0;
    b.position.y = weich(b.position.y, 0.42 + hub, 12);
    b.visible = modus !== 'fliegen' || rabe.position.y < 0.4;
  });
}
