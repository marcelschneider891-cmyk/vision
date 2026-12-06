export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const farben = [0xd9b99b, 0xc98a8a, 0x9bb7d9];
  const wand = hilfe.material(farben[Math.floor(Math.random() * 3)], { flatShading: true });
  const k = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), wand);
  k.position.y = 1.5; g.add(k);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.6, 4), hilfe.material(0x7a3b2e, { flatShading: true }));
  dach.position.y = 3.8; dach.rotation.y = Math.PI / 4; g.add(dach);
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.1), hilfe.material(0x4a2f1f));
  tuer.position.set(0, 0.7, 1.55); g.add(tuer);
  const fm = hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 0.9 });
  for (const x of [-0.9, 0.9]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.1), fm);
    f.position.set(x, 1.9, 1.55); g.add(f);
  }
  return g;
}
