// Ein kleiner Kratzbaum für die Katze: Sisalstamm, zwei Plattformen, ein Körbchen oben.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const filz = hilfe.material(0xa89478, { roughness: 1 });
  const sisal = hilfe.material(0xc9a96b, { roughness: 1 });
  const kissen = hilfe.material(0xb54a3c, { roughness: 1 });
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.9), filz);
  sockel.position.y = 0.04;
  g.add(sockel);
  const stamm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 14), sisal);
  stamm.position.y = 0.08 + 0.65;
  g.add(stamm);
  for (let i = 0; i < 12; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.008, 5, 16), hilfe.material(0x8a6f3c, { roughness: 1 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2 + i * 0.1;
    g.add(ring);
  }
  const platte = (y, r) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 20), filz);
    p.position.y = y;
    g.add(p);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.03, 20), kissen);
    k.position.y = y + 0.04;
    g.add(k);
  };
  platte(0.7, 0.3);
  platte(1.42, 0.36);
  // Spielball an der Schnur
  const schnur = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), hilfe.material(0x333333));
  schnur.position.set(0.22, 0.52, 0);
  g.add(schnur);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), hilfe.material(0xe0b030, { roughness: 0.6 }));
  ball.position.set(0.22, 0.34, 0);
  ball.name = 'ball';
  g.add(ball);
  return g;
}
export function animieren(objekt, zeit) {
  const b = objekt.getObjectByName('ball');
  if (b) b.position.x = 0.22 + Math.sin(zeit * 1.5) * 0.015;
}
