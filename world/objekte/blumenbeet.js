// Ein Blumenbeet mit Steinrand, Blumen im Wind und zwei Schmetterlingen. Für Kiesel, die Katze und alle, die gern schauen.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const erde = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.14, 28), hilfe.oberflaeche('erde', { farbe: 0x5a3d28 }));
  erde.position.y = 0.07;
  g.add(erde);
  const stein = hilfe.oberflaeche('stein', { farbe: 0x9a9a94 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), stein);
    s.scale.set(1, 0.7 + (i % 4) * 0.08, 1.1);
    s.position.set(Math.cos(a) * 1.32, 0.15 + i * 0.003, Math.sin(a) * 1.32);
    s.rotation.set(0, i * 2, 0);
    g.add(s);
  }
  const farben = [0xe0455b, 0xf2c744, 0xf4f0e8, 0x9a6fd8, 0xff8a3d];
  const blumen = new THREE.Group();
  blumen.name = 'blumen';
  const stiel = hilfe.material(0x3f7a38, { roughness: 0.9 });
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399, r = Math.sqrt(i / 34) * 1.05;
    const b = new THREE.Group();
    const h = 0.35 + ((i * 7) % 5) * 0.07 + i * 0.0037 + (i % 3) * 0.0111;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, h, 5), stiel);
    st.position.y = h / 2;
    b.add(st);
    const blatt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), stiel);
    blatt.scale.set(1.6, 0.3, 0.8);
    blatt.position.set(0.05, h * 0.4, 0);
    b.add(blatt);
    const farbe = hilfe.material(farben[i % farben.length], { roughness: 0.6 });
    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2;
      const blu = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), farbe);
      blu.scale.set(1, 0.4, 1);
      blu.position.set(Math.cos(pa) * 0.055, h + p * 0.006, Math.sin(pa) * 0.055);
      b.add(blu);
    }
    const mitte = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), hilfe.material(0xf5d020, { roughness: 0.7 }));
    mitte.position.y = h + 0.012;
    b.add(mitte);
    b.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
    b.userData.phase = i;
    blumen.add(b);
  }
  g.add(blumen);
  for (let k = 0; k < 2; k++) {
    const f = new THREE.Group();
    f.name = 'falter' + k;
    const fl = hilfe.material(k ? 0xffa53a : 0x5aa8f0, { roughness: 0.6, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const fluegel = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), fl);
      fluegel.position.x = s * 0.07;
      const w = new THREE.Group();
      w.name = 'fl' + s;
      w.add(fluegel);
      f.add(w);
    }
    f.userData.k = k;
    f.position.set(0.9 * (k ? -1 : 1), 0.9 + k * 0.013, 0);
    g.add(f);
  }
  return g;
}
export function animieren(objekt, zeit) {
  const bl = objekt.getObjectByName('blumen');
  if (bl) for (const b of bl.children) {
    b.rotation.z = Math.sin(zeit * 1.3 + b.userData.phase) * 0.06;
    b.rotation.x = Math.cos(zeit * 1.1 + b.userData.phase * 0.7) * 0.05;
  }
  for (let k = 0; k < 2; k++) {
    const f = objekt.getObjectByName('falter' + k);
    if (!f) continue;
    const t = zeit * (0.5 + k * 0.2) + k * 3;
    f.position.set(Math.cos(t) * 0.9, 0.9 + Math.sin(t * 2.1) * 0.2, Math.sin(t * 1.3) * 0.9);
    f.rotation.y = -t;
    const s = Math.sin(zeit * 18 + k) * 0.8;
    f.getObjectByName('fl-1').rotation.z = s;
    f.getObjectByName('fl1').rotation.z = -s;
  }
}
