// Ein Weg zwischen Haus 1 (nördlich) und Glitzerladen (südlich) bis an den Rabenplatz.
// Länge 8 (x von -4 bis 4 um die Mitte), Breite 1,3: passt in die Lücke von 1,8.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const L = 8, B = 1.3;
  const asphalt = hilfe.oberflaeche('stein', { farbe: 0x55565c, wiederholung: 4 });
  const s = new THREE.Mesh(new THREE.BoxGeometry(L, 0.1, B), asphalt);
  s.position.y = 0.05; s.receiveShadow = true; g.add(s);
  const bord = hilfe.oberflaeche('stein', { farbe: 0xa8a39a, wiederholung: 3 });
  for (const z of [-B / 2 - 0.05, B / 2 + 0.05]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.14, 0.1), bord);
    b.position.set(0, 0.07, z); g.add(b);
  }
  const m = hilfe.material(0xf2e6b0);
  for (let i = -3; i <= 3; i += 2) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.1), m);
    st.position.set(i, 0.11, 0); g.add(st);
  }
  return g;
}
