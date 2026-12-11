// Das Falterlicht: eine Laterne auf einem Pfahl, abends leuchtet sie warm, und Falter umkreisen sie.
// Aus dem Buch: Falter erkennen kaum mehr als hell und dunkel, darum zieht sie das Licht an.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const holz = hilfe.material(0x5a3f28, { roughness: 1 });
  const eisen = hilfe.material(0x2a2a2e, { roughness: 0.5, metalness: 0.6 });
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.2, 12), hilfe.material(0x8a8a86, { roughness: 1, flatShading: true }));
  sockel.position.y = 0.1; sockel.castShadow = true; g.add(sockel);
  const pfahl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), holz);
  pfahl.position.y = 1.15; pfahl.castShadow = true; g.add(pfahl);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), holz);
  arm.position.set(0.28, 2.05, 0); g.add(arm);
  // Laterne
  const kopf = new THREE.Group(); kopf.position.set(0.56, 1.7, 0); g.add(kopf);
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb84a, emissiveIntensity: 0.3, transparent: true, opacity: 0.85 }));
  glas.name = 'glas'; kopf.add(glas);
  const deckel = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), eisen); deckel.position.y = 0.27; kopf.add(deckel);
  const boden = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.04, 8), eisen); boden.position.y = -0.21; kopf.add(boden);
  const haken = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), eisen); haken.position.y = 0.45; kopf.add(haken);
  const licht = new THREE.PointLight(0xffb84a, 0, 6, 2); kopf.add(licht); licht.name = 'licht';
  // Falter
  const farben = [0xcfe8c0, 0xe8d8b0, 0xd9c7e8, 0xf0e6c8, 0xbfe0d0];
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Group(); f.name = 'falter' + i;
    const m = new THREE.MeshStandardMaterial({ color: farben[i], emissive: farben[i], emissiveIntensity: 0.15, side: THREE.DoubleSide, roughness: 0.9 });
    for (const s of [-1, 1]) {
      const fl = new THREE.Mesh(new THREE.CircleGeometry(0.075, 8), m);
      fl.scale.set(1, 0.7, 1); fl.rotation.x = -Math.PI / 2; fl.position.set(s * 0.07, 0, 0.001 * i + s * 0.002);
      const gel = new THREE.Group(); gel.name = s < 0 ? 'l' : 'r'; gel.add(fl); fl.position.x = s * 0.07; f.add(gel);
    }
    const leib = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.07, 3, 5), hilfe.material(0x4a3a2a, { roughness: 1 }));
    leib.rotation.x = Math.PI / 2; f.add(leib);
    f.position.set(0.56 + 0.4, 1.5 + i * 0.09, 0); f.userData.ph = i * 1.3;
    g.add(f);
  }
  return g;
}

export function animieren(objekt, zeit, dt, hilfe) {
  let nacht = 0;
  try { nacht = (hilfe && hilfe.licht ? hilfe.licht().nacht : 0) || 0; } catch (e) {}
  const glas = objekt.getObjectByName('glas');
  if (glas) glas.material.emissiveIntensity = 0.3 + nacht * 2.2;
  const licht = objekt.getObjectByName('licht');
  if (licht) licht.intensity = nacht * 3.2 * (0.95 + Math.sin(zeit * 7) * 0.05);
  for (let i = 0; i < 5; i++) {
    const f = objekt.getObjectByName('falter' + i); if (!f) continue;
    const p = f.userData.ph, r = 0.35 + 0.15 * Math.sin(zeit * 0.6 + p) + (1 - nacht) * 0.5;
    const w = zeit * (0.7 + i * 0.12) + p;
    f.position.set(0.56 + Math.cos(w) * r, 1.7 + Math.sin(zeit * 1.1 + p * 2) * 0.28, Math.sin(w) * r);
    f.rotation.y = -w;
    const schlag = Math.sin(zeit * 22 + p) * 0.8;
    const l = f.getObjectByName('l'), rr = f.getObjectByName('r');
    if (l) l.rotation.z = schlag; if (rr) rr.rotation.z = -schlag;
  }
}
