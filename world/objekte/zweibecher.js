// Der Zwei-Becher-Tisch: ein kleiner Steintisch zwischen Wartebank und Sonnenuhr, zwei Becher mit Dampf. Für den 21., zum Einfach-da-Sein.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.material(0x8a8c8c, { roughness: 1, flatShading: true });
  const platteM = hilfe.material(0x9a9b98, { roughness: 0.95 });
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 9), stein);
  fuss.position.y = 0.21; fuss.castShadow = true; fuss.receiveShadow = true; g.add(fuss);
  const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 14), platteM);
  platte.position.y = 0.45; platte.castShadow = true; platte.receiveShadow = true; g.add(platte);
  const dampf = [];
  const farben = [0xb4552f, 0x3f6f8f];
  [-0.16, 0.16].forEach((x, i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.1, 12), hilfe.material(farben[i], { roughness: 0.6 }));
    b.position.set(x, 0.53, 0.02 * (i ? -1 : 1)); b.castShadow = true; g.add(b);
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 10), hilfe.material(farben[i], { roughness: 0.6 }));
    henkel.position.set(x + 0.085, 0.53, b.position.z); g.add(henkel);
    const tee = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12), hilfe.material(0x4a2a14, { roughness: 0.3 }));
    tee.rotation.x = -Math.PI / 2; tee.position.set(x, 0.575, b.position.z); g.add(tee);
    for (let k = 0; k < 3; k++) {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false });
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), m);
      w.position.set(x, 0.6, b.position.z); g.add(w);
      dampf.push({ w, m, x, z: b.position.z, ph: k / 3 + i * 0.17 });
    }
  });
  g.userData = { dampf };
  return g;
}
export function animieren(objekt, zeit) {
  for (const d of objekt.userData.dampf) {
    const t = (zeit * 0.3 + d.ph) % 1;
    d.w.position.set(d.x + Math.sin(t * 6 + d.ph * 9) * 0.03, 0.6 + t * 0.35, d.z);
    const s = 0.7 + t * 1.6; d.w.scale.set(s, s, s);
    d.m.opacity = 0.3 * (1 - t);
  }
}
