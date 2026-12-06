export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), hilfe.oberflaeche('holz', { farbe: 0x5a3b22 }));
  stamm.position.y = 1.1;
  g.add(stamm);
  const blatt = hilfe.material(0x4f7f3a, { flatShading: true });
  [[0, 2.9, 0, 1.3], [0.6, 2.5, 0.2, 0.9], [-0.5, 2.6, -0.3, 0.95]].forEach(([x, y, z, r]) => {
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), blatt);
    k.position.set(x, y, z);
    g.add(k);
  });
  return g;
}
