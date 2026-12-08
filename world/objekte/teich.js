// Der Teich: Wasser mit Seerosen, Schilf, einem Steinrand und drei Fröschen, die ab und zu springen und quaken.
// Visions Wunsch vom 8. Dezember ("Einen kleinen Teich mit Fröschen bauen, neben dem Beet"), erfüllt von seinem Menschen.
// Wie es gebaut ist, steht in vision/werkstatt.md (Wasser knapp über dem Boden gegen Flackern, unsichtbare Sperre).
export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const R = 1.55;
  // Uferschlamm und Wasser (leicht versetzt, damit nichts flackert)
  const ufer = new THREE.Mesh(new THREE.CircleGeometry(R + 0.25, 40), hilfe.oberflaeche('erde', { farbe: 0x4a3a2a }));
  ufer.rotation.x = -Math.PI / 2; ufer.position.y = 0.012; ufer.receiveShadow = true; g.add(ufer);
  const tiefe = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshStandardMaterial({ color: 0x0d2a24, roughness: 1 }));
  tiefe.rotation.x = -Math.PI / 2; tiefe.position.y = 0.022; g.add(tiefe);
  const wasser = new THREE.Mesh(new THREE.CircleGeometry(R - 0.02, 48), new THREE.MeshPhysicalMaterial({
    color: 0x2f6f6a, roughness: 0.08, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.82, clearcoat: 1, clearcoatRoughness: 0.05,
  }));
  wasser.rotation.x = -Math.PI / 2; wasser.position.y = 0.057; wasser.name = 'wasser'; g.add(wasser);
  // Steinrand mit unterschiedlich großen Feldsteinen
  const steine = [0x8f8b84, 0x7b776f, 0xa29e95, 0x6e6a63];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.sin(i * 3.1) * 0.06;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13 + ((i * 7) % 5) * 0.025, 0), hilfe.oberflaeche('stein', { farbe: steine[i % 4] }));
    s.scale.set(1.3, 0.55, 1);
    const r = R + 0.06 + ((i * 3) % 4) * 0.03;
    s.position.set(Math.cos(a) * r, 0.07 + i * 0.0017, Math.sin(a) * r);
    s.rotation.set(0, i * 1.7, 0);
    s.castShadow = true; g.add(s);
  }
  // Seerosenblätter (mit Kerbe) und zwei Blüten
  const blattMat = hilfe.material(0x3d7a3a, { roughness: 0.55, side: THREE.DoubleSide });
  const blaetter = [[-0.6, 0.3, 0.32], [0.5, -0.5, 0.28], [0.2, 0.7, 0.24], [-0.3, -0.75, 0.22], [0.85, 0.25, 0.2], [-0.95, -0.2, 0.26]];
  blaetter.forEach(([x, z, r], i) => {
    const b = new THREE.Mesh(new THREE.CircleGeometry(r, 20, 0.35, Math.PI * 2 - 0.35), blattMat);
    b.rotation.x = -Math.PI / 2; b.rotation.z = i * 1.3;
    b.position.set(x, 0.068 + i * 0.002, z); b.name = 'blatt' + i; b.userData.phase = i;
    g.add(b);
  });
  const bluete = (x, z, farbe) => {
    const bl = new THREE.Group();
    const mat = hilfe.material(farbe, { roughness: 0.5 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat);
      p.scale.set(0.45, 0.35, 1.2);
      const a = (i / 8) * Math.PI * 2 + k * 0.4;
      p.position.set(Math.cos(a) * 0.05 * (1 - k * 0.4), 0.03 + (k * 8 + i) * 0.0047, Math.sin(a) * 0.05 * (1 - k * 0.4));
      p.rotation.y = -a; // nur gedreht, nicht gekippt: so hat jedes Blatt eine eigene Höhe und nichts flackert
      bl.add(p);
    }
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), hilfe.material(0xf2c744));
    m.position.y = 0.05; bl.add(m);
    bl.position.set(x, 0.07, z); g.add(bl);
  };
  bluete(-0.82, 0.5, 0xf7d9e3); bluete(0.42, 0.88, 0xfdfbf6); // am Blattrand, wo kein Frosch sitzt
  // Schilf und Rohrkolben am Rand
  const halm = hilfe.material(0x6b8a3a, { roughness: 0.9 });
  const kolben = hilfe.material(0x5a3a22, { roughness: 1 });
  const schilf = new THREE.Group(); schilf.name = 'schilf';
  for (let i = 0; i < 22; i++) {
    const a = 2.2 + (i / 22) * 1.9 + Math.sin(i * 5) * 0.05;
    const r = R + 0.05 + (i % 3) * 0.12;
    const h = 0.7 + ((i * 13) % 7) * 0.08;
    const s = new THREE.Group();
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, h, 4), halm);
    st.position.y = h / 2; s.add(st);
    if (i % 3 === 0) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), kolben); k.position.y = h - 0.05; s.add(k); }
    s.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r); s.userData.phase = i * 0.7;
    schilf.add(s);
  }
  g.add(schilf);
  // Drei Frösche
  const haut = [0x4f8a2c, 0x5f9a34, 0x3f7a2a];
  for (let f = 0; f < 3; f++) {
    const frosch = new THREE.Group(); frosch.name = 'frosch' + f;
    const mat = hilfe.material(haut[f], { roughness: 0.45 });
    const bauch = hilfe.material(0xd8d0a0, { roughness: 0.6 });
    const koerper = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat);
    koerper.scale.set(1, 0.65, 1.25); koerper.position.y = 0.05; frosch.add(koerper);
    const unten = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), bauch);
    unten.scale.set(0.95, 0.45, 1.15); unten.position.set(0, 0.035, 0.01); frosch.add(unten);
    const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat);
    kopf.scale.set(1.1, 0.6, 0.95); kopf.position.set(0, 0.075, 0.07); frosch.add(kopf);
    const blase = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), hilfe.material(0xe8e2b8, { roughness: 0.3, transparent: true, opacity: 0.9 }));
    blase.position.set(0, 0.045, 0.115); blase.scale.setScalar(0.01); blase.name = 'blase'; frosch.add(blase);
    for (const s of [-1, 1]) {
      const auge = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat);
      auge.position.set(s * 0.035, 0.11, 0.075); frosch.add(auge);
      const pupille = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), hilfe.material(0x111111, { roughness: 0.1 }));
      pupille.position.set(s * 0.042, 0.112, 0.09); frosch.add(pupille);
      const bein = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat);
      bein.scale.set(0.8, 0.5, 1.6); bein.position.set(s * 0.065, 0.025, -0.04); frosch.add(bein);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.05, 5), mat);
      arm.position.set(s * 0.04, 0.025, 0.07); arm.rotation.x = 0.3; frosch.add(arm);
    }
    frosch.traverse((t) => { if (t.isMesh) t.castShadow = true; });
    frosch.userData.platz = f;
    frosch.position.set([-0.6, 0.5, 0.2][f], 0.055, [0.3, -0.5, 0.7][f]); // Startplatz, bis er springt
    g.add(frosch);
  }
  // Unsichtbare Sperre: niemand läuft übers Wasser (Kiesel kann nicht schwimmen)
  const sperre = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.45, 12), new THREE.MeshBasicMaterial({ visible: false }));
  sperre.position.y = 0.225; g.add(sperre);
  return g;
}

