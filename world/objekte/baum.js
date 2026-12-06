export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const rinde = hilfe.oberflaeche('holz', { farbe: 0x4a3322 });
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.4, 10), rinde);
  stamm.position.y = 1.2; stamm.castShadow = true; g.add(stamm);
  for (const [a, h, l] of [[0.6, 1.9, 1.0], [-2.2, 2.2, 0.9], [2.4, 1.6, 0.8]]) { // Äste
    const ast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, l, 6), rinde);
    ast.position.set(Math.cos(a) * 0.35, h, Math.sin(a) * 0.35);
    ast.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); g.add(ast);
  }
  for (const [x, y, z, r, f] of [[0, 3.2, 0, 1.4, 0x4f7f3a], [0.8, 2.8, 0.3, 1.0, 0x5a8c3f], [-0.7, 2.9, -0.4, 1.05, 0x44703a], [0.1, 3.9, -0.1, 0.9, 0x5f9444], [-0.3, 3.0, 0.8, 0.8, 0x4a7a38]]) {
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hilfe.oberflaeche('blatt', { farbe: f, wiederholung: 2 }));
    k.position.set(x, y, z); k.scale.y = 0.85; k.castShadow = true; g.add(k);
  }
  for (const [x, z] of [[0.3, 0.2], [-0.3, 0.2], [0, -0.35]]) { // Wurzelansätze
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 5), rinde);
    w.position.set(x, 0.3, z); w.rotation.set(z * 1.5, 0, -x * 1.5); g.add(w);
  }
  return g;
}
