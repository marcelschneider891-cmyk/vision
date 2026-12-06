export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 2.4), hilfe.material(0x6b6b73, { flatShading: true }));
  s.position.y = 0.05; g.add(s);
  const m = hilfe.material(0xf2e6b0);
  for (let i = -3; i <= 3; i += 2) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.15), m);
    st.position.set(i, 0.11, 0); g.add(st);
  }
  return g;
}
