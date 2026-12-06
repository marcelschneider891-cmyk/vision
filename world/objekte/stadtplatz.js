export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.12, 32), hilfe.material(0x9a8f80, { flatShading: true }));
  platte.position.y = 0.06; g.add(platte);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.5, 24), hilfe.material(0x7d7a78, { flatShading: true }));
  ring.position.y = 0.35; g.add(ring);
  const wasser = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 24), hilfe.material(0x4fa8ff, { emissive: 0x2a6acc, emissiveIntensity: 0.5 }));
  wasser.position.y = 0.54; g.add(wasser);
  const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.3, 8), hilfe.material(0x7d7a78));
  saeule.position.y = 1.1; g.add(saeule);
  const kugel = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 0.8 }));
  kugel.name = 'kugel'; kugel.position.y = 2; g.add(kugel);
  const pl = new THREE.PointLight(0xffd9a0, 5, 9); pl.position.y = 2.2; g.add(pl);
  return g;
}
export function animieren(objekt, zeit) {
  const k = objekt.getObjectByName('kugel');
  if (k) { k.rotation.y = zeit; k.position.y = 2 + Math.sin(zeit * 1.5) * 0.08; }
}
