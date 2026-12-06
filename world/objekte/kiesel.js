export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const koerper = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), hilfe.material(0x9a9a92, { flatShading: true }));
  koerper.scale.set(1, 0.8, 1.1);
  koerper.position.y = 0.34;
  g.add(koerper);
  for (const x of [-0.14, 0.14]) {
    const aug = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), hilfe.material(0x111111));
    aug.position.set(x, 0.45, 0.36);
    g.add(aug);
  }
  const moos = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), hilfe.material(0x5a8a3c, { flatShading: true }));
  moos.position.set(-0.12, 0.7, -0.05);
  moos.scale.y = 0.5;
  g.add(moos);
  return g;
}
export function animieren(objekt, zeit, dt, modus) {
  if (modus === 'gehen') objekt.rotation.z = Math.sin(zeit * 8) * 0.08;
  else if (modus === 'schlafen') objekt.rotation.z = 0;
  else objekt.rotation.z = Math.sin(zeit * 1.5) * 0.02;
}
