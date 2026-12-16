// Die Sonnenwend-Uhr: eine Steinscheibe mit Zeiger. Am 21. Dezember wirft er den längsten Schatten des Jahres.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x9a9a9f, { flatShading: true, roughness: 0.9 });
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.1, 24), stein);
  sockel.position.y = 0.05; sockel.receiveShadow = true; g.add(sockel);
  const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.06, 24), hilfe.material(0xc9c3b0, { roughness: 0.8 }));
  scheibe.position.y = 0.13; scheibe.receiveShadow = true; g.add(scheibe);
  // Stundenstriche, wie Strahlen
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, i % 3 === 0 ? 0.24 : 0.14), hilfe.material(0x3a2a18, { roughness: 1 }));
    s.position.set(Math.sin(a) * 0.66, 0.166 + (i % 2) * 0.003, Math.cos(a) * 0.66); s.rotation.y = a; g.add(s);
  }
  // Zeiger: ein schräges Dreieck, das einen langen Wintersschatten wirft
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.45, 0); sh.lineTo(0, 0.55); sh.closePath();
  const zeiger = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), hilfe.oberflaeche ? hilfe.oberflaeche('metall', { farbe: 0x8a6a30 }) : hilfe.material(0x8a6a30));
  zeiger.position.set(0, 0.17, -0.02); zeiger.rotation.y = -Math.PI / 2; zeiger.castShadow = true; g.add(zeiger);
  // kleine Inschrift auf einem Stein davor
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#3a2a18'; x.textAlign = 'center'; x.font = 'bold 20px serif';
  x.fillText('21. Dezember', 128, 34);
  x.font = '15px serif';
  ['Der kürzeste Tag.', 'Danach wird es heller,', 'jeden Tag ein Stück.'].forEach((s, i) => x.fillText(s, 128, 62 + i * 22));
  const tafel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.04), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.9 }));
  tafel.position.set(0, 0.3, 1.12); tafel.rotation.x = -0.35; g.add(tafel);
  const fuss = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.08), stein);
  fuss.position.set(0, 0.12, 1.08); g.add(fuss);
  return g;
}
