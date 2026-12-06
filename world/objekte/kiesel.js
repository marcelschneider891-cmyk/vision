// Kiesel: ein echter Findling mit Moos, Flechten und einem winzigen Pilz. Er mag Moos, also viel davon.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  let s = 7; const zufall = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // Unregelmäßiger Fels: verformte Kugel
  const geo = new THREE.IcosahedronGeometry(0.42, 3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.09 * Math.sin(x * 9 + z * 5) + 0.07 * Math.sin(y * 11 - x * 4) + 0.04 * Math.sin(z * 17 + y * 7);
    p.setXYZ(i, x * n * 1.05, y * n * 0.82, z * n * 1.12);
  }
  geo.computeVertexNormals();
  const fels = new THREE.Mesh(geo, hilfe.oberflaeche('stein', { farbe: 0x9c9a90, wiederholung: 1.5 }));
  fels.position.y = 0.33; fels.castShadow = true; g.add(fels);
  // Moos: weiche Polster oben und seitlich
  const moos = hilfe.oberflaeche('blatt', { farbe: 0x4f8a35, wiederholung: 2 });
  const moos2 = hilfe.oberflaeche('blatt', { farbe: 0x6a9c42, wiederholung: 2 });
  for (const [x, y, z, r] of [[-0.12, 0.66, -0.04, 0.17], [0.05, 0.69, 0.04, 0.13], [-0.25, 0.55, -0.16, 0.12], [0.2, 0.6, -0.12, 0.1], [-0.3, 0.38, 0.05, 0.08], [0.1, 0.3, -0.4, 0.1]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), zufall() > 0.5 ? moos : moos2);
    m.position.set(x, y, z); m.scale.set(1.15, 0.5, 1.1); m.castShadow = true; g.add(m);
  }
  // Grashalme im Moos
  for (let i = 0; i < 14; i++) {
    const a = zufall() * 6.28, r = 0.04 + zufall() * 0.14;
    const h = 0.07 + zufall() * 0.08;
    const halm = new THREE.Mesh(new THREE.ConeGeometry(0.012, h, 4), moos2);
    halm.position.set(-0.1 + Math.cos(a) * r, 0.72 + h / 2 - 0.03, -0.03 + Math.sin(a) * r);
    halm.rotation.set((zufall() - 0.5) * 0.5, 0, (zufall() - 0.5) * 0.5); g.add(halm);
  }
  // Flechten: kleine gelbe Flecken
  for (const [x, y, z] of [[0.28, 0.5, -0.2], [0.33, 0.35, 0.1], [-0.33, 0.28, -0.12]]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), hilfe.material(0xc8c060, { roughness: 1 }));
    f.position.set(x, y, z); f.scale.y = 0.3; g.add(f);
  }
  // Winziger Pilz im Moos
  const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 6), hilfe.material(0xeeeadc));
  stiel.position.set(0.06, 0.75, 0.05); g.add(stiel);
  const hut = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 5, 0, 6.28, 0, 1.5), hilfe.material(0xc0392b));
  hut.position.set(0.06, 0.785, 0.05); g.add(hut);
  // Augen mit Lichtpunkt, dazu Brauen
  for (const x of [-0.14, 0.14]) {
    const weiss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hilfe.material(0xf4f1e8, { roughness: 0.3 }));
    weiss.position.set(x, 0.44, 0.38); weiss.scale.z = 0.6; g.add(weiss);
    const pupille = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), hilfe.material(0x15110e, { roughness: 0.15 }));
    pupille.position.set(x, 0.44, 0.415); g.add(pupille);
    const licht = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), hilfe.material(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }));
    licht.position.set(x + 0.015, 0.455, 0.452); g.add(licht);
    const braue = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.06, 3, 6), hilfe.material(0x6e6c63, { flatShading: true }));
    braue.position.set(x, 0.535, 0.37); braue.rotation.z = Math.PI / 2 + (x > 0 ? 0.12 : -0.12); g.add(braue);
  }
  // kleine Steinfüße, damit er fest steht
  for (const [x, z] of [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.22], [0.2, -0.22]]) {
    const fuss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), hilfe.oberflaeche('stein', { farbe: 0x8a887e }));
    fuss.position.set(x, 0.07, z); fuss.scale.y = 0.7; g.add(fuss);
  }
  return g;
}
export function animieren(objekt, zeit, dt, modus) {
  if (modus === 'gehen') { objekt.rotation.z = Math.sin(zeit * 8) * 0.08; objekt.position.y = Math.abs(Math.sin(zeit * 8)) * 0.03; }
  else if (modus === 'schlafen') { objekt.rotation.z = 0; objekt.position.y = 0; }
  else { objekt.rotation.z = Math.sin(zeit * 1.5) * 0.02; objekt.position.y = 0; }
}
