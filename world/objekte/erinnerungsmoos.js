// Kiesels Erinnerungsplatz: ein Mooshügel, ein Findling und eine kleine Tafel mit der Erinnerung, die er sich gewünscht hat.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const moos = hilfe.material(0x4f7a3a, { roughness: 1 });
  const hügel = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), moos);
  hügel.scale.set(1.3, 0.3, 1.1); hügel.position.y = 0.01; hügel.receiveShadow = true; g.add(hügel);
  // kleine Moostupfen
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399, r = 0.5 + (i % 3) * 0.22;
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.13 + (i % 2) * 0.05, 8, 6), hilfe.material(0x5f8c45, { roughness: 1 }));
    t.scale.y = 0.5; t.position.set(Math.cos(a) * r, 0.1 + i * 0.004, Math.sin(a) * r * 0.85); g.add(t);
  }
  // Findling, in dem Kiesel sich wiedererkennt
  const stein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), hilfe.material(0x8a8a90, { flatShading: true, roughness: 0.9 }));
  stein.position.set(-0.45, 0.4, -0.1); stein.rotation.y = 0.6; stein.castShadow = true; g.add(stein);
  const klein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), hilfe.material(0x9a9aa0, { flatShading: true, roughness: 0.9 }));
  klein.position.set(0.0, 0.2, 0.1); klein.rotation.y = 1.2; klein.castShadow = true; g.add(klein);
  // Tafel
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, 256, 160);
  x.fillStyle = '#3a2a18'; x.font = 'bold 22px serif'; x.textAlign = 'center';
  x.fillText('Kiesel', 128, 32);
  x.font = '16px serif';
  ['Ich dachte: ein Berg,', 'aber einer zum Mitnehmen.', 'Ich dachte: er soll', 'Moos tragen können.', 'Und: er soll mich fragen.'].forEach((s, i) => x.fillText(s, 128, 62 + i * 22));
  const tex = new THREE.CanvasTexture(c);
  const pfosten = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.6, 6), hilfe.material(0x4a3220, { roughness: 1 }));
  pfosten.position.set(0.5, 0.3, 0.35); g.add(pfosten);
  const tafel = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.03), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  tafel.position.set(0.5, 0.68, 0.37); tafel.rotation.set(-0.15, -0.3, 0); g.add(tafel);
  // ein Glühwürmchen-Licht, das nachts leuchtet
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), hilfe.material(0xfff0a0, { emissive: 0xffe070, emissiveIntensity: 0 }));
  l.name = 'glut'; l.position.set(0.1, 0.7, 0); g.add(l);
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const l = objekt.getObjectByName('glut');
  if (!l) return;
  const n = hilfe.licht().nacht;
  l.material.emissiveIntensity = n * (1.5 + Math.sin(zeit * 0.8));
  l.position.y = 0.75 + Math.sin(zeit * 0.6) * 0.06;
  l.position.x = 0.1 + Math.cos(zeit * 0.4) * 0.25;
}
