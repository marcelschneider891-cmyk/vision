// Die Katze: ein Geschenk von Visions Menschen an Vision und Kiesel. Rot getigert mit weißer Brust und weißen Pfoten.
// Wie sie heißt, entscheiden Vision und Kiesel selbst.
function fell(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9822b';
  g.fillRect(0, 0, 128, 128);
  // Tigerstreifen: dunklere, leicht gewellte Bänder
  g.strokeStyle = 'rgba(140, 66, 18, 0.75)';
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    g.lineWidth = 5 + (i % 3) * 2;
    g.beginPath();
    const x = 6 + i * 14;
    g.moveTo(x, 0);
    for (let y = 0; y <= 128; y += 16) g.lineTo(x + Math.sin(y * 0.09 + i) * 5, y);
    g.stroke();
  }
  // feines Fellrauschen
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,170,0.18)' : 'rgba(90,40,10,0.15)';
    g.fillRect(Math.random() * 128, Math.random() * 128, 1, 2 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function bauen(THREE, hilfe) {
  const g = new THREE.Group();
  const koerper = new THREE.Group(); // alles außer den Beinen, damit sie sich zum Schlafen hinlegen kann
  koerper.name = 'koerper';
  g.add(koerper);
  const orange = hilfe.material(0xffffff, { map: fell(THREE), roughness: 0.95 });
  const weiss = hilfe.material(0xf6efe4, { roughness: 0.95 });
  const rosa = hilfe.material(0xe89a9a, { roughness: 0.8 });
  const dunkel = hilfe.material(0x1a1410, { roughness: 0.3 });

  // Rumpf und Brust
  const rumpf = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 12), orange);
  rumpf.rotation.x = Math.PI / 2;
  rumpf.position.set(0, 0.24, -0.02);
  koerper.add(rumpf);
  const brust = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), weiss);
  brust.position.set(0, 0.22, 0.13);
  brust.scale.set(0.9, 1, 0.7);
  koerper.add(brust);

  // Kopf
  const kopf = new THREE.Group();
  kopf.name = 'kopf';
  kopf.position.set(0, 0.36, 0.2);
  koerper.add(kopf);
  const schaedel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), orange);
  schaedel.scale.set(1.08, 0.95, 1);
  kopf.add(schaedel);
  const schnauze = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), weiss);
  schnauze.position.set(0, -0.03, 0.075);
  schnauze.scale.set(1.2, 0.8, 0.9);
  kopf.add(schnauze);
  const nase = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), rosa);
  nase.position.set(0, -0.012, 0.12);
  kopf.add(nase);
  for (const s of [-1, 1]) {
    const ohr = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4), orange);
    ohr.position.set(s * 0.06, 0.09, -0.01);
    ohr.rotation.set(-0.15, Math.PI / 4, s * -0.25);
    kopf.add(ohr);
    const innen = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 4), rosa);
    innen.position.set(s * 0.058, 0.085, 0.006);
    innen.rotation.copy(ohr.rotation);
    kopf.add(innen);
    // grüne Augen mit schmaler Pupille
    const auge = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), hilfe.material(0x8fbf3a, { roughness: 0.2 }));
    auge.position.set(s * 0.042, 0.018, 0.083);
    auge.name = s < 0 ? 'augeL' : 'augeR';
    kopf.add(auge);
    // geschlossenes Auge: ein kleiner, freundlich gebogener Strich
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 4, 10, Math.PI), dunkel);
    lid.position.set(s * 0.042, 0.012, 0.1);
    lid.rotation.z = Math.PI;
    lid.name = s < 0 ? 'lidL' : 'lidR';
    lid.visible = false;
    kopf.add(lid);
    const pupille = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.006), dunkel);
    pupille.position.set(s * 0.042, 0.018, 0.104);
    pupille.name = s < 0 ? 'pupilleL' : 'pupilleR';
    kopf.add(pupille);
    // Schnurrhaare
    for (const w of [-0.12, 0.05]) {
      const haar = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.13, 3), weiss);
      haar.position.set(s * 0.08, -0.03, 0.09);
      haar.rotation.set(0, 0, Math.PI / 2 + w * s);
      kopf.add(haar);
    }
  }

  // Schwanz aus Gliedern, die sich einzeln bewegen
  let glied = koerper;
  const basis = new THREE.Group();
  basis.position.set(0, 0.28, -0.24);
  basis.name = 'schwanz0';
  koerper.add(basis);
  glied = basis;
  for (let i = 0; i < 6; i++) {
    const stueck = new THREE.Mesh(new THREE.CapsuleGeometry(0.025 - i * 0.002, 0.05, 4, 8), i === 5 ? hilfe.material(0x8a4515, { roughness: 0.95 }) : orange);
    stueck.position.y = 0.04;
    glied.add(stueck);
    const naechstes = new THREE.Group();
    naechstes.position.y = 0.075;
    naechstes.name = `schwanz${i + 1}`;
    glied.add(naechstes);
    if (i === 0) glied.rotation.x = -0.9;
    glied = naechstes;
  }

  // Beine mit weißen Pfoten
  for (const [x, z, name] of [[-0.065, 0.12, 'vl'], [0.065, 0.12, 'vr'], [-0.065, -0.15, 'hl'], [0.065, -0.15, 'hr']]) {
    const bein = new THREE.Group();
    bein.position.set(x, 0.2, z);
    bein.name = `bein-${name}`;
    const knochen = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 4, 8), orange);
    knochen.position.y = -0.09;
    bein.add(knochen);
    const pfote = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), weiss);
    pfote.position.set(0, -0.18, 0.01);
    pfote.scale.set(1, 0.6, 1.3);
    bein.add(pfote);
    g.add(bein);
  }
  g.traverse((t) => { if (t.isMesh) t.castShadow = true; });
  return g;
}

