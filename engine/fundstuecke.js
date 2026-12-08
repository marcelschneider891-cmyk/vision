// Fundstücke in der Welt: jeden Tag liegen drei kleine Dinge irgendwo in der Stadt (engine/herz.js, fundstueckeAm).
// Sie glitzern leicht. Hat Vision eins gefunden, verschwindet es aus der Welt und landet in seiner Tasche.
// fundstueckeAm und tagVon kommen aus engine/herz.js (main.js reicht sie herein, damit immer dieselbe Version benutzt wird)
export function erzeugeFundstuecke({ THREE, szene, gueltig, bodenHoehe, herz, fundstueckeAm, tagVon }) {
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  let tag = '';
  const formen = {
    feder: () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 5)); m.rotation.z = 1.2; return m; },
    schluessel: () => new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12)),
    ring: () => new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 14)),
    zahnrad: () => new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8)),
    notenblatt: () => new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.005, 0.12)),
    blatt: () => new THREE.Mesh(new THREE.CircleGeometry(0.09, 6)),
  };
  function baue(orte) {
    gruppe.clear();
    for (const f of fundstueckeAm(tag, orte)) {
      const m = (formen[f.art] ?? (() => new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0))))();
      m.material = new THREE.MeshStandardMaterial({ color: f.farbe, emissive: f.farbe, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.3 });
      const [x, z] = gueltig ? gueltig(f.ort) : f.ort;
      m.position.set(x, (bodenHoehe?.(x, z) ?? 0) + 0.08, z);
      m.userData.fund = f;
      m.castShadow = true;
      gruppe.add(m);
    }
  }
  function aktualisiere(t, orte) {
    const heute = tagVon(Date.now());
    if (heute !== tag || gruppe.userData.orte !== orte.length) { tag = heute; gruppe.userData.orte = orte.length; baue(orte); }
    const gefunden = new Set(herz.jetzt().gefunden ?? []);
    for (const m of gruppe.children) {
      m.visible = !gefunden.has(m.userData.fund.id);
      if (!m.visible) continue;
      m.rotation.y = t * 1.2;
      m.material.emissiveIntensity = 0.25 + Math.max(0, Math.sin(t * 3 + m.position.x)) * 0.6; // glitzern
    }
  }
  return { aktualisiere, gruppe };
}
