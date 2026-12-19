// Der Murmelring: ein Holzbrett mit einer runden Rille. Die gefundene Glasmurmel rollt langsam im Kreis, ohne Ziel, einfach da.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x8a6035, { roughness: 0.85 });
  const dunkel = hilfe.material(0x5a3a1e, { roughness: 0.9 });
  const brett = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.08, 16), holz);
  brett.position.y = 0.04; brett.castShadow = true; brett.receiveShadow = true; g.add(brett);
  const rille = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 40), dunkel);
  rille.rotation.x = Math.PI / 2; rille.position.y = 0.085; g.add(rille);
  const mitte = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 12), hilfe.material(0x9a9b98, { roughness: 0.95, flatShading: true }));
  mitte.position.y = 0.105; mitte.castShadow = true; g.add(mitte);
  const glas = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8, emissive: 0x2a6a8a, emissiveIntensity: 0.15 });
  const murmel = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), glas);
  murmel.position.set(0.34, 0.15, 0); murmel.castShadow = true; g.add(murmel);
  const kern = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), hilfe.material(0xe8a63a, { roughness: 0.4 }));
  murmel.add(kern); kern.position.set(0.01, 0.005, 0.01);
  const licht = new THREE.PointLight(0x9fd8ee, 0, 2.5); licht.position.y = 0.3; g.add(licht);
  g.userData = { murmel, glas, licht };
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const { murmel, glas, licht } = objekt.userData;
  const a = zeit * 0.5;
  murmel.position.set(Math.cos(a) * 0.34, 0.15, Math.sin(a) * 0.34);
  murmel.rotation.set(zeit * 1.4, 0, zeit * 0.6);
  const n = hilfe && hilfe.licht ? hilfe.licht().nacht : 0;
  glas.emissiveIntensity = 0.15 + n * 0.9;
  licht.intensity = n * 0.5;
}
