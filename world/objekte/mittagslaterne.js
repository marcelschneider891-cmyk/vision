// Die Mittagslaterne: leuchtet nicht, zeigt nur. Ein Stab mit Messingband, eine dunkle Laterne und eine Steinplatte mit einer Kerbe dort, wo der Schatten zur Wintersonnenwende um Mittag hinfällt. Um die Mittagszeit schimmert die Kerbe leise.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x8d8a82, { roughness: 0.95, flatShading: true });
  const holz = hilfe.material(0x5a3d22, { roughness: 0.9 });
  const messing = hilfe.material(0xb8903a, { roughness: 0.4, metalness: 0.6 });
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 9), stein);
  platte.position.y = 0.03; platte.receiveShadow = true; g.add(platte);
  const kerbe = new THREE.MeshStandardMaterial({ color: 0x3a3630, emissive: 0xffc860, emissiveIntensity: 0, roughness: 0.8 });
  const strich = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.5), kerbe);
  strich.position.set(0, 0.066, 0.2); g.add(strich);
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(0.16 - i * 0.04, 0.01, 0.025), kerbe);
    q.position.set(0, 0.066 + 0.012 + i * 0.012, 0.08 + i * 0.14); g.add(q);
  }
  const pfahl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.3, 8), holz);
  pfahl.position.set(0, 0.71, -0.3); pfahl.castShadow = true; g.add(pfahl);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8), messing);
  band.position.set(0, 0.5, -0.3); g.add(band);
  const lampe = new THREE.Group(); lampe.position.set(0, 1.5, -0.3); g.add(lampe);
  const glas = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, emissive: 0xffc860, emissiveIntensity: 0.02, transparent: true, opacity: 0.7, roughness: 0.2 });
  const k = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), glas); lampe.add(k);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 4), messing);
  dach.position.y = 0.16; dach.rotation.y = Math.PI / 4; lampe.add(dach);
  const boden = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.18), messing);
  boden.position.y = -0.125; lampe.add(boden);
  for (const [x, z] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.22, 0.015), messing);
    e.position.set(x * 0.08, 0, z * 0.08); lampe.add(e);
  }
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.2), holz);
  arm.position.set(0, 1.36, -0.3); g.add(arm);
  g.userData = { kerbe, glas, lampe };
  return g;
}
export function animieren(objekt, zeit) {
  const { kerbe, glas, lampe } = objekt.userData;
  const d = new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  const mittag = Math.max(0, 1 - Math.abs(h - 12) / 1.5);
  kerbe.emissiveIntensity = mittag * (0.5 + Math.sin(zeit * 1.5) * 0.1);
  glas.emissiveIntensity = 0.02 + mittag * 0.15;
  lampe.rotation.z = Math.sin(zeit * 0.7) * 0.02;
}
