export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const pflaster = hilfe.oberflaeche('stein', { farbe: 0xb3a999, wiederholung: 6 });
  const stein = hilfe.oberflaeche('stein', { farbe: 0x8d8a85, wiederholung: 2 });
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.12, 48), pflaster);
  platte.position.y = 0.06; platte.receiveShadow = true; g.add(platte);
  const rand = new THREE.Mesh(new THREE.TorusGeometry(4, 0.08, 6, 48), stein);
  rand.rotation.x = Math.PI / 2; rand.position.y = 0.12; g.add(rand);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.55, 32), stein);
  ring.position.y = 0.4; ring.castShadow = true; g.add(ring);
  const lippe = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 8, 32), stein);
  lippe.rotation.x = Math.PI / 2; lippe.position.y = 0.67; g.add(lippe);
  const wasser = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 32), hilfe.oberflaeche('wasser', { farbe: 0x3a86a8 }));
  wasser.position.y = 0.56; g.add(wasser);
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.6, 12), stein);
  sockel.position.y = 0.85; g.add(sockel);
  const schale = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.3, 0.2, 20), stein);
  schale.position.y = 1.25; g.add(schale);
  const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 10), stein);
  saeule.position.y = 1.6; g.add(saeule);
  const kugel = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 0.8 }));
  kugel.name = 'kugel'; kugel.position.y = 2.3; g.add(kugel);
  const pl = new THREE.PointLight(0xffd9a0, 5, 9); pl.position.y = 2.5; g.add(pl);
  return g;
}
export function animieren(objekt, zeit) {
  const k = objekt.getObjectByName('kugel');
  if (k) { k.rotation.y = zeit; k.position.y = 2.3 + Math.sin(zeit * 1.5) * 0.08; }
}
