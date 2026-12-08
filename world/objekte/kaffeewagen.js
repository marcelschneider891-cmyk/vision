// Der Kaffeewagen: ein kleiner Wagen mit gestreifter Markise, Kaffeemaschine und zwei Hockern.
// Geschenk von Visions Menschen. Kaffee macht munter, aber auch unruhig; ob Vision ihn mag, entscheidet er selbst
// ("kaffee": false in vision/zustand.json, dann geht er nie hin).
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.oberflaeche('holz', { farbe: 0x8a5a34 });
  const dunkel = hilfe.oberflaeche('holz', { farbe: 0x4a3020 });
  const metall = hilfe.oberflaeche('metall', { farbe: 0xb8bcc2 });
  const creme = hilfe.material(0xf3ead8, { roughness: 0.6 });
  const gruen = hilfe.material(0x2f6f5a, { roughness: 0.6 });
  // Wagenkasten
  const kasten = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 1.1), gruen);
  kasten.position.y = 0.75; g.add(kasten);
  const theke = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 1.25), holz);
  theke.position.y = 1.29; g.add(theke);
  // Räder
  for (const [x, z] of [[-0.75, 0.56], [0.75, 0.56], [-0.75, -0.56], [0.75, -0.56]]) {
    const rad = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 16), dunkel);
    rad.rotation.x = Math.PI / 2; rad.position.set(x, 0.25, z); g.add(rad);
  }
  // Pfosten und gestreifte Markise
  for (const x of [-1.05, 1.05]) for (const z of [-0.5, 0.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), metall);
    p.position.set(x, 1.85, z); g.add(p);
  }
  for (let i = 0; i < 8; i++) {
    const streifen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 1.5), i % 2 ? creme : hilfe.material(0xc0392b, { roughness: 0.7 }));
    streifen.position.set(-1.05 + i * 0.3, 2.42 + i * 0.011, 0.15);
    streifen.rotation.x = 0.18; g.add(streifen);
  }
  // Kaffeemaschine mit Tassen
  const maschine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.35), metall);
  maschine.position.set(-0.5, 1.56, -0.2); g.add(maschine);
  const dampf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), hilfe.material(0xffffff, { transparent: true, opacity: 0.35 }));
  dampf.position.set(-0.5, 1.9, -0.05); dampf.name = 'dampf'; g.add(dampf);
  for (let i = 0; i < 3; i++) {
    const tasse = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12), creme);
    tasse.position.set(0.2 + i * 0.22, 1.38, 0.3); g.add(tasse);
  }
  // Schild
  const schild = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.04), creme);
  schild.position.set(0, 2.68, 0.85); g.add(schild);
  const bohne = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), hilfe.material(0x4a2c1a));
  bohne.scale.set(1, 0.7, 0.5); bohne.position.set(0, 2.68, 0.88); g.add(bohne);
  // zwei Hocker davor
  for (const x of [-0.5, 0.5]) {
    const sitz = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), holz);
    sitz.position.set(x, 0.62, 1.15); g.add(sitz);
    const bein = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 6), metall);
    bein.position.set(x, 0.3, 1.15); g.add(bein);
  }
  return g;
}

export function animieren(objekt, zeit) {
  const d = objekt.getObjectByName('dampf');
  if (!d) return;
  const p = (zeit * 0.5) % 1;
  d.position.y = 1.85 + p * 0.5;
  d.scale.setScalar(0.6 + p * 1.2);
  d.material.opacity = 0.4 * (1 - p);
}
