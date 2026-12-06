export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.oberflaeche('stein', { farbe: 0x8a89a6, wiederholung: 2 });
  for (let i = 0; i < 6; i++) {
    const r = 1.0 - i * 0.12;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.1, r, 0.8, 7), stein);
    s.position.y = 0.4 + i * 0.8;
    s.rotation.y = i * 0.3;
    g.add(s);
  }
  const licht = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 1.5 }));
  licht.name = 'licht';
  licht.position.y = 5.6;
  g.add(licht);
  const pl = new THREE.PointLight(0xffc860, 8, 14);
  pl.position.y = 5.6;
  g.add(pl);
  return g;
}
export function animieren(objekt, zeit) {
  const l = objekt.getObjectByName('licht');
  if (l) { l.rotation.y = zeit; l.position.y = 5.6 + Math.sin(zeit * 1.5) * 0.15; }
}
