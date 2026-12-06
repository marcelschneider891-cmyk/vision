export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const eisen = hilfe.oberflaeche('metall', { farbe: 0x2a2a30 });
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10), eisen); fuss.position.y = 0.15; g.add(fuss);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.1, 8), eisen); p.position.y = 1.2; g.add(p);
  const k = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 1.1 }));
  k.position.y = 2.4; g.add(k);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.2, 4), eisen); dach.position.y = 2.7; dach.rotation.y = Math.PI / 4; g.add(dach);
  const pl = new THREE.PointLight(0xffd9a0, 3, 6); pl.position.y = 2.4; g.add(pl);
  return g;
}
