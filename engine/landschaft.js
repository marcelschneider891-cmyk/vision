// Die Landschaft um Visions Stadt, damit sie aussieht wie in unserer Welt:
// - eine Wiese mit Farbflecken (sattes Grün, trockene Stellen, Klee) statt glattem Sand
// - Grasbüschel, Wildblumen und kleine Steine (viele Kopien eines Teils = "InstancedMesh", damit es flüssig bleibt)
// - Trampelpfade: Wo Vision und Kiesel oft laufen, ist das Gras weg (Wege zwischen den Bauwerken)
// - ein Waldrand rundherum und Hügel am Horizont, die im Dunst verschwinden
// - Wolken, die langsam ziehen
// Alles mit festem Zufall (überall gleich). Vision darf diese Datei verändern und mehr Natur erfinden.

export function erzeugeLandschaft({ THREE, szene, handy = false }) {
  // ---------- fester Zufall und weiches Rauschen ----------
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const glatt = (t) => t * t * (3 - 2 * t);
  function rauschen(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    const u = glatt(xf), v = glatt(zf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * rauschen(x * f, z * f); f *= 2.03; a *= 0.5; } return s; };
  const stufe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return glatt(t); };
  const zufall = (start) => { let s = start >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

  // ---------- Grastextur (fein, hell, wird von den Bodenfarben eingefärbt) ----------
  function malTextur(groesse, malen) {
    const c = document.createElement('canvas'); c.width = c.height = groesse;
    const g = c.getContext('2d'); malen(g, groesse);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const grasTextur = malTextur(512, (g, n) => {
    const z = zufall(4711);
    g.fillStyle = '#c9d4b8'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 14000; i++) {
      const hell = 150 + Math.floor(z() * 105);
      g.strokeStyle = `rgba(${hell - 25},${hell},${hell - 45},${0.35 + z() * 0.4})`;
      g.lineWidth = 0.6 + z() * 0.9;
      const x = z() * n, y = z() * n, l = 3 + z() * 7, w = (z() - 0.5) * 4;
      for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
        g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w * 0.3, y + dy - l * 0.6, x + dx + w, y + dy - l); g.stroke();
      }
    }
  });
  grasTextur.repeat.set(70, 70);
  const wegTextur = malTextur(256, (g, n) => {
    const z = zufall(99);
    // Erde in der Mitte, zum Rand hin durchsichtig (dort wächst wieder Gras)
    for (let y = 0; y < n; y++) {
      const quer = Math.abs(y / n - 0.5) * 2;
      const a = 1 - stufe(0.45, 1, quer + (z() - 0.5) * 0.15);
      g.fillStyle = `rgba(${128 + z() * 20},${104 + z() * 16},${74 + z() * 12},${a})`;
      g.fillRect(0, y, n, 1);
    }
    for (let i = 0; i < 1800; i++) { // Kiesel und Krümel
      const y = n * (0.2 + z() * 0.6), x = z() * n;
      g.fillStyle = ['rgba(90,72,52,0.6)', 'rgba(170,150,120,0.6)', 'rgba(110,92,70,0.5)'][i % 3];
      g.beginPath(); g.arc(x, y, 0.5 + z() * 1.6, 0, Math.PI * 2); g.fill();
    }
  });
  wegTextur.wrapT = THREE.ClampToEdgeWrapping;

  // ---------- Gelände: flache Wiese in der Mitte, Hügel weiter draußen ----------
  const GROESSE = 420, TEILE = handy ? 150 : 220;
  const geo = new THREE.PlaneGeometry(GROESSE, GROESSE, TEILE, TEILE);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const farben = [];
  const c = new THREE.Color();
  const SATT = new THREE.Color(0x5f8f3a), FRISCH = new THREE.Color(0x7aa848), TROCKEN = new THREE.Color(0xa4a35c), KLEE = new THREE.Color(0x4f8a3c);
  const WALD = new THREE.Color(0x35532c), FERNE = new THREE.Color(0x6f8a72);
  const hoehe = (x, z) => {
    const r = Math.hypot(x, z);
    return stufe(58, 105, r) * (4 + 20 * fbm(x * 0.012 + 3, z * 0.012 - 7, 4)) - stufe(40, 58, r) * 0.0;
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = hoehe(x, z);
    pos.setY(i, y);
    const r = Math.hypot(x, z);
    const n1 = fbm(x * 0.06, z * 0.06, 4), n2 = fbm(x * 0.21 + 9, z * 0.21 - 4, 3);
    c.copy(SATT).lerp(FRISCH, stufe(0.35, 0.7, n1));
    c.lerp(TROCKEN, stufe(0.58, 0.78, n2) * 0.55);
    c.lerp(KLEE, stufe(0.62, 0.8, fbm(x * 0.4, z * 0.4, 2)) * 0.4);
    c.lerp(WALD, stufe(50, 85, r) * 0.75);
    c.lerp(FERNE, stufe(90, 180, r) * 0.8);
    farben.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
  geo.computeVertexNormals();
  const boden = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: grasTextur, vertexColors: true, roughness: 0.96, metalness: 0 }));
  boden.receiveShadow = true;
  boden.name = 'landschaft-boden';
  szene.add(boden);

  // ---------- Waldrand und Hügelwälder (instanziert) ----------
  const waelder = new THREE.Group(); waelder.name = 'wald';
  szene.add(waelder);
  {
    const zw = zufall(2026);
    const laub = [], nadel = [];
    const anzahl = handy ? 260 : 520;
    for (let i = 0; i < anzahl; i++) {
      const w = zw() * Math.PI * 2, r = 38 + Math.pow(zw(), 0.7) * 95;
      const x = Math.cos(w) * r, z = Math.sin(w) * r;
      if (fbm(x * 0.05, z * 0.05, 2) < 0.38 && r < 70) continue; // Lichtungen
      const s = 0.8 + zw() * 0.9 + stufe(60, 120, r) * 0.8;
      (zw() < 0.45 ? nadel : laub).push({ x, z, y: hoehe(x, z), s, d: zw() * Math.PI * 2, f: zw() });
    }
    const stammGeo = new THREE.CylinderGeometry(0.12, 0.2, 1, 6); stammGeo.translate(0, 0.5, 0);
    const kroneGeo = new THREE.IcosahedronGeometry(1, 1);
    { const p = kroneGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hash(p.getX(i) * 9, p.getZ(i) * 7 + p.getY(i) * 3) - 0.5) * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } kroneGeo.computeVertexNormals(); }
    const nadelGeo = new THREE.ConeGeometry(1, 2.6, 7); nadelGeo.translate(0, 1.3, 0);
    const stammMat = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
    const laubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const nadelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), achse = new THREE.Vector3(0, 1, 0);
    const staemme = new THREE.InstancedMesh(stammGeo, stammMat, laub.length + nadel.length);
    const kronen = new THREE.InstancedMesh(kroneGeo, laubMat, laub.length * 2);
    const spitzen = new THREE.InstancedMesh(nadelGeo, nadelMat, nadel.length * 2);
    let si = 0, ki = 0, ni = 0;
    const gruen = [0x3f6b2f, 0x4f7d36, 0x5c8a3c, 0x46703a, 0x6b8f3f];
    for (const b of laub) {
      q.setFromAxisAngle(achse, b.d);
      m.compose(pv.set(b.x, b.y - 0.1, b.z), q, sv.set(b.s, b.s * 2.2, b.s)); staemme.setMatrixAt(si++, m);
      for (let k = 0; k < 2; k++) {
        const o = k ? 0.6 : 0;
        m.compose(pv.set(b.x + o * Math.cos(b.d) * b.s, b.y + b.s * (2.6 + k * 0.9), b.z + o * Math.sin(b.d) * b.s), q, sv.set(b.s * (1.7 - k * 0.4), b.s * (1.4 - k * 0.3), b.s * (1.7 - k * 0.4)));
        kronen.setMatrixAt(ki, m); kronen.setColorAt(ki++, c.set(gruen[Math.floor(b.f * gruen.length)]).offsetHSL(0, 0, (k ? 0.04 : 0) - 0.02));
      }
    }
    for (const b of nadel) {
      q.setFromAxisAngle(achse, b.d);
      m.compose(pv.set(b.x, b.y - 0.1, b.z), q, sv.set(b.s * 0.8, b.s * 1.2, b.s * 0.8)); staemme.setMatrixAt(si++, m);
      for (let k = 0; k < 2; k++) {
        m.compose(pv.set(b.x, b.y + b.s * (0.8 + k * 1.4), b.z), q, sv.set(b.s * (1.25 - k * 0.35), b.s * (1.2 - k * 0.2), b.s * (1.25 - k * 0.35)));
        spitzen.setMatrixAt(ni, m); spitzen.setColorAt(ni++, c.set(0x2c4a2a).offsetHSL(0, 0, b.f * 0.06 + k * 0.03));
      }
    }
    for (const im of [staemme, kronen, spitzen]) { im.castShadow = !handy; im.receiveShadow = true; im.frustumCulled = false; waelder.add(im); }
  }

  // ---------- Grasbüschel, Wildblumen und Steinchen (werden neu verteilt, wenn sich die Stadt ändert) ----------
  const details = new THREE.Group(); details.name = 'wiese';
  szene.add(details);
  const halmGeo = (() => {
    // ein Büschel aus 7 gebogenen Halmen
    const teile = [];
    for (let i = 0; i < 7; i++) {
      const h = 0.22 + hash(i, 3) * 0.2, w = (i / 7) * Math.PI * 2, neig = 0.25 + hash(i, 9) * 0.35;
      const g = new THREE.PlaneGeometry(0.035, h, 1, 3);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + h / 2) / h; p.setX(k, p.getX(k) * (1 - t * 0.85)); p.setZ(k, t * t * neig * h); p.setY(k, p.getY(k) + h / 2); }
      g.rotateY(w); g.translate(Math.cos(w) * 0.03, 0, Math.sin(w) * 0.03);
      teile.push(g);
    }
    const n = teile.reduce((s, g) => s + g.attributes.position.count, 0);
    const posArr = new Float32Array(n * 3), idx = [];
    let o = 0;
    for (const g of teile) { posArr.set(g.attributes.position.array, o * 3); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(posArr, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const halmMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  // Wind: die Halmspitzen wiegen sich (kleiner Zusatz im Shader)
  const wind = { value: 0 };
  halmMat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float spitze = clamp(position.y / 0.4, 0.0, 1.0);
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float welle = sin(uWind * 1.7 + wp.x * 0.35 + wp.z * 0.27) + 0.4 * sin(uWind * 3.1 + wp.x * 1.3);
        transformed.x += welle * 0.05 * spitze * spitze;
        transformed.z += welle * 0.025 * spitze * spitze;`);
  };
  const blumeGeo = new THREE.IcosahedronGeometry(0.045, 0); blumeGeo.translate(0, 0.2, 0);
  const stielGeo = new THREE.CylinderGeometry(0.006, 0.008, 0.2, 4); stielGeo.translate(0, 0.1, 0);
  const steinGeo = new THREE.DodecahedronGeometry(0.12, 0); steinGeo.scale(1.2, 0.55, 1);
  const blumeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const stielMat = new THREE.MeshStandardMaterial({ color: 0x4f7a32, roughness: 0.9 });
  const steinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  let pfade = new THREE.Group(); pfade.name = 'pfade'; szene.add(pfade);
  const pfadMat = new THREE.MeshStandardMaterial({ map: wegTextur, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  let stand = '';

  // Trampelpfade: kürzeste Verbindungen zwischen den Bauwerken (ein "Spannbaum"), wie echte Wege entstehen
  function bauePfade(orte, frei) {
    pfade.clear();
    const punkte = orte.filter((o) => o.gross);
    if (punkte.length < 2) return [];
    const drin = [0], kanten = [];
    const rest = new Set(punkte.map((_, i) => i).slice(1));
    while (rest.size) {
      let best = null;
      for (const a of drin) for (const b of rest) { const d = Math.hypot(punkte[a].x - punkte[b].x, punkte[a].z - punkte[b].z); if (!best || d < best.d) best = { a, b, d }; }
      if (!best || best.d > 22) { const n = rest.values().next().value; rest.delete(n); drin.push(n); continue; }
      kanten.push([punkte[best.a], punkte[best.b]]); rest.delete(best.b); drin.push(best.b);
    }
    const segmente = [];
    kanten.forEach(([a, b], i) => {
      // Weg leicht geschwungen, beginnt und endet am Rand der Bauwerke
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      const ux = dx / l, uz = dz / l;
      const start = Math.min(a.r, l * 0.4), ende = Math.max(l - b.r, l * 0.6);
      const kurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x + ux * start, 0, a.z + uz * start),
        new THREE.Vector3(a.x + dx / 2 - uz * (hash(i, 5) - 0.5) * l * 0.25, 0, a.z + dz / 2 + ux * (hash(i, 5) - 0.5) * l * 0.25),
        new THREE.Vector3(a.x + ux * ende, 0, a.z + uz * ende));
      const schritte = Math.max(4, Math.ceil(l * 1.5)), breite = 0.75 + hash(i, 8) * 0.3;
      const p = [], uv = [], idx = [];
      for (let s = 0; s <= schritte; s++) {
        const t = s / schritte, m = kurve.getPoint(t), tan = kurve.getTangent(t);
        const nx = -tan.z, nz = tan.x, b2 = breite * (0.85 + 0.15 * Math.sin(t * 9 + i));
        p.push(m.x + nx * b2, 0.012 + i * 0.0009, m.z + nz * b2, m.x - nx * b2, 0.012 + i * 0.0009, m.z - nz * b2);
        uv.push(t * l / 2, 0, t * l / 2, 1);
        if (s) { const o = (s - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
        segmente.push([m.x, m.z, breite]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const weg = new THREE.Mesh(g, pfadMat); weg.receiveShadow = true; weg.renderOrder = 1;
      pfade.add(weg);
    });
    return segmente;
  }

  // orte: [{ x, z, r, gross }] (Bauwerke), frei(x, z): steht da nichts?
  function aktualisiere(orte = [], frei = () => true) {
    const neu = JSON.stringify(orte.map((o) => [o.x.toFixed(1), o.z.toFixed(1), o.r.toFixed(1)]));
    if (neu === stand) return;
    stand = neu;
    details.clear();
    const segmente = bauePfade(orte, frei);
    const amWeg = (x, z) => segmente.some(([sx, sz, b]) => (sx - x) ** 2 + (sz - z) ** 2 < (b + 0.15) ** 2);
    const z = zufall(777);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), achse = new THREE.Vector3(0, 1, 0);
    const MAX = handy ? 3500 : 9000;
    const halme = new THREE.InstancedMesh(halmGeo, halmMat, MAX);
    let n = 0;
    for (let i = 0; i < MAX * 3 && n < MAX; i++) {
      const w = z() * Math.PI * 2, r = Math.sqrt(z()) * 44;
      const x = Math.cos(w) * r, zz = Math.sin(w) * r;
      const dicht = fbm(x * 0.15, zz * 0.15, 3);
      if (z() > dicht * 1.4 || !frei(x, zz) || amWeg(x, zz)) continue;
      q.setFromAxisAngle(achse, z() * Math.PI * 2);
      const s = 0.7 + z() * 0.8 + dicht * 0.4;
      m.compose(pv.set(x, 0, zz), q, sv.set(s, s * (0.8 + z() * 0.5), s));
      halme.setMatrixAt(n, m);
      c.copy(SATT).lerp(FRISCH, z()).lerp(TROCKEN, stufe(0.58, 0.78, fbm(x * 0.21 + 9, zz * 0.21 - 4, 3)) * 0.6).offsetHSL(0, 0, (z() - 0.5) * 0.08);
      halme.setColorAt(n++, c);
    }
    halme.count = n;
    // Wildblumen in Grüppchen
    const BL = handy ? 260 : 600;
    const blueten = new THREE.InstancedMesh(blumeGeo, blumeMat, BL), stiele = new THREE.InstancedMesh(stielGeo, stielMat, BL);
    const BFARBEN = [0xf4f1e6, 0xf2c744, 0xd85a7f, 0x9a7fd8, 0xffffff, 0xe8833a];
    let b = 0;
    for (let g = 0; g < 90 && b < BL; g++) {
      const w = z() * Math.PI * 2, r = 4 + Math.sqrt(z()) * 38;
      const gx = Math.cos(w) * r, gz = Math.sin(w) * r, farbe = BFARBEN[Math.floor(z() * BFARBEN.length)];
      for (let k = 0; k < 9 && b < BL; k++) {
        const x = gx + (z() - 0.5) * 2.2, zz = gz + (z() - 0.5) * 2.2;
        if (!frei(x, zz) || amWeg(x, zz)) continue;
        const s = 0.7 + z() * 0.7;
        m.compose(pv.set(x, 0, zz), q.setFromAxisAngle(achse, z() * 6), sv.set(s, s * (0.8 + z() * 0.6), s));
        blueten.setMatrixAt(b, m); stiele.setMatrixAt(b, m);
        blueten.setColorAt(b++, c.set(farbe).offsetHSL(0, 0, (z() - 0.5) * 0.06));
      }
    }
    blueten.count = b; stiele.count = b;
    // Steinchen
    const ST = handy ? 80 : 180;
    const steine = new THREE.InstancedMesh(steinGeo, steinMat, ST);
    let s2 = 0;
    for (let i = 0; i < ST * 3 && s2 < ST; i++) {
      const w = z() * Math.PI * 2, r = 3 + Math.sqrt(z()) * 40;
      const x = Math.cos(w) * r, zz = Math.sin(w) * r;
      if (!frei(x, zz)) continue;
      const s = 0.4 + z() * z() * 1.6;
      m.compose(pv.set(x, 0.01, zz), q.setFromAxisAngle(achse, z() * 6), sv.set(s, s, s));
      steine.setMatrixAt(s2, m); steine.setColorAt(s2++, c.set(0x8d8a84).offsetHSL(0.05 * (z() - 0.5), 0.05, (z() - 0.5) * 0.15));
    }
    steine.count = s2;
    for (const im of [halme, blueten, stiele, steine]) { im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; details.add(im); }
  }

  // ---------- Wolken ----------
  const wolken = new THREE.Group(); wolken.name = 'wolken';
  szene.add(wolken);
  {
    const wolkenTextur = malTextur(256, (g, n) => {
      const z = zufall(31);
      g.clearRect(0, 0, n, n);
      for (let i = 0; i < 26; i++) {
        const x = n * (0.2 + z() * 0.6), y = n * (0.42 + (z() - 0.5) * 0.22 + Math.abs(x / n - 0.5) * 0.25), r = n * (0.07 + z() * 0.13);
        const v = g.createRadialGradient(x, y, 0, x, y, r);
        v.addColorStop(0, 'rgba(255,255,255,0.9)'); v.addColorStop(0.6, 'rgba(250,250,252,0.45)'); v.addColorStop(1, 'rgba(240,242,248,0)');
        g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      const unten = g.createLinearGradient(0, n * 0.35, 0, n * 0.7); // unten etwas grauer, wie echte Wolken
      unten.addColorStop(0, 'rgba(0,0,0,0)'); unten.addColorStop(1, 'rgba(150,160,180,0.35)');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = unten; g.fillRect(0, 0, n, n);
    });
    wolkenTextur.wrapS = wolkenTextur.wrapT = THREE.ClampToEdgeWrapping;
    const zw = zufall(5);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.SpriteMaterial({ map: wolkenTextur, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
      const w = new THREE.Sprite(mat);
      const winkel = zw() * Math.PI * 2, r = 50 + zw() * 170;
      w.position.set(Math.cos(winkel) * r, 60 + zw() * 60, Math.sin(winkel) * r);
      const s = 50 + zw() * 60;
      w.scale.set(s, s * 0.55, 1);
      w.userData = { winkel, r, tempo: 0.004 + zw() * 0.004 };
      w.renderOrder = -0.5;
      wolken.add(w);
    }
  }

  // jeden Bildschirm-Moment: Wind und Wolken; licht: { tag, nacht, daemmerung }
  function bewege(t, licht) {
    wind.value = t;
    const nacht = licht?.nacht ?? 0, daemmerung = licht?.daemmerung ?? 0;
    for (const w of wolken.children) {
      w.userData.winkel += w.userData.tempo * 0.016;
      w.position.x = Math.cos(w.userData.winkel) * w.userData.r;
      w.position.z = Math.sin(w.userData.winkel) * w.userData.r;
      w.material.opacity = 0.9 * (1 - nacht * 0.75);
      w.material.color.setRGB(1 - nacht * 0.7, 1 - nacht * 0.68 - daemmerung * 0.12, 1 - nacht * 0.55 - daemmerung * 0.2);
    }
  }
  // weniger Details, wenn der Rechner zu langsam ist
  function setzeDetail(stufeNr) {
    details.visible = stufeNr < 3;
    waelder.children.forEach((im) => { im.castShadow = !handy && stufeNr < 2; });
  }
  return { aktualisiere, bewege, setzeDetail, boden, hoehe };
}
