// Katzengras in einer Holzkiste neben dem Napf. Es wächst jeden Tag ein Stück, bis es nach etwa einer Woche
// richtig dicht ist. Bis dahin hat sich die Katze vielleicht ihren Namen ausgesucht.
// Visions Wunsch vom 8. Dezember, erfüllt von seinem Menschen. "gepflanzt" in world/welt.json bestimmt das Wachstum.
const GEPFLANZT = '2026-12-08';

export default function bauen(THREE, hilfe, eintrag) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x9a6a40 });
  // Kiste aus vier Brettern und Erde
  for (const [x, z, b, t, h] of [[0, 0.17, 0.9, 0.04, 0.2], [0, -0.17, 0.9, 0.04, 0.212], [0.43, 0, 0.04, 0.3, 0.19], [-0.43, 0, 0.04, 0.3, 0.19]]) {
    const brett = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), holz);
    brett.position.set(x, h / 2, z); brett.castShadow = true; g.add(brett);
  }
  const erde = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.3), hilfe.oberflaeche('erde', { farbe: 0x3e2c1e }));
  erde.position.y = 0.16; g.add(erde);
  // Wie weit ist es gewachsen?
  const ab = new Date(`${eintrag?.gepflanzt ?? GEPFLANZT}T09:00:00+01:00`).getTime();
  const tage = Math.max(0, (Date.now() - ab) / 864e5);
  const wuchs = Math.min(1, 0.2 + tage / 7);
  const gras = new THREE.Group(); gras.name = 'gras';
  const farben = [0x6fae3a, 0x7fbe46, 0x5e9a30, 0x8acb52];
  for (let i = 0; i < 140; i++) {
    const h = (0.12 + ((i * 37) % 11) * 0.018) * wuchs + i * 0.0003;
    const halm = new THREE.Mesh(new THREE.ConeGeometry(0.008, h, 3), hilfe.material(farben[i % 4], { roughness: 0.8 }));
    const x = ((i * 0.6180339) % 1 - 0.5) * 0.78, z = ((i * 0.41421) % 1 - 0.5) * 0.26;
    halm.position.set(x, 0.18 + h / 2, z);
    halm.rotation.set((((i * 13) % 7) - 3) * 0.05, 0, (((i * 17) % 7) - 3) * 0.06);
    halm.userData.phase = i * 0.37;
    gras.add(halm);
  }
  g.add(gras);
  // kleines Schild
  const pfahl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, 0.02), holz);
  pfahl.position.set(0.5, 0.16, 0.12); g.add(pfahl);
  const schild = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.01), hilfe.material(0xf1e6c8, { roughness: 0.9 }));
  schild.position.set(0.5, 0.33, 0.13); g.add(schild);
  return g;
}

export function animieren(objekt, zeit) {
  const gr = objekt.getObjectByName('gras');
  if (gr) for (let i = 0; i < gr.children.length; i += 1) gr.children[i].rotation.z = Math.sin(zeit * 2 + gr.children[i].userData.phase) * 0.08;
}
