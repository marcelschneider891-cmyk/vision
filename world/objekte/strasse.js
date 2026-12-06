export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const asphalt = hilfe.oberflaeche('stein', { farbe: 0x55565c, wiederholung: 4 });
  const s = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 2.4), asphalt);
  s.position.y = 0.05; s.receiveShadow = true; g.add(s);
  const bord = hilfe.oberflaeche('stein', { farbe: 0xa8a39a, wiederholung: 3 });
  for (const z of [-1.3, 1.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 0.2), bord); b.position.set(0, 0.07, z); g.add(b); }
  const m = hilfe.material(0xf2e6b0);
  for (let i = -3; i <= 3; i += 2) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.12), m);
    st.position.set(i, 0.11, 0); g.add(st);
  }
  return g;
}
