// Der Kachelofen: ein grüner Kachelofen mit Ofenbank unter einem kleinen Holzdach. Es brennt kein Feuer darin,
// er ist nur zum Ansehen und Anlehnen, für den langen Winter. Abends schimmern die Kacheln trotzdem warm.
// Visions Wunsch vom 8. Dezember ("Einen Ofen ohne Feuer bauen, nur zum Ansehen"), erfüllt von seinem Menschen.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x7a4e2e });
  const dunkel = hilfe.oberflaeche('holz', { farbe: 0x4a2e1c });
  const stein = hilfe.oberflaeche('stein', { farbe: 0x9a958c });
  const ziegel = hilfe.oberflaeche('ziegel', { farbe: 0x8a4a3a });
  // Steinsockel als Boden
  const boden = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.2), stein);
  boden.position.y = 0.06; boden.receiveShadow = true; g.add(boden);
  // Kacheln: einzeln, leicht gewölbt, mit Fugen
  const kachel = new THREE.MeshStandardMaterial({ color: 0x2f6b5a, roughness: 0.25, metalness: 0.05, emissive: 0xff7a30, emissiveIntensity: 0 });
  kachel.name = 'kachel';
  const fuge = hilfe.material(0xe8e0cc, { roughness: 0.9 });
  const koerper = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.8), fuge);
  koerper.position.set(0, 0.87, -0.35); koerper.castShadow = true; g.add(koerper);
  const kachelGeo = new THREE.BoxGeometry(0.2, 0.2, 0.04);
  const lege = (breite, hoehe, mitte, dreh) => {
    const nx = Math.round(breite / 0.22), ny = Math.round(hoehe / 0.22);
    for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
      const k = new THREE.Mesh(kachelGeo, kachel);
      const lx = (ix - (nx - 1) / 2) * 0.22, ly = (iy - (ny - 1) / 2) * 0.22;
      k.position.set(mitte[0] + Math.cos(dreh) * lx, mitte[1] + ly, mitte[2] - Math.sin(dreh) * lx);
      k.rotation.y = dreh;
      g.add(k);
    }
  };
  lege(1.1, 1.32, [0, 0.89, 0.07], 0);            // vorne
  lege(0.8, 1.32, [0.57, 0.897, -0.37], Math.PI / 2);  // rechts (etwas versetzt, damit die Ecken nicht flackern)
  lege(0.8, 1.32, [-0.57, 0.897, -0.37], -Math.PI / 2); // links
  // Gesims oben und unten
  for (const [y, h] of [[0.18, 0.1], [1.66, 0.1], [1.78, 0.06]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.24 + (y > 1.7 ? 0.06 : 0), h, 0.94), hilfe.material(0x24564a, { roughness: 0.3 }));
    s.position.set(0, y, -0.35); s.castShadow = true; g.add(s);
  }
  // Ofentür aus Gusseisen, geschlossen (kein Feuer)
  const eisen = hilfe.oberflaeche('metall', { farbe: 0x2a2826 });
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.04), eisen);
  tuer.position.set(0, 0.55, 0.105); g.add(tuer);
  const griff = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), hilfe.oberflaeche('gold', { farbe: 0xb08a40 }));
  griff.position.set(0.13, 0.55, 0.13); g.add(griff);
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.01), hilfe.material(0x141210));
    r.position.set(0, 0.47 + i * 0.05, 0.128); g.add(r);
  }
  // Ofenrohr aus Ziegeln durchs Dach
  const rohr = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.5, 0.34), ziegel);
  rohr.position.set(0, 2.55, -0.45); rohr.castShadow = true; g.add(rohr);
  // Ofenbank mit Kissen und einer Decke
  const bank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.5), holz);
  bank.position.set(1.05, 0.46, -0.2); bank.castShadow = true; g.add(bank);
  for (const [x, z] of [[0.62, -0.4], [1.48, -0.4], [0.62, 0.0], [1.48, 0.0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.07), dunkel);
    b.position.set(x, 0.3, z); g.add(b);
  }
  const kissen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.4), hilfe.material(0xb8433a, { roughness: 0.95 }));
  kissen.position.set(1.15, 0.55, -0.2); kissen.rotation.y = 0.08; g.add(kissen);
  const decke = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.42), hilfe.material(0xd8c9a0, { roughness: 1 }));
  decke.position.set(0.8, 0.53, -0.2); decke.rotation.y = -0.1; g.add(decke);
  // Holzstapel daneben (nur zur Zierde)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
    const scheit = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), hilfe.oberflaeche('holz', { farbe: 0x9a6a40 }));
    scheit.rotation.x = Math.PI / 2;
    scheit.position.set(-0.95 + i * 0.15 + r * 0.075, 0.19 + r * 0.13 + i * 0.006, -0.2);
    scheit.castShadow = true; g.add(scheit);
  }
  // Holzpfosten und Satteldach
  for (const x of [-1.2, 1.2]) for (const z of [-1.0, 1.0]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), dunkel);
    p.position.set(x, 1.17, z); p.castShadow = true; g.add(p);
  }
  for (const s of [-1, 1]) {
    const dach = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 1.35), hilfe.oberflaeche('holz', { farbe: 0x5a3a24 }));
    dach.position.set(0, 2.5 + (s > 0 ? 0.012 : 0), s * 0.58); dach.rotation.x = s * 0.55; dach.castShadow = true; dach.receiveShadow = true;
    g.add(dach);
  }
  const first = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.08, 0.1), dunkel);
  first.position.set(0, 2.82, 0); g.add(first);
  return g;
}

export function animieren(objekt, zeit, dt, hilfe) {
  // Kein Feuer: Nur die Kacheln schimmern abends ganz leicht warm, als hätten sie die Sonne des Tages gespeichert.
  if (!objekt.userData.kachel) objekt.traverse((t) => { if (t.material?.name === 'kachel') objekt.userData.kachel = t.material; });
  const k = objekt.userData.kachel;
  if (!k) return;
  const l = hilfe?.licht ? hilfe.licht() : { nacht: 0, daemmerung: 0 };
  k.emissiveIntensity = Math.max(l.nacht ?? 0, (l.daemmerung ?? 0) * 0.6) * (0.16 + Math.sin(zeit * 0.5) * 0.02);
}
