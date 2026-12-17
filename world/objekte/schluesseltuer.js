// Das Schlüsseltürchen: eine Tür im Steinbogen, mitten im Gras, ohne Haus. Einen Spalt weit offen, dahinter warmes Licht.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.oberflaeche ? hilfe.oberflaeche('stein', { farbe: 0x8d8a82 }) : hilfe.material(0x8d8a82);
  const holz = hilfe.oberflaeche ? hilfe.oberflaeche('holz', { farbe: 0x5a3a20 }) : hilfe.material(0x5a3a20);
  const messing = hilfe.material(0xb08a3a, { metalness: 0.8, roughness: 0.35 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  // Sockel
  add(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.6), stein), 0, 0.06, 0);
  // Pfosten
  add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.9, 0.4), stein), -0.65, 1.07, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.9, 0.4), stein), 0.65, 1.07, 0);
  // Bogen: halber Torus
  const bogen = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.15, 10, 24, Math.PI), stein);
  bogen.scale.z = 2.6; add(bogen, 0, 2.02, 0);
  // Schlussstein
  add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.46), stein), 0, 2.72, 0);
  // Licht hinter der Tür
  const glut = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.95), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 0.8, roughness: 1 }));
  glut.position.set(0, 1.08, -0.1); glut.name = 'glut'; g.add(glut);
  const kerze = new THREE.PointLight(0xffc860, 0.5, 5); kerze.position.set(0, 1.2, 0.2); kerze.name = 'licht'; g.add(kerze);
  // Türblatt am Gelenk links, einen Spalt offen
  const gelenk = new THREE.Group(); gelenk.position.set(-0.5, 0, 0.05); gelenk.name = 'tuer'; g.add(gelenk);
  const blatt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.95, 0.07), holz);
  blatt.position.set(0.5, 1.08, 0); blatt.castShadow = true; gelenk.add(blatt);
  [0.4, 1.0, 1.6].forEach((y, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.012), hilfe.material(0x3b3b40, { metalness: 0.7, roughness: 0.5 }));
    b.position.set(0.5, y + 0.1, 0.04 + i * 0.001); gelenk.add(b);
  });
  const platte = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.02), messing);
  platte.position.set(0.88, 1.0, 0.05); gelenk.add(platte);
  const loch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.01), hilfe.material(0x111111));
  loch.position.set(0.88, 1.0, 0.065); gelenk.add(loch);
  gelenk.rotation.y = -0.35;
  // Tafel
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#3a2a18'; x.textAlign = 'center'; x.font = 'bold 20px serif';
  x.fillText('Kein Schloss. Nur ein Spalt.', 128, 50);
  x.font = '17px serif'; x.fillText('Dahinter ist es warm.', 128, 86);
  const tafel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.02), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.9 }));
  tafel.position.set(1.15, 0.55, 0.4); tafel.rotation.z = -0.05; g.add(tafel);
  const pfahl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), holz); pfahl.position.set(1.15, 0.28, 0.38); g.add(pfahl);
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const n = hilfe.licht().nacht;
  const t = objekt.getObjectByName('tuer'); if (t) t.rotation.y = -0.35 + Math.sin(zeit * 0.6) * 0.04;
  const gl = objekt.getObjectByName('glut'); if (gl) gl.material.emissiveIntensity = 0.5 + n * 1.2 + Math.sin(zeit * 2.1) * 0.08;
  const l = objekt.getObjectByName('licht'); if (l) l.intensity = 0.3 + n * 1.2;
}
