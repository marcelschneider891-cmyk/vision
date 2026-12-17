// Der Schattenstein: ein moosiger Stein mit Schlüsselloch. Der alte Schlüssel dreht sich, und dahinter wartet eine kleine Sonne.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x7d7f80, { roughness: 1 });
  const moos = hilfe.material(0x3f5e2f, { roughness: 1 });
  const messing = hilfe.material(0xb08a3a, { metalness: 0.8, roughness: 0.35 });
  // Sockel und Körper aus übereinandergesetzten, leicht verdrehten Blöcken
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.2, 9), stein);
  sockel.position.y = 0.1; sockel.castShadow = true; sockel.receiveShadow = true; g.add(sockel);
  const korpus = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.7, 9), stein);
  korpus.position.y = 0.55; korpus.rotation.y = 0.3; korpus.castShadow = true; korpus.receiveShadow = true; g.add(korpus);
  const kappe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stein);
  kappe.position.y = 0.9; kappe.scale.set(1, 0.6, 1); kappe.castShadow = true; g.add(kappe);
  // Moos oben und unten
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399, r = 0.1 + (i % 4) * 0.08;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + (i % 3) * 0.02, 8, 6), moos);
    m.scale.y = 0.5; m.position.set(Math.cos(a) * r, 1.02 + i * 0.003 - r * 0.3, Math.sin(a) * r); g.add(m);
  }
  // Nische vorn (+z): dunkles Loch, darin eine kleine leuchtende Sonne
  const nische = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.05), hilfe.material(0x1a1a1c));
  nische.position.set(0, 0.62, 0.43); g.add(nische);
  const sonneMat = new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xffb830, emissiveIntensity: 0.6 });
  const sonne = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), sonneMat);
  sonne.position.set(0, 0.62, 0.46); g.add(sonne);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.05, 0.01), sonneMat);
    s.position.set(Math.sin(a) * 0.1, 0.62 + Math.cos(a) * 0.1, 0.462 + i * 0.0004); s.rotation.z = -a; g.add(s);
  }
  // Messingrahmen und Schlüsselloch darunter
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.02), messing);
  rahmen.position.set(0, 0.62, 0.415); g.add(rahmen);
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), messing);
  platte.rotation.x = Math.PI / 2; platte.position.set(0, 0.36, 0.43); g.add(platte);
  const loch = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.05, 0.01), hilfe.material(0x111111));
  loch.position.set(0, 0.36, 0.442); g.add(loch);
  const licht = new THREE.PointLight(0xffc860, 0.4, 3); licht.position.set(0, 0.62, 0.8); g.add(licht);
  g.userData = { sonneMat, licht };
  return g;
}
export function animieren(objekt, zeit, dt, hilfe) {
  const n = hilfe && hilfe.licht ? hilfe.licht().nacht : 0;
  const w = 0.75 + 0.25 * Math.sin(zeit * 0.8);
  objekt.userData.sonneMat.emissiveIntensity = 0.5 + n * 1.5 * w;
  objekt.userData.licht.intensity = 0.2 + n * 1.2 * w;
}
