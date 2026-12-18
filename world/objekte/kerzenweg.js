// Der Kerzenweg: fünf kleine Windlichter, die den Weg zur Sonnenuhr zeigen. Am 21. brennen sie als Gruß an den kürzesten Tag.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x7d7f80, { roughness: 1 });
  const eisen = hilfe.material(0x34363a, { metalness: 0.6, roughness: 0.5 });
  const xs = [-5.0, -4.2, -2.6, -1.8, -1.0];
  const flammen = [];
  xs.forEach((x, i) => {
    const l = new THREE.Group();
    const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 8), stein);
    sockel.position.y = 0.04; sockel.castShadow = true; sockel.receiveShadow = true; l.add(sockel);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.02), eisen);
      s.position.set(Math.cos(a) * 0.1, 0.22, Math.sin(a) * 0.1); l.add(s);
    }
    const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, roughness: 0.1 }));
    glas.position.y = 0.22; l.add(glas);
    const kerze = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), hilfe.material(0xf1e6c8, { roughness: 0.9 }));
    kerze.position.y = 0.16; l.add(kerze);
    const fm = new THREE.MeshStandardMaterial({ color: 0xffc766, emissive: 0xffa630, emissiveIntensity: 0.5 });
    const flamme = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), fm);
    flamme.scale.set(1, 1.6, 1); flamme.position.y = 0.26; l.add(flamme);
    const deckel = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.08, 8), eisen);
    deckel.position.y = 0.39; deckel.castShadow = true; l.add(deckel);
    const lt = new THREE.PointLight(0xffb050, 0, 2.2); lt.position.y = 0.26; l.add(lt);
    l.position.set(x, 0, 5.1 + (i % 2) * 0.06);
    g.add(l);
    flammen.push({ fm, lt, ph: i * 1.7 });
  });
  g.userData = { flammen };
  return g;
}
export function animieren(objekt, zeit, dt) {
  for (const f of objekt.userData.flammen) {
    const fl = 0.8 + 0.2 * Math.sin(zeit * 7 + f.ph) * Math.sin(zeit * 3.1 + f.ph * 2);
    f.fm.emissiveIntensity = 1.2 * fl;
    f.lt.intensity = 0.6 * fl;
  }
}
