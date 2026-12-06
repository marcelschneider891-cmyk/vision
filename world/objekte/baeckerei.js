export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const putz = hilfe.oberflaeche('putz', { farbe: 0xf0d9a8, wiederholung: 2 });
  const ziegel = hilfe.oberflaeche('ziegel', { farbe: 0x9a4a35, wiederholung: 2 });
  const holz = hilfe.oberflaeche('holz', { farbe: 0x5a3a22 });
  const stein = hilfe.oberflaeche('stein', { farbe: 0x8d8a85, wiederholung: 2 });
  add(new THREE.BoxGeometry(3.8, 0.3, 3.3), stein, 0, 0.15, 0);
  add(new THREE.BoxGeometry(3.6, 2.6, 3.1), putz, 0, 1.6, 0);
  add(new THREE.BoxGeometry(4.1, 0.25, 3.6), ziegel, 0, 3.05, 0);
  add(new THREE.BoxGeometry(3.8, 0.25, 3.3), putz, 0, 3.3, 0);
  add(new THREE.BoxGeometry(0.6, 1.6, 0.6), ziegel, 1.2, 3.9, -0.8);
  // Schaufenster mit Rahmen und warmem Licht
  const glas = hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 0.9 });
  add(new THREE.BoxGeometry(1.9, 1.2, 0.08), holz, -0.8, 1.45, 1.57);
  add(new THREE.BoxGeometry(1.7, 1.0, 0.1), glas, -0.8, 1.45, 1.59);
  add(new THREE.BoxGeometry(0.05, 0.96, 0.12), holz, -0.8, 1.45, 1.6);
  add(new THREE.BoxGeometry(2.1, 0.12, 0.4), holz, -0.8, 0.8, 1.7);
  for (let i = 0; i < 3; i++) { // Brote auf dem Fensterbrett
    const b = add(new THREE.SphereGeometry(0.17, 10, 8), hilfe.material(0xc98a3a), -1.4 + i * 0.6, 0.98 + i * 0.01, 1.7);
    b.scale.set(1.5, 0.8, 1);
  }
  // Tür
  add(new THREE.BoxGeometry(1.1, 2.1, 0.08), holz, 1.0, 1.35, 1.57);
  add(new THREE.SphereGeometry(0.05, 8, 6), hilfe.oberflaeche('gold'), 1.35, 1.3, 1.64);
  // gestreifte Markise
  for (let i = 0; i < 8; i++) {
    const m = hilfe.material(i % 2 ? 0xf6f1e6 : 0xb0392e);
    const s = add(new THREE.BoxGeometry(0.5, 0.06, 0.9), m, -1.75 + i * 0.5, 2.5 - 0.0, 2.0);
    s.rotation.x = 0.35;
  }
  // Schild
  add(new THREE.BoxGeometry(1.8, 0.4, 0.08), hilfe.oberflaeche('gold'), 0, 2.8, 1.6);
  return g;
}
