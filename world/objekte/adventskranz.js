// Adventskranz auf einem Holztischchen: Tannenkranz, vier Kerzen, drei brennen (3. Advent), rote Schleife.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x6b4a2b, { roughness: 0.85 });
  // Tischchen
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 24), holz);
  platte.position.y = 0.76; platte.castShadow = true; g.add(platte);
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 12), holz);
  fuss.position.y = 0.36; fuss.castShadow = true; g.add(fuss);
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.04, 20), holz);
  sockel.position.y = 0.02; g.add(sockel);
  // Kranz aus Tannengrün
  const gruen = hilfe.material(0x2d6a3a, { roughness: 1 });
  const gruen2 = hilfe.material(0x1f5230, { roughness: 1 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 28), gruen);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.91; ring.castShadow = true; g.add(ring);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    const z = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 5), i % 2 ? gruen : gruen2);
    z.position.set(Math.cos(a) * 0.36, 0.96 + (i % 3) * 0.02, Math.sin(a) * 0.36);
    z.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9 + (i % 2 ? 0.3 : -0.3));
    g.add(z);
  }
  // rote Beeren
  const beere = hilfe.material(0xb21e1e, { roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.4;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), beere);
    b.position.set(Math.cos(a) * 0.4, 1.0, Math.sin(a) * 0.4); g.add(b);
  }
  // Kerzen
  const wachs = hilfe.material(0xb3262b, { roughness: 0.5 });
  const flammen = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    const x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36;
    const hoehe = 0.3 - (i === 3 ? 0.03 : 0) ;
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, hoehe, 10), wachs);
    k.position.set(x, 0.95 + hoehe / 2, z); k.castShadow = true; g.add(k);
    if (i < 3) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffa21f, emissiveIntensity: 1.5 });
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat);
      f.scale.set(1, 1.7, 1); f.position.set(x, 0.95 + hoehe + 0.06 + i * 0.002, z); g.add(f);
      const l = new THREE.PointLight(0xffa850, 0.4, 3);
      l.position.set(x, 0.95 + hoehe + 0.1, z); g.add(l);
      flammen.push({ f, mat, l, p: i * 2.1 });
    }
  }
  // Schleife
  const rot = hilfe.material(0xc0272d, { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), rot);
    t.rotation.set(0, 0, s * Math.PI / 2); t.position.set(s * 0.07, 0.95, 0.46); g.add(t);
  }
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), rot);
  kn.position.set(0, 0.95, 0.46); g.add(kn);
  g.userData.flammen = flammen;
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const n = hilfe && hilfe.licht ? hilfe.licht().nacht : 0;
  for (const o of objekt.userData.flammen || []) {
    const w = 0.8 + 0.2 * Math.sin(zeit * 9 + o.p) + 0.1 * Math.sin(zeit * 17 + o.p * 2);
    o.mat.emissiveIntensity = (1.2 + n * 1.5) * w;
    o.f.scale.y = 1.5 + 0.3 * w;
    o.l.intensity = (0.3 + n * 1.2) * w;
  }
}
