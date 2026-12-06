export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 2.8), hilfe.material(0xe8c48a, { flatShading: true }));
  k.position.y = 1.2; g.add(k);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 3.2), hilfe.material(0x8c4a2f, { flatShading: true }));
  dach.position.y = 2.55; g.add(dach);
  const kam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), hilfe.material(0x7a5a4a));
  kam.position.set(1.1, 3.2, -0.8); g.add(kam);
  const fm = hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 1 });
  const f = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.1), fm);
  f.position.set(-0.7, 1.3, 1.45); g.add(f);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.1), hilfe.material(0x4a2f1f));
  t.position.set(0.9, 0.7, 1.45); g.add(t);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), hilfe.material(0xc98a3a));
    b.scale.set(1.5, 0.8, 1); b.position.set(-1.2 + i * 0.5, 1.0 + i * 0.01, 1.55); g.add(b);
  }
  return g;
}
