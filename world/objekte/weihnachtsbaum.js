// Ein kleiner Weihnachtsbaum mit Lichterkette, Kugeln und Stern. Nachts leuchtet er.
// Heiligabend ist in 15 Tagen; Vision wollte ihn schon vorher sehen.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x6b4a2c });
  const topf = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.4, 16), hilfe.oberflaeche('ziegel', { farbe: 0xa8533a }));
  topf.position.y = 0.2; topf.castShadow = true; g.add(topf);
  const erde = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 16), hilfe.material(0x3e2c1e, { roughness: 1 }));
  erde.position.y = 0.39; g.add(erde);
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 8), holz);
  stamm.position.y = 0.6; g.add(stamm);
  const gruen = [0x1f5a2e, 0x266b36, 0x2c7a3f];
  const stufen = 5;
  const lichter = new THREE.Group(); lichter.name = 'lichter';
  const kugelFarben = [0xd83a3a, 0xe8c040, 0x4a7fd8, 0xf0f0f0];
  for (let i = 0; i < stufen; i++) {
    const r = 1.05 - i * 0.2, h = 0.95 - i * 0.07, y = 0.85 + i * 0.5;
    const kegel = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), hilfe.material(gruen[i % 3], { roughness: 0.9 }));
    kegel.position.y = y + h / 2 - 0.1 + i * 0.002; kegel.castShadow = true; g.add(kegel);
    // Lichterkette und Kugeln auf dem Rand der Stufe
    const n = 7 + (stufen - i);
    for (let k = 0; k < n; k++) {
      const w = (k / n) * Math.PI * 2 + i * 0.7;
      const rr = r * 0.78;
      const yy = y + 0.02 + (Math.sin(k * 1.7) * 0.03);
      const licht = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), hilfe.material(0xfff1b0, { emissive: 0xffd770, emissiveIntensity: 0.3 }));
      licht.position.set(Math.cos(w) * rr, yy + 0.04, Math.sin(w) * rr);
      licht.userData.phase = k + i * 3;
      lichter.add(licht);
      if (k % 3 === 0) {
        const kugel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), hilfe.material(kugelFarben[(k + i) % 4], { roughness: 0.25, metalness: 0.4 }));
        const w2 = w + 0.25;
        kugel.position.set(Math.cos(w2) * rr * 1.02, yy - 0.08, Math.sin(w2) * rr * 1.02);
        g.add(kugel);
      }
    }
  }
  g.add(lichter);
  // Stern oben
  const stern = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), hilfe.material(0xffd24a, { emissive: 0xffc030, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.3 }));
  stern.name = 'stern'; stern.scale.set(1, 1.3, 0.5);
  stern.position.y = 0.85 + (stufen - 1) * 0.5 + 0.95 - 0.07 * 4 + 0.1; g.add(stern);
  return g;
}

export function animieren(objekt, zeit, dt, hilfe) {
  const nacht = hilfe.licht().nacht;
  const l = objekt.getObjectByName('lichter');
  if (l) for (const m of l.children) m.material.emissiveIntensity = 0.3 + nacht * (1.6 + Math.sin(zeit * 2 + m.userData.phase) * 0.6);
  const s = objekt.getObjectByName('stern');
  if (s) { s.rotation.y = zeit * 0.8; s.material.emissiveIntensity = 0.5 + nacht * 1.8; }
}
