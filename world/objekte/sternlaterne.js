// Die Sternlaterne: ein Papierstern an einem Pfahl. Sie dreht sich langsam und leuchtet nachts warm, als Gruß an den kürzesten Tag.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x6b4a2a, { roughness: 0.9 });
  const pfahl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.6, 8), holz);
  pfahl.position.y = 0.8; pfahl.castShadow = true; g.add(pfahl);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.03), holz);
  arm.position.set(0.2, 1.55, 0); g.add(arm);
  const stern = new THREE.Group(); stern.position.set(0.4, 1.3, 0); g.add(stern);
  const papier = new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffb84a, emissiveIntensity: 0.2, roughness: 0.8, flatShading: true });
  const kern = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), papier); stern.add(kern);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), papier);
    const d = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][i];
    s.position.set(d[0]*0.18, d[1]*0.18, d[2]*0.18);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(...d));
    stern.add(s);
  }
  const licht = new THREE.PointLight(0xffb84a, 0, 3); licht.position.set(0.4, 1.3, 0); g.add(licht);
  g.userData = { stern, papier, licht };
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const { stern, papier, licht } = objekt.userData;
  stern.rotation.y = zeit * 0.4;
  stern.position.y = 1.3 + Math.sin(zeit * 0.8) * 0.02;
  const n = hilfe && hilfe.licht ? hilfe.licht().nacht : 0;
  papier.emissiveIntensity = 0.2 + n * 1.0;
  licht.intensity = n * 0.8;
}
