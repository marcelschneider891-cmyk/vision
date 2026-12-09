// Schnee: fällt leise und nur manchmal, am ehesten rund um den kürzesten Tag (21. Dezember).
// Ob es schneit, hängt nur von der Uhrzeit ab: in jedem Zeitfenster von 3 Stunden würfelt ein fester Zufall.
// Wer ?schnee=1 an die Adresse hängt, sieht ihn immer (?schnee=0: nie).
const klemme = (x) => Math.min(1, Math.max(0, x));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Wie wahrscheinlich ist Schnee an diesem Tag? 0 bis 1, im Hochwinter am größten.
export function schneeChance(zeit = Date.now()) {
  const d = new Date(zeit);
  const tag = Math.floor((zeit - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const abstand = Math.min(Math.abs(tag - 355), 365 - Math.abs(tag - 355)); // Tage bis 21.12.
  return klemme(0.55 - abstand / 80) * 0.45; // am kürzesten Tag etwa jedes vierte Fenster, ab 44 Tagen davon weg nie
}
// Wie stark schneit es jetzt? 0 (gar nicht) bis 1; mit weichem Ein- und Ausblenden an den Fensterrändern.
export function schneeStaerke(zeit = Date.now()) {
  const fenster = 3 * 36e5, nr = Math.floor(zeit / fenster);
  const an = (n) => hash(n) < schneeChance(n * fenster + fenster / 2);
  if (!an(nr)) return 0;
  const p = (zeit - nr * fenster) / fenster;
  const rand = Math.min(an(nr - 1) ? 1 : klemme(p / 0.12), an(nr + 1) ? 1 : klemme((1 - p) / 0.12));
  return rand * (0.5 + 0.5 * hash(nr + 7));
}

export function erzeugeSchnee({ THREE, szene, handy = false }) {
  const param = new URLSearchParams(location.search).get('schnee');
  const N = handy ? 700 : 2200, R = 16, H = 14;
  const pos = new Float32Array(N * 3), eig = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (hash(i) - 0.5) * 2 * R; pos[i * 3 + 1] = hash(i + 9000) * H; pos[i * 3 + 2] = (hash(i + 20000) - 0.5) * 2 * R;
    eig[i * 3] = hash(i + 30000) * 6.28; eig[i * 3 + 1] = 0.5 + hash(i + 40000) * 0.7; eig[i * 3 + 2] = 0.6 + hash(i + 50000) * 0.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.5, 'rgba(255,255,255,0.6)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.34, transparent: true, opacity: 0, depthWrite: false, fog: false, sizeAttenuation: true });
  const flocken = new THREE.Points(geo, mat);
  flocken.frustumCulled = false; flocken.visible = false; flocken.name = 'schnee'; flocken.renderOrder = 5;
  szene.add(flocken);
  let staerke = 0;
  // t: Zeit in Sekunden, dt: Sekunden seit zuletzt, mitte: Punkt, um den es schneit (Kamera)
  function bewege(t, dt, mitte) {
    const ziel = param === '1' ? 1 : param === '0' ? 0 : schneeStaerke();
    staerke += (ziel - staerke) * Math.min(1, dt * 0.5);
    flocken.visible = staerke > 0.01;
    if (!flocken.visible) return;
    mat.opacity = 0.6 + 0.4 * staerke;
    const a = geo.attributes.position.array, n = Math.floor(N * (0.25 + 0.75 * staerke));
    geo.setDrawRange(0, n);
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      a[k + 1] -= eig[k + 1] * dt * (0.9 + staerke * 0.5);
      a[k] += Math.sin(t * eig[k + 2] + eig[k]) * dt * 0.25;
      a[k + 2] += Math.cos(t * eig[k + 2] * 0.8 + eig[k]) * dt * 0.2;
      if (a[k + 1] < 0) a[k + 1] += H;
    }
    geo.attributes.position.needsUpdate = true;
    // Die Flockenwolke folgt der Kamera, aber in Rasterschritten, damit sich keine Flocke mit-bewegt.
    flocken.position.set(Math.round(mitte.x / (2 * R)) * 2 * R, 0, Math.round(mitte.z / (2 * R)) * 2 * R);
  }
  return { bewege, staerke: () => staerke };
}
