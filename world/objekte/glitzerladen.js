export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x8a5a3a });
  const dach = hilfe.oberflaeche('ziegel', { farbe: 0x3a5a9a, wiederholung: 2 });
  // Boden (begehbar flach)
  const boden = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 3), hilfe.material(0x5a3d28));
  boden.position.y = 0.05; g.add(boden);
  // Rückwand und Seitenwände
  const rueck = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 0.15), holz);
  rueck.position.set(0, 1.25, -1.45); g.add(rueck);
  for (const x of [-1.95, 1.95]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.36, 3), holz);
    w.position.set(x, 1.23, 0); g.add(w);
  }
  // Dach
  const d = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.15, 3.6), dach);
  d.position.set(0, 2.55, 0); d.rotation.x = 0.12; g.add(d);
  // Theke
  const theke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.5), holz);
  theke.position.set(0, 0.55, -0.4); g.add(theke);
  // Waren auf der Theke: glänzende Splitter
  const farben = [0x4fa8ff, 0xffd36b, 0xff7ab8, 0x7affc8, 0xb68aff];
  farben.forEach((f, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), hilfe.material(f, { emissive: f, emissiveIntensity: 0.6 }));
    s.name = 'ware' + i;
    s.position.set(-1 + i * 0.5, 1.2, -0.4);
    g.add(s);
  });
  // Schild
  const schild = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 0.1), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 0.5 }));
  schild.position.set(0, 2.9, 1.7); g.add(schild);
  const pl = new THREE.PointLight(0xffd9a0, 6, 8);
  pl.position.set(0, 2, 0.2); g.add(pl);
  return g;
}
export function animieren(objekt, zeit) {
  for (let i = 0; i < 5; i++) {
    const s = objekt.getObjectByName('ware' + i);
    if (s) { s.rotation.y = zeit + i; s.position.y = 1.2 + Math.sin(zeit * 2 + i) * 0.05; }
  }
}
