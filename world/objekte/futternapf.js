// Der Futternapf der Katze, mit Wassernapf daneben. Gehört zum Geschenk von Visions Menschen.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const keramik = hilfe.material(0x3f7fbf, { roughness: 0.35 });
  const innen = hilfe.material(0xf2efe8, { roughness: 0.4 });
  for (const [x, inhalt] of [[-0.16, 'futter'], [0.16, 'wasser']]) {
    const h = inhalt === 'wasser' ? 0.04 : 0.05;
    const napf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, h, 20), keramik);
    napf.position.set(x, h / 2, 0);
    g.add(napf);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 20), innen);
    rand.rotation.x = Math.PI / 2;
    rand.position.set(x, inhalt === 'wasser' ? 0.055 : 0.07, 0);
    g.add(rand);
    const fuellung = inhalt === 'wasser'
      ? new THREE.Mesh(new THREE.CircleGeometry(0.105, 20), hilfe.oberflaeche('wasser', { farbe: 0x7fb6d9 }))
      : new THREE.Mesh(new THREE.CircleGeometry(0.105, 20), hilfe.material(0x8a5a2e, { roughness: 1 }));
    fuellung.rotation.x = -Math.PI / 2;
    fuellung.position.set(x, inhalt === 'wasser' ? 0.045 : 0.062, 0);
    g.add(fuellung);
    if (inhalt === 'futter') {
      for (let i = 0; i < 9; i++) {
        const brocken = new THREE.Mesh(new THREE.DodecahedronGeometry(0.018, 0), hilfe.material(0x7a4a22, { flatShading: true }));
        brocken.position.set(x + Math.cos(i * 2.4) * 0.05 * (i % 3), 0.07 + i * 0.006, Math.sin(i * 2.4) * 0.05 * (i % 3));
        g.add(brocken);
      }
    }
  }
  // kleine Matte darunter
  const matte = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.01, 0.34), hilfe.material(0xb54a3c, { roughness: 1 }));
  matte.position.y = 0.005;
  g.add(matte);
  return g;
}
