// Die Wartebank: eine breite Steinbank mit Holzsitz, für zwei, die zusammen einem Schatten zusehen.
// Vorderseite zeigt nach +z (wird gedreht, damit sie zur Sonnenuhr schaut).
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x8d8d92, { flatShading: true, roughness: 0.95 });
  const holz = hilfe.oberflaeche ? hilfe.oberflaeche('holz', { farbe: 0x8a5a30 }) : hilfe.material(0x8a5a30);
  [-0.8, 0.8].forEach((x, i) => {
    const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.55), stein);
    fuss.position.set(x, 0.21 + i * 0.002, 0); fuss.castShadow = true; g.add(fuss);
    const kappe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.6), stein);
    kappe.position.set(x, 0.445, 0); g.add(kappe);
  });
  // Sitzbretter, minimal versetzt gegen Flackern
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.16), holz);
    b.position.set(0, 0.5 + i * 0.004, -0.19 + i * 0.19); b.castShadow = true; g.add(b);
  }
  // Lehne
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.04), holz);
    b.position.set(0, 0.78 + i * 0.17, -0.3 - i * 0.003); g.add(b);
  }
  [-0.8, 0.8].forEach(x => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.07), stein);
    p.position.set(x, 0.75, -0.3); g.add(p);
  });
  // eine kleine Mulde im Schnee der Wartenden: ein Kissen
  const kissen = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), hilfe.material(0xb04a4a, { roughness: 1 }));
  kissen.scale.set(1, 0.4, 1); kissen.position.set(-0.4, 0.58, 0.02); g.add(kissen);
  return g;
}
