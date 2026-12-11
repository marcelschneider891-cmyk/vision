// Der Mondfalter: ein Luna-Falter sitzt auf einem Ast. Nachts leuchten seine blassgrünen Flügel schwach.
// Aus dem Buch: Muster auf den Flügeln, lange Schwänze an den Hinterflügeln, Augenflecken.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x5a3f28, { roughness: 1, flatShading: true });
  const stumpf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.9, 9), holz);
  stumpf.position.y = 0.45; stumpf.castShadow = true; g.add(stumpf);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 9), hilfe.material(0xb08a5a, { roughness: 1 }));
  ring.position.y = 0.915; g.add(ring);
  const ast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 6), holz);
  ast.position.set(0.3, 1.2, 0); ast.rotation.z = -0.9; g.add(ast);

  const gruen = new THREE.MeshStandardMaterial({ color: 0xb9e6b0, emissive: 0x9fe8b0, emissiveIntensity: 0.08, side: THREE.DoubleSide, roughness: 0.85 });
  const rand = hilfe.material(0x8a5a8a, { roughness: 1, side: THREE.DoubleSide });
  const fleck = new THREE.MeshStandardMaterial({ color: 0x5a3a7a, emissive: 0x6a3a8a, emissiveIntensity: 0.1, side: THREE.DoubleSide });
  const falter = new THREE.Group(); falter.name = 'falter';
  falter.position.set(0.62, 1.62, 0); falter.rotation.y = Math.PI / 2; // schaut nach +x... Flügel quer
  falter.rotation.x = 0; g.add(falter);

  function fluegel(s) {
    const gel = new THREE.Group(); gel.name = s < 0 ? 'l' : 'r';
    // Vorderflügel
    const v = new THREE.Shape();
    v.moveTo(0, 0); v.bezierCurveTo(0.05, 0.2, 0.3, 0.3, 0.42, 0.2); v.bezierCurveTo(0.38, 0.08, 0.2, -0.04, 0, 0);
    const vm = new THREE.Mesh(new THREE.ShapeGeometry(v), gruen);
    // Hinterflügel mit langem Schwanz
    const h = new THREE.Shape();
    h.moveTo(0, -0.02); h.bezierCurveTo(0.12, -0.02, 0.3, -0.1, 0.36, -0.2); h.bezierCurveTo(0.3, -0.35, 0.2, -0.6, 0.14, -0.72);
    h.bezierCurveTo(0.08, -0.5, 0.02, -0.25, 0, -0.02);
    const hm = new THREE.Mesh(new THREE.ShapeGeometry(h), gruen); hm.position.z = 0.004;
    // Augenflecken
    const a1 = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), fleck); a1.position.set(0.24, 0.14, 0.008); a1.scale.set(1, 0.8, 1);
    const a2 = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), fleck); a2.position.set(0.19, -0.2, 0.01);
    // lila Vorderkante
    const kante = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.018), rand); kante.position.set(0.22, 0.2, 0.006); kante.rotation.z = -0.12;
    [vm, hm, a1, a2, kante].forEach(m => gel.add(m));
    gel.scale.x = s; // spiegeln
    const halter = new THREE.Group(); halter.name = gel.name; halter.add(gel);
    return halter;
  }
  falter.add(fluegel(-1)); falter.add(fluegel(1));
  const leib = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), hilfe.material(0xf4f2e8, { roughness: 1 }));
  leib.position.y = -0.06; falter.add(leib);
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.004), hilfe.material(0xd8c8a0, { roughness: 1 }));
    f.position.set(s * 0.05, 0.2, 0); f.rotation.z = s * -0.4; falter.add(f);
  }
  const licht = new THREE.PointLight(0xaaf0c0, 0, 3, 2); licht.name = 'licht'; licht.position.set(0, 0, 0.2); falter.add(licht);
  // Flügelstellung: Flügel stehen aufrecht (rotation.y), schlagen langsam
  return g;
}

export function animieren(objekt, zeit, dt, hilfe) {
  let nacht = 0;
  try { nacht = (hilfe && hilfe.licht ? hilfe.licht().nacht : 0) || 0; } catch (e) {}
  const l = objekt.getObjectByName('l'), r = objekt.getObjectByName('r');
  // langsam öffnen und schließen, ab und zu ein schneller Schlag
  const ruhe = 1.0 + 0.3 * Math.sin(zeit * 0.5) + (Math.sin(zeit * 0.23) > 0.92 ? Math.sin(zeit * 14) * 0.25 : 0);
  if (l) l.rotation.y = -ruhe;
  if (r) r.rotation.y = ruhe;
  const f = objekt.getObjectByName('falter');
  if (f) f.position.y = 1.62 + Math.sin(zeit * 0.8) * 0.01;
  const licht = objekt.getObjectByName('licht');
  if (licht) licht.intensity = nacht * 1.2;
  objekt.traverse(o => { if (o.material && o.material.emissiveIntensity !== undefined && o.material.color && o.material.color.getHex() === 0xb9e6b0) o.material.emissiveIntensity = 0.08 + nacht * 0.7; });
}
