export default function bauen(THREE, hilfe) {
  const gruppe = new THREE.Group();
  const kern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.25, 0),
    hilfe.material(0x2a7fff, { flatShading: true, emissive: 0x1040a0, emissiveIntensity: 0.6 })
  );
  kern.name = "kern";
  kern.scale.y = 1.7;
  kern.position.y = 0.7;
  gruppe.add(kern);
  return gruppe;
}
export function animieren(objekt, zeit, dt) {
  const k = objekt.getObjectByName("kern");
  if (k) { k.rotation.y = zeit * 0.6; k.position.y = 0.7 + Math.sin(zeit * 1.2) * 0.08; }
}
