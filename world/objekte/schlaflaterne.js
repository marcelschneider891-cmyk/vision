// Schlaflaterne: Holzpfahl mit Haken, darin eine warme Laterne, die abends sanft atmet. Neben Zimts Körbchen.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x6b4a2b, { roughness: 0.85 });
  const eisen = hilfe.material(0x2b2b2e, { roughness: 0.5, metalness: 0.6 });
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 14), holz);
  fuss.position.y = 0.05; fuss.castShadow = true; g.add(fuss);
  const pfahl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.7, 10), holz);
  pfahl.position.y = 0.95; pfahl.castShadow = true; g.add(pfahl);
  // Arm nach +x
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), holz);
  arm.rotation.z = Math.PI / 2; arm.position.set(0.27, 1.75, 0); g.add(arm);
  const strebe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), holz);
  strebe.rotation.z = -Math.PI / 4; strebe.position.set(0.16, 1.55, 0); g.add(strebe);
  // Laterne (Gelenk: pendelt)
  const pendel = new THREE.Group(); pendel.position.set(0.55, 1.75, 0); g.add(pendel);
  const kette = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), eisen);
  kette.position.y = -0.09; pendel.add(kette);
  const kappe = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 6), eisen);
  kappe.position.y = -0.24; pendel.add(kappe);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa84a, emissiveIntensity: 0.8, transparent: true, opacity: 0.92 });
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 6), mat);
  glas.position.y = -0.43; pendel.add(glas);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.28, 0.014), eisen);
    st.position.set(Math.cos(a) * 0.115, -0.43, Math.sin(a) * 0.115); pendel.add(st);
  }
  const boden = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.04, 6), eisen);
  boden.position.y = -0.58; pendel.add(boden);
  const licht = new THREE.PointLight(0xffa850, 0.5, 4.5);
  licht.position.y = -0.43; pendel.add(licht);
  // Sterne als kleine Anhänger am Arm
  const stern = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb030, emissiveIntensity: 0.6 });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), stern);
    s.position.set(0.12 + i * 0.16, 1.66 - (i % 2) * 0.05, 0.02 + i * 0.001); g.add(s);
  }
  g.userData = { pendel, mat, licht };
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const n = hilfe && hilfe.licht ? hilfe.licht().nacht : 0;
  const u = objekt.userData;
  const atem = 0.5 + 0.5 * Math.sin(zeit * 0.9);
  u.pendel.rotation.z = Math.sin(zeit * 0.7) * 0.05;
  u.mat.emissiveIntensity = 0.6 + n * (1.0 + 0.6 * atem);
  u.licht.intensity = 0.3 + n * (0.8 + 0.4 * atem);
}
