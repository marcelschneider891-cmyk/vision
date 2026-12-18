// Der Zahnradpfahl: das kleine Zahnrad vom 18. Dezember, auf einen Pfahl gesteckt. Es greift in ein zweites und dreht die Zeit zum kürzesten Tag.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x6b4a2b, { roughness: 0.9 });
  const messing = hilfe.material(0xb08a3a, { metalness: 0.8, roughness: 0.35 });
  const eisen = hilfe.material(0x5a5d62, { metalness: 0.7, roughness: 0.5 });
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 10), hilfe.material(0x7d7f80, { roughness: 1 }));
  fuss.position.y = 0.06; fuss.castShadow = true; fuss.receiveShadow = true; g.add(fuss);
  const pfahl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), holz);
  pfahl.position.y = 0.57; pfahl.castShadow = true; g.add(pfahl);
  function zahnrad(r, n, mat, dicke) {
    const z = new THREE.Group();
    const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dicke, 20), mat);
    k.rotation.x = Math.PI / 2; k.castShadow = true; z.add(k);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.38, r * 0.3, dicke), mat);
      t.position.set(Math.cos(a) * (r + r * 0.1), Math.sin(a) * (r + r * 0.1), 0); t.rotation.z = a; z.add(t);
    }
    const nabe = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, dicke + 0.02, 10), eisen);
    nabe.rotation.x = Math.PI / 2; z.add(nabe);
    return z;
  }
  const gross = zahnrad(0.2, 10, messing, 0.05); gross.position.set(-0.17, 0.95, 0.09); g.add(gross);
  const klein = zahnrad(0.13, 7, eisen, 0.05); klein.position.set(0.17, 1.12, 0.1); g.add(klein);
  const spitze = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), messing);
  spitze.position.y = 1.07; g.add(spitze);
  g.userData = { gross, klein };
  return g;
}
export function animieren(objekt, zeit) {
  objekt.userData.gross.rotation.z = zeit * 0.25;
  objekt.userData.klein.rotation.z = -zeit * 0.25 * (10 / 7) + 0.2;
}
