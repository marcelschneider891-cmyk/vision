export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const zweig = hilfe.material(0x5a3d26, { flatShading: true });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 0.9 + (i % 3) * 0.08;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5), zweig);
    s.position.set(Math.cos(a) * r, 0.12 + (i % 2) * 0.1 + (i % 7) * 0.012, Math.sin(a) * r);
    s.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2 + (i % 4) * 0.15);
    s.rotation.order = "YXZ";
    s.rotation.y = -a + Math.PI / 2;
    s.rotation.x = Math.PI / 2;
    g.add(s);
  }
  const glanz = [0x2a7fff, 0xffd34d, 0xc0c0d0, 0xff5fa2, 0x4dffd0];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.1 + (i % 4) * 0.17;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 + (i % 3) * 0.03, 0),
      hilfe.material(glanz[i % 5], { flatShading: true, emissive: glanz[i % 5], emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.3 }));
    m.position.set(Math.cos(a) * r, 0.18 + i * 0.007, Math.sin(a) * r);
    m.name = "g" + i;
    g.add(m);
  }
  return g;
}
export function animieren(objekt, zeit) {
  for (let i = 0; i < 9; i++) {
    const m = objekt.getObjectByName("g" + i);
    if (m) { m.rotation.y = zeit * (0.5 + i * 0.1); m.position.y = 0.18 + i * 0.007 + Math.abs(Math.sin(zeit * 1.5 + i)) * 0.03; }
  }
}
