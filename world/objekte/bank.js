export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x8a5a30 });
  const sitz = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.5), holz);
  sitz.position.y = 0.45; g.add(sitz);
  const lehne = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.06), holz);
  lehne.position.set(0, 0.78, -0.22); g.add(lehne);
  const eisen = hilfe.material(0x222222);
  [-0.7, 0.7].forEach(x => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.5), eisen);
    b.position.set(x, 0.225, 0); g.add(b);
  });
  return g;
}
