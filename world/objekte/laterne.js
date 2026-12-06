export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 6), hilfe.material(0x2a2a30));
  p.position.y = 1.1; g.add(p);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 1 }));
  l.position.y = 2.3; g.add(l);
  const pl = new THREE.PointLight(0xffd9a0, 3, 6); pl.position.y = 2.3; g.add(pl);
  return g;
}