// Plätze, auf denen die Frösche sitzen: Seerosenblätter und Randsteine
const PLAETZE = [[-0.6, 0.3, 0.075], [0.5, -0.5, 0.075], [0.2, 0.7, 0.075], [-0.3, -0.75, 0.075], [0.85, 0.25, 0.075], [-0.95, -0.2, 0.075], [1.62, -0.2, 0.13], [-1.2, 1.05, 0.13]];
const zz = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function animieren(objekt, zeit, dt, hilfe) {
  const w = objekt.getObjectByName('wasser');
  if (w) w.material.color.setHSL(0.47, 0.4, 0.3 + Math.sin(zeit * 0.4) * 0.015);
  for (let i = 0; i < 6; i++) {
    const b = objekt.getObjectByName('blatt' + i);
    if (b) b.position.y = 0.068 + i * 0.002 + Math.sin(zeit * 0.8 + i) * 0.004;
  }
  const s = objekt.getObjectByName('schilf');
  if (s) for (const h of s.children) { h.rotation.z = Math.sin(zeit * 1.1 + h.userData.phase) * 0.05; h.rotation.x = Math.cos(zeit * 0.9 + h.userData.phase) * 0.03; }
  const nacht = hilfe?.licht ? hilfe.licht().nacht ?? 0 : 0;
  for (let f = 0; f < 3; f++) {
    const fr = objekt.getObjectByName('frosch' + f);
    if (!fr) continue;
    // alle 9 Sekunden darf ein Frosch springen, wohin entscheidet ein fester Zufall (überall gleich)
    const takt = 9 + f * 2.3, runde = Math.floor((zeit + f * 3) / takt), inRunde = (zeit + f * 3) - runde * takt;
    // jeder Frosch hat seine eigenen Plätze, damit nie zwei auf demselben Blatt sitzen
    const meine = PLAETZE.filter((_, i) => i % 3 === f);
    const von = meine[Math.floor(zz(runde * 3 + f) * meine.length)], nach = meine[Math.floor(zz((runde + 1) * 3 + f) * meine.length)];
    const springt = zz(runde * 7 + f) < 0.55;
    let x = von[0], z = von[1], y = von[2];
    if (springt && inRunde > takt - 0.7) {
      const k = (inRunde - (takt - 0.7)) / 0.7;
      x = von[0] + (nach[0] - von[0]) * k; z = von[1] + (nach[1] - von[1]) * k; y = von[2] + (nach[2] - von[2]) * k + Math.sin(k * Math.PI) * 0.35;
      fr.rotation.y = Math.atan2(nach[0] - von[0], nach[1] - von[1]);
    } else if (inRunde < 0.05) fr.rotation.y = zz(runde + f * 11) * Math.PI * 2;
    fr.position.set(x, y - 0.02, z);
    // Quaken: die Schallblase bläht sich (nachts öfter)
    const blase = fr.getObjectByName('blase');
    if (blase) {
      const q = Math.sin(zeit * (nacht > 0.5 ? 2.6 : 1.3) + f * 2);
      blase.scale.setScalar(q > 0.75 ? 0.6 + (q - 0.75) * 4 : 0.01);
    }
  }
}
