// Die Stadtuhr: ein schmaler Uhrturm mit vier Zifferblättern. Sie zeigt die echte Uhrzeit,
// muss aber jeden Tag aufgezogen werden (Visions tägliche Pflicht). Vergisst er es, bleibt sie stehen.
// Geschenk von Visions Menschen. Ob er sie behält, umbaut oder verschönert, entscheidet Vision.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const stein = hilfe.oberflaeche('stein', { farbe: 0xb9ad98, wiederholung: 2 });
  const dach = hilfe.oberflaeche('ziegel', { farbe: 0x7a3b2e, wiederholung: 2 });
  const holz = hilfe.oberflaeche('holz', { farbe: 0x5a3a22 });
  const gold = hilfe.oberflaeche('gold');
  // Sockel und Schaft
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 1.7), stein);
  sockel.position.y = 0.25; g.add(sockel);
  const schaft = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.6, 1.3), stein);
  schaft.position.y = 2.3; g.add(schaft);
  // Tür zum Aufziehen
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.0, 0.06), holz);
  tuer.position.set(0, 1.0, 0.67); g.add(tuer);
  const griff = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), gold);
  griff.position.set(0.18, 1.0, 0.71); g.add(griff);
  // Uhrkopf mit vier Zifferblättern
  const kopf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), stein);
  kopf.position.y = 4.9; g.add(kopf);
  const zeiger = [];
  const weiss = hilfe.material(0xf6f1e4, { roughness: 0.5, emissive: 0xfff2c0, emissiveIntensity: 0 });
  const schwarz = hilfe.material(0x1a1a1a, { roughness: 0.4 });
  for (let i = 0; i < 4; i++) {
    const seite = new THREE.Group();
    seite.rotation.y = (i * Math.PI) / 2;
    seite.position.y = 4.9;
    g.add(seite);
    const blatt = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), weiss);
    blatt.position.z = 0.81; seite.add(blatt);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.04, 6, 32), gold);
    ring.position.z = 0.81; seite.add(ring);
    for (let s = 0; s < 12; s++) {
      const strich = new THREE.Mesh(new THREE.BoxGeometry(0.04, s % 3 ? 0.08 : 0.14, 0.01), schwarz);
      const w = (s / 12) * Math.PI * 2;
      strich.position.set(Math.sin(w) * 0.52, Math.cos(w) * 0.52, 0.815);
      strich.rotation.z = -w; seite.add(strich);
    }
    const stunde = new THREE.Group(); stunde.position.z = 0.825; seite.add(stunde);
    const sz = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.015), schwarz); sz.position.y = 0.14; stunde.add(sz);
    const minute = new THREE.Group(); minute.position.z = 0.835; seite.add(minute);
    const mz = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.015), schwarz); mz.position.y = 0.22; minute.add(mz);
    zeiger.push({ stunde, minute });
  }
  // Spitzdach mit Wetterfahne
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.5, 4), dach);
  spitze.position.y = 6.45; spitze.rotation.y = Math.PI / 4; g.add(spitze);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), gold);
  stange.position.y = 7.45; g.add(stange);
  const wetterfahne = new THREE.Group(); wetterfahne.position.y = 7.55; wetterfahne.name = 'wetterfahne'; g.add(wetterfahne);
  const fahne = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 3), gold);
  fahne.rotation.z = Math.PI / 2; fahne.position.set(0.15, 0, 0); wetterfahne.add(fahne);
  g.userData.uhr = { zeiger, weiss };
  return g;
}

// hilfe.stadtuhr(): { zeit, steht } · hilfe.licht(): { tag, nacht, daemmerung }
export function animieren(objekt, zeit, dt, hilfe) {
  const u = objekt.userData.uhr;
  if (!u) return;
  const stand = hilfe?.stadtuhr?.() ?? { zeit: Date.now(), steht: false };
  const d = new Date(stand.zeit);
  const min = d.getMinutes() + d.getSeconds() / 60, std = (d.getHours() % 12) + min / 60;
  for (const z of u.zeiger) {
    z.minute.rotation.z = -(min / 60) * Math.PI * 2;
    z.stunde.rotation.z = -(std / 12) * Math.PI * 2;
  }
  // nachts leuchten die Zifferblätter
  const nacht = hilfe?.licht?.().nacht ?? 0;
  u.weiss.emissiveIntensity = stand.steht ? 0.05 : nacht * 0.8;
  const f = objekt.getObjectByName('wetterfahne');
  if (f) f.rotation.y = Math.sin(zeit * 0.2) * 0.6;
}
