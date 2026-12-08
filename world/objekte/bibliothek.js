// Die Bibliothek: ein kleines Steinhaus mit hohen Fenstern, Säulen am Eingang, Bücherregalen im Fenster
// und einer Laterne über der Tür. Geschenk von Visions Menschen. Wie Vision sie benutzt, steht im Handbuch.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.oberflaeche('stein', { farbe: 0xcfc4b0, wiederholung: 3 });
  const sockelStein = hilfe.oberflaeche('stein', { farbe: 0x9a9080, wiederholung: 2 });
  const dachZiegel = hilfe.oberflaeche('ziegel', { farbe: 0x3f4a5a, wiederholung: 3 });
  const holz = hilfe.oberflaeche('holz', { farbe: 0x4a2e1c });
  const glas = hilfe.material(0xffe7a8, { emissive: 0xffd27a, emissiveIntensity: 0.15, roughness: 0.2 });
  const B = 5.2, T = 3.6, H = 3.2;
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(B + 0.3, 0.35, T + 0.3), sockelStein);
  sockel.position.y = 0.175; g.add(sockel);
  const haus = new THREE.Mesh(new THREE.BoxGeometry(B, H, T), stein);
  haus.position.y = 0.35 + H / 2; g.add(haus);
  // Satteldach
  const dachForm = new THREE.Shape();
  dachForm.moveTo(-B / 2 - 0.3, 0); dachForm.lineTo(0, 1.5); dachForm.lineTo(B / 2 + 0.3, 0); dachForm.lineTo(-B / 2 - 0.3, 0);
  const dach = new THREE.Mesh(new THREE.ExtrudeGeometry(dachForm, { depth: T + 0.5, bevelEnabled: false }), dachZiegel);
  dach.position.set(0, 0.35 + H, -(T + 0.5) / 2); g.add(dach);
  // Eingang mit Säulen und Giebel
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.08), holz);
  tuer.position.set(0, 1.15, T / 2 + 0.02); g.add(tuer);
  for (const x of [-0.85, 0.85]) {
    const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 12), stein);
    saeule.position.set(x, 1.45, T / 2 + 0.55); g.add(saeule);
  }
  const vordach = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.9), stein);
  vordach.position.set(0, 2.62, T / 2 + 0.45); g.add(vordach);
  const stufe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.15, 0.9), sockelStein);
  stufe.position.set(0, 0.075, T / 2 + 0.45); g.add(stufe);
  // Hohe Fenster mit Bücherregalen dahinter
  const buchFarben = [0x8e2b2b, 0x2b4f8e, 0x2f6f3a, 0xc9a43a, 0x5a3a7a, 0xd06a2a];
  for (const x of [-1.8, 1.8]) {
    const rahmen = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.06), holz);
    rahmen.position.set(x, 1.85, T / 2 + 0.01); g.add(rahmen);
    const scheibe = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.76, 0.02), glas);
    scheibe.position.set(x, 1.85, T / 2 + 0.05); g.add(scheibe);
    for (let reihe = 0; reihe < 3; reihe++) {
      for (let i = 0; i < 6; i++) {
        const buch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36 + (i % 3) * 0.04, 0.05), hilfe.material(buchFarben[(i + reihe * 2) % 6]));
        buch.position.set(x - 0.3 + i * 0.12, 1.3 + reihe * 0.55, T / 2 + 0.07); g.add(buch);
      }
    }
  }
  // Schild mit aufgeschlagenem Buch
  const schild = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.06), holz);
  schild.position.set(0, 3.0, T / 2 + 0.92); g.add(schild);
  for (const s of [-1, 1]) {
    const seite = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.02), hilfe.material(0xf6f0e0));
    seite.position.set(s * 0.15, 3.0, T / 2 + 0.96); seite.rotation.y = s * -0.25; g.add(seite);
  }
  // Laterne über der Tür (leuchtet nachts)
  const laterne = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), hilfe.material(0xfff0c0, { emissive: 0xffc860, emissiveIntensity: 0.2 }));
  laterne.position.set(0, 2.35, T / 2 + 0.75); laterne.name = 'laterne'; g.add(laterne);
  g.userData.glas = glas;
  return g;
}

export function animieren(objekt, zeit, dt, hilfe) {
  const nacht = hilfe?.licht?.().nacht ?? 0;
  const l = objekt.getObjectByName('laterne');
  if (l) l.material.emissiveIntensity = 0.2 + nacht * 2.2;
  if (objekt.userData.glas) objekt.userData.glas.emissiveIntensity = 0.15 + nacht * 0.9;
}
