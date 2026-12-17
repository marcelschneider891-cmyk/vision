// Die Schlüsseltruhe: eine kleine Truhe mit Schloss. Der alte Schlüssel aus der Tasche liegt obenauf und passt noch nicht.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche ? hilfe.oberflaeche('holz', { farbe: 0x6b4423 }) : hilfe.material(0x6b4423);
  const eisen = hilfe.material(0x3b3b40, { metalness: 0.7, roughness: 0.5 });
  const messing = hilfe.material(0xb08a3a, { metalness: 0.8, roughness: 0.35 });
  // Korpus
  const korpus = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.55), holz);
  korpus.position.y = 0.2; korpus.castShadow = true; korpus.receiveShadow = true; g.add(korpus);
  // gewölbter Deckel: halber Zylinder entlang x
  const deckel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 20, 1, false, 0, Math.PI), holz);
  deckel.rotation.z = Math.PI / 2; deckel.rotation.y = Math.PI / 2;
  deckel.scale.set(1, 1, 1);
  deckel.position.y = 0.402; deckel.castShadow = true; g.add(deckel);
  // Eisenbänder (um Korpus und Deckel)
  [-0.3, 0.3].forEach((x, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.572), eisen);
    b.position.set(x, 0.2, 0); g.add(b);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2905, 0.2905, 0.07, 20, 1, false, 0, Math.PI), eisen);
    r.rotation.z = Math.PI / 2; r.rotation.y = Math.PI / 2; r.position.set(x, 0.406, 0); g.add(r);
  });
  // Schloss vorn (+z)
  const platte = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.03), messing);
  platte.position.set(0, 0.36, 0.285); g.add(platte);
  const loch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.01), hilfe.material(0x111111));
  loch.position.set(0, 0.36, 0.304); g.add(loch);
  // Füße
  [[-0.4, -0.23], [0.4, -0.23], [-0.4, 0.23], [0.4, 0.23]].forEach(([x, z]) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), eisen);
    f.position.set(x, 0.02, z); g.add(f);
  });
  // der alte Schlüssel auf dem Deckel
  const schl = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16), messing);
  ring.position.x = -0.1; schl.add(ring);
  const schaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8), messing);
  schaft.rotation.z = Math.PI / 2; schaft.position.x = 0.04; schl.add(schaft);
  [0.11, 0.14].forEach(x => { const z = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.015), messing); z.position.set(x, -0.03, 0); schl.add(z); });
  schl.rotation.x = Math.PI / 2; schl.rotation.y = 0.5;
  schl.position.set(0.05, 0.71, 0.05); g.add(schl);
  // Anhänger-Tafel am Schloss
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#3a2a18'; x.textAlign = 'center'; x.font = 'bold 22px serif';
  x.fillText('Passt noch nicht.', 128, 48);
  x.font = '18px serif'; x.fillText('Aber ich suche weiter.', 128, 84);
  const tafel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.015), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.9 }));
  tafel.position.set(0.3, 0.2, 0.34); tafel.rotation.z = 0.08; g.add(tafel);
  return g;
}
