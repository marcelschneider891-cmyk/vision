// Zimts Körbchen: geflochtener Rand, rote Decke, ein kleines Herz-Kissen und eine Wollmaus.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const weide = hilfe.material(0xb98a4e, { roughness: 1 });
  // Korbrand aus Ringen (geflochten wirkt es durch versetzte Wülste)
  for (let i = 0; i < 4; i++) {
    const r = 0.62 + i * 0.04;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 28), weide);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.1 + i * 0.1; g.add(ring);
  }
  const boden = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.58, 0.1, 24), weide);
  boden.position.y = 0.06; boden.castShadow = true; g.add(boden);
  const decke = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), hilfe.material(0xb83b3b, { roughness: 1 }));
  decke.position.y = 0.17; g.add(decke);
  const kissen = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), hilfe.material(0xf1e3c8, { roughness: 1 }));
  kissen.scale.set(1, 0.4, 1); kissen.position.set(0.12, 0.26, -0.05); g.add(kissen);
  const maus = new THREE.Group(); maus.name = 'maus';
  const wolle = hilfe.material(0x9aa5b1, { roughness: 1 });
  const koerper = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), wolle);
  koerper.scale.set(1.4, 0.9, 1); maus.add(koerper);
  const schwanz = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 5), wolle);
  schwanz.rotation.z = Math.PI / 2; schwanz.position.x = -0.2; maus.add(schwanz);
  maus.position.set(1.0, 0.09, 0.35); g.add(maus);
  return g;
}

export function animieren(objekt, zeit) {
  const m = objekt.getObjectByName('maus');
  if (m) m.rotation.y = Math.sin(zeit * 0.4) * 0.5;
}
