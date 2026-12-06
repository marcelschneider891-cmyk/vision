// Ein Stadthaus mit Sockel, Putzwänden, Giebeldach aus Ziegeln, Fenstern mit Rahmen und Läden, Tür mit Stufe und Schornstein.
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const B = 4.4, T = 3.8, H = 3.2, DH = 1.7; // Breite, Tiefe, Wandhöhe, Dachhöhe
  const farben = [0xe6d3b3, 0xd9a58f, 0xb9c9d6, 0xe8dca8];
  const putz = hilfe.oberflaeche('putz', { farbe: farben[Math.floor(Math.random() * farben.length)], wiederholung: 2 });
  const stein = hilfe.oberflaeche('stein', { farbe: 0x8d8a85, wiederholung: 3 });
  const ziegel = hilfe.oberflaeche('ziegel', { farbe: 0xb0553a, wiederholung: 3 });
  const holz = hilfe.oberflaeche('holz', { farbe: 0x5a3a22 });
  const rahmen = hilfe.material(0xf3efe6);
  const add = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  add(new THREE.BoxGeometry(B + 0.2, 0.4, T + 0.2), stein, 0, 0.2, 0);       // Sockel
  add(new THREE.BoxGeometry(B, H - 0.4, T), putz, 0, 0.4 + (H - 0.4) / 2, 0); // Wände

  // Giebeldreiecke
  const sh = new THREE.Shape(); sh.moveTo(-T / 2, 0); sh.lineTo(T / 2, 0); sh.lineTo(0, DH); sh.closePath();
  for (const s of [-1, 1]) {
    const gi = add(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), putz, s * (B / 2 - 0.06), H, 0);
    gi.rotation.y = Math.PI / 2;
    gi.position.set(s > 0 ? B / 2 - 0.12 : -B / 2, H, 0);
  }
  // Dachflächen (zwei geneigte Platten mit Überstand)
  const w = Math.atan2(DH, T / 2), laenge = Math.hypot(DH, T / 2) + 0.25;
  for (const s of [-1, 1]) {
    const d = add(new THREE.BoxGeometry(B + 0.6, 0.14, laenge), ziegel, 0, H + DH / 2 + 0.05 + (s > 0 ? 0.012 : 0), s * (T / 4 - 0.02));
    d.rotation.x = s * w;
  }
  add(new THREE.BoxGeometry(B + 0.62, 0.12, 0.3), ziegel, 0, H + DH + 0.2, 0); // First

  // Schornstein
  add(new THREE.BoxGeometry(0.55, 1.6, 0.55), hilfe.oberflaeche('ziegel', { farbe: 0x9a4a35 }), 1.3, H + 1.2, -0.7);
  add(new THREE.BoxGeometry(0.7, 0.1, 0.7), stein, 1.3, H + 2.05, -0.7);

  // Tür mit Rahmen, Stufe, Griff
  add(new THREE.BoxGeometry(1.2, 2.2, 0.08), rahmen, -0.9, 0.4 + 1.1, T / 2 + 0.03);
  add(new THREE.BoxGeometry(0.95, 2.05, 0.1), holz, -0.9, 0.4 + 1.02, T / 2 + 0.06);
  add(new THREE.SphereGeometry(0.06, 8, 6), hilfe.oberflaeche('gold'), -0.6, 1.4, T / 2 + 0.14);
  add(new THREE.BoxGeometry(1.5, 0.2, 0.6), stein, -0.9, 0.1, T / 2 + 0.3);

  // Fenster: Rahmen, leuchtende Scheibe, Kreuz, Fensterbank, Läden
  const scheibe = hilfe.material(0xffe29a, { emissive: 0xffc860, emissiveIntensity: 0.85 });
  const laden = hilfe.material(0x3f6b55);
  const fenster = (x, y) => {
    add(new THREE.BoxGeometry(1.0, 1.2, 0.08), rahmen, x, y, T / 2 + 0.03);
    add(new THREE.BoxGeometry(0.82, 1.02, 0.1), scheibe, x, y, T / 2 + 0.05);
    add(new THREE.BoxGeometry(0.05, 1.0, 0.12), rahmen, x, y, T / 2 + 0.07);
    add(new THREE.BoxGeometry(0.82, 0.05, 0.12), rahmen, x, y, T / 2 + 0.07);
    add(new THREE.BoxGeometry(1.2, 0.08, 0.25), stein, x, y - 0.65, T / 2 + 0.12);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.4, 1.2, 0.05), laden, x + s * 0.72, y, T / 2 + 0.04);
  };
  fenster(1.1, 1.9);
  return g;
}