export function animieren(objekt, zeit, dt, modus) {
  const k = objekt.getObjectByName('koerper');
  const kopf = objekt.getObjectByName('kopf');
  if (!k || !kopf) return;
  const schlaeft = modus === 'schlafen';
  // Hinlegen zum Schlafen: Körper tiefer, Beine eingeklappt, Schwanz um sich gerollt
  const ziel = schlaeft ? -0.14 : 0;
  k.position.y += (ziel - k.position.y) * Math.min(1, dt * 3);
  const atmen = schlaeft ? 1 + Math.sin(zeit * 1.8) * 0.03 : 1;
  k.scale.set(atmen, atmen, 1);
  for (const n of ['vl', 'vr', 'hl', 'hr']) {
    const b = objekt.getObjectByName(`bein-${n}`);
    if (!b) continue;
    const vorne = n[0] === 'v', links = n[1] === 'l';
    const takt = modus === 'gehen' ? Math.sin(zeit * 10 + (vorne === links ? 0 : Math.PI)) * 0.55 : 0;
    b.rotation.x = schlaeft ? (vorne ? -1.4 : 1.4) : takt;
    b.scale.y = schlaeft ? 0.5 : 1;
    b.position.y = schlaeft ? 0.08 : 0.2;
  }
  // Schwanz: wach leicht gebogen und wedelnd, im Schlaf flach am Boden um den Körper gelegt
  const wurzel = objekt.getObjectByName('schwanz0');
  if (wurzel) { wurzel.rotation.set(schlaeft ? -1.62 : -0.9, 0, schlaeft ? 0.25 : 0); wurzel.position.y = schlaeft ? 0.17 : 0.28; }
  for (let i = 1; i <= 6; i++) {
    const s = objekt.getObjectByName(`schwanz${i}`);
    if (!s) continue;
    if (schlaeft) { s.rotation.set(0, 0, 0.42 + Math.sin(zeit * 0.8 + i) * 0.02); continue; }
    s.rotation.x = 0.12 + Math.sin(zeit * 1.2 + i * 0.5) * 0.05;
    s.rotation.z = Math.sin(zeit * (modus === 'gehen' ? 3 : 1.6) + i * 0.6) * 0.18;
  }
  kopf.rotation.x = schlaeft ? 0.5 : 0;
  kopf.rotation.y = schlaeft ? 0.6 : Math.sin(zeit * 0.4) * 0.35;
  // Augen: im Schlaf zu, sonst ab und zu blinzeln
  const zu = schlaeft || (zeit % 4.3) < 0.12;
  for (const n of ['augeL', 'augeR', 'pupilleL', 'pupilleR']) {
    const a = objekt.getObjectByName(n);
    if (a) a.visible = !zu;
  }
  for (const n of ['lidL', 'lidR']) {
    const l = objekt.getObjectByName(n);
    if (l) l.visible = zu;
  }
}
