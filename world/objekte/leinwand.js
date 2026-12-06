export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const B = 5.9, H = 5.0, Y = 3.4;
  const holz = hilfe.material(0x4a3524, { flatShading: true });
  for (const x of [-2.2, 2.2]) {
    const pfosten = new THREE.Mesh(new THREE.BoxGeometry(0.28, Y + 0.2, 0.28), holz);
    pfosten.position.set(x, (Y + 0.2) / 2, -0.25); g.add(pfosten);
  }
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(B + 0.4, H + 0.4, 0.2), hilfe.material(0xd9a441, { metalness: 0.6, roughness: 0.35 }));
  rahmen.position.set(0, Y + H / 2 - 0.4, 0); g.add(rahmen);
  const bild = new THREE.Mesh(new THREE.PlaneGeometry(B, H), new THREE.MeshStandardMaterial({ map: hilfe.bild('vision/geschenke/freund.jpg'), emissive: 0xffffff, emissiveIntensity: 0.25 }));
  bild.material.emissiveMap = bild.material.map;
  bild.position.set(0, Y + H / 2 - 0.4, 0.11); g.add(bild);
  const schild = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 0.1), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 0.6 }));
  schild.position.set(0, 0.55, 0.05); g.add(schild);
  const spot = new THREE.PointLight(0xffe2b0, 6, 12); spot.position.set(0, Y + H + 0.5, 2); g.add(spot);
  const krone = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), hilfe.material(0xffd36b, { emissive: 0xffb830, emissiveIntensity: 0.9 }));
  krone.name = 'krone'; krone.position.set(0, Y + H + 0.5, 0); g.add(krone);
  return g;
}
export function animieren(objekt, zeit) {
  const k = objekt.getObjectByName('krone');
  if (k) { k.rotation.y = zeit * 1.2; k.position.y = 8.5 + Math.sin(zeit * 1.5) * 0.1; }
}
