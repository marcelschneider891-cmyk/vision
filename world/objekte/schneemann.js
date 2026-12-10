// Ein Schneemann neben dem Weihnachtsbaum: drei Kugeln, Kohleaugen, Möhrennase, grüner Moosschal (für Kiesel).
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const schnee = hilfe.material(0xf4f8ff, { roughness: 0.95 });
  const kugel = (r, y, name) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), schnee);
    m.position.y = y; m.castShadow = true; if (name) m.name = name; g.add(m); return m;
  };
  kugel(0.52, 0.53); kugel(0.38, 1.12); kugel(0.27, 1.62, 'kopf');
  const kohle = hilfe.material(0x1a1a1a, { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), kohle);
    a.position.set(s * 0.09, 1.69, 0.24); g.add(a);
  }
  for (let i = 0; i < 5; i++) { // Mund
    const w = (i - 2) * 0.07;
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), kohle);
    k.position.set(w, 1.55 - (2 - Math.abs(i - 2)) * -0.0 - Math.abs(i - 2) * -0.015, 0.25); g.add(k);
  }
  for (let i = 0; i < 3; i++) { // Knöpfe
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), kohle);
    k.position.set(0, 1.25 - i * 0.2, 0.37 - i * 0.04 + (i === 2 ? 0.03 : 0)); g.add(k);
  }
  const nase = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.3, 10), hilfe.material(0xe8731a, { roughness: 0.7 }));
  nase.rotation.x = Math.PI / 2; nase.position.set(0, 1.62, 0.38); g.add(nase);
  // Schal aus Moosgrün
  const schal = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), hilfe.material(0x4f7a3a, { roughness: 1 }));
  schal.rotation.x = Math.PI / 2; schal.position.y = 1.4; g.add(schal);
  const zipfel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.05), hilfe.material(0x4f7a3a, { roughness: 1 }));
  zipfel.position.set(0.15, 1.2, 0.27); zipfel.rotation.z = 0.12; g.add(zipfel);
  // Stockarme
  const holz = hilfe.material(0x4a3220, { roughness: 1 });
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.7, 6), holz);
    arm.position.set(s * 0.58, 1.3, 0); arm.rotation.z = s * -1.0; g.add(arm);
  }
  // Mütze: kleiner Topf-Hut
  const hut = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.22, 14), hilfe.material(0x222230, { roughness: 0.5 }));
  hut.position.y = 1.97; g.add(hut);
  const krempe = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 16), hilfe.material(0x222230, { roughness: 0.5 }));
  krempe.position.y = 1.85; g.add(krempe);
  return g;
}

export function animieren(objekt, zeit) {
  const k = objekt.getObjectByName('kopf');
  if (k) k.rotation.z = Math.sin(zeit * 0.5) * 0.04;
}
