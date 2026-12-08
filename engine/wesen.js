// Wesen, die Vision selbst erschafft (world/wesen.json). Sie leben in seiner Stadt, laufen herum,
// schlafen nachts zu Hause und reden mit Vision, wenn sie ihn treffen. Ohne KI, auf allen Geräten gleich.
// Wo ein Wesen gerade ist, rechnet engine/herz.js aus (wesenLage).
import * as H from './herz.js';
const wesenLageAlt = (...a) => H.wesenLage(...a);

export function erzeugeWesen({ THREE, szene, hilfe, frisch, gueltig, bodenHoehe, kamera, frei, weltStand, wesenLage = wesenLageAlt }) {
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  let stand = '';
  const schilder = new Map();

  // ---------- Wege um Hindernisse herum ----------
  // Ein Wesen kann nicht fliegen. Ist der gerade Weg versperrt, sucht es auf einem feinen Raster (0,5 m)
  // den kürzesten Weg drumherum. Die Welt ist auf allen Geräten gleich, darum auch der Weg.
  const wege = new Map();
  const ZELLE = 0.5;
  function geradeFrei(a, b) {
    if (!frei) return true;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    for (let i = 0; i <= n; i++) if (!frei(a[0] + (b[0] - a[0]) * (i / n), a[1] + (b[1] - a[1]) * (i / n))) return false;
    return true;
  }
  function sucheWeg(a, b) {
    if (geradeFrei(a, b)) return [a, b];
    const minX = Math.min(a[0], b[0]) - 10, minZ = Math.min(a[1], b[1]) - 10;
    const breit = Math.ceil((Math.abs(a[0] - b[0]) + 20) / ZELLE), tief = Math.ceil((Math.abs(a[1] - b[1]) + 20) / ZELLE);
    const zelle = (p) => [Math.round((p[0] - minX) / ZELLE), Math.round((p[1] - minZ) / ZELLE)];
    const mitte = (i, j) => [minX + i * ZELLE, minZ + j * ZELLE];
    const offen = new Map();
    const istFrei = (i, j) => {
      const k = i * 100000 + j;
      if (!offen.has(k)) { const [x, z] = mitte(i, j); offen.set(k, frei(x, z)); }
      return offen.get(k);
    };
    const [si, sj] = zelle(a), [zi, zj] = zelle(b);
    const key = (i, j) => i * 100000 + j;
    const kosten = new Map([[key(si, sj), 0]]);
    const von = new Map();
    const liste = [[Math.hypot(zi - si, zj - sj), si, sj]];
    let gefunden = false;
    for (let schritte = 0; liste.length && schritte < 8000; schritte++) {
      let best = 0;
      for (let n = 1; n < liste.length; n++) if (liste[n][0] < liste[best][0]) best = n;
      const [, i, j] = liste.splice(best, 1)[0];
      if (i === zi && j === zj) { gefunden = true; break; }
      const g = kosten.get(key(i, j));
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni > breit || nj > tief) continue;
        const ziel = ni === zi && nj === zj;
        if (!ziel && !istFrei(ni, nj)) continue;
        if (di && dj && (!istFrei(i + di, j) || !istFrei(i, j + dj))) continue; // keine Ecken abschneiden
        const ng = g + (di && dj ? 1.414 : 1);
        if (ng >= (kosten.get(key(ni, nj)) ?? Infinity)) continue;
        kosten.set(key(ni, nj), ng);
        von.set(key(ni, nj), [i, j]);
        liste.push([ng + Math.hypot(zi - ni, zj - nj), ni, nj]);
      }
    }
    if (!gefunden) return [a, b];
    const punkte = [b];
    let c = von.get(key(zi, zj));
    while (c && !(c[0] === si && c[1] === sj)) { punkte.push(mitte(c[0], c[1])); c = von.get(key(c[0], c[1])); }
    punkte.push(a);
    punkte.reverse();
    // unnötige Ecken weglassen: direkt zum am weitesten frei sichtbaren Punkt
    const glatt = [punkte[0]];
    let i = 0;
    while (i < punkte.length - 1) {
      let j = punkte.length - 1;
      while (j > i + 1 && !geradeFrei(punkte[i], punkte[j])) j--;
      glatt.push(punkte[j]);
      i = j;
    }
    return glatt;
  }
  function wegFuer(id, takt, a, b) {
    const k = `${id}|${takt}|${weltStand?.() ?? 0}`;
    let weg = wege.get(k);
    if (!weg) {
      const start = gueltig ? gueltig(a) : a, ende = gueltig ? gueltig(b) : b;
      const punkte = sucheWeg(start, ende);
      const laengen = [0];
      for (let n = 1; n < punkte.length; n++) laengen.push(laengen[n - 1] + Math.hypot(punkte[n][0] - punkte[n - 1][0], punkte[n][1] - punkte[n - 1][1]));
      weg = { punkte, laengen };
      wege.set(k, weg);
      if (wege.size > 40) wege.delete(wege.keys().next().value);
    }
    return weg;
  }
  function punktAufWeg({ punkte, laengen }, f) {
    const ganz = laengen[laengen.length - 1];
    if (ganz < 1e-6) return punkte[punkte.length - 1];
    const s = Math.max(0, Math.min(1, f)) * ganz;
    let n = 1;
    while (n < laengen.length - 1 && laengen[n] < s) n++;
    const t = (s - laengen[n - 1]) / Math.max(1e-6, laengen[n] - laengen[n - 1]);
    return [punkte[n - 1][0] + (punkte[n][0] - punkte[n - 1][0]) * t, punkte[n - 1][1] + (punkte[n][1] - punkte[n - 1][1]) * t];
  }

  async function baue(liste) {
    const neuStand = JSON.stringify(liste ?? []);
    if (neuStand === stand) return;
    stand = neuStand;
    gruppe.clear();
    for (const s of schilder.values()) s.remove();
    schilder.clear();
    for (const w of liste ?? []) {
      if (!w?.id || !w.datei) continue;
      try {
        const modul = await import(frisch(`world/${w.datei}`));
        const koerper = await modul.default(THREE, hilfe);
        if (!koerper) continue;
        koerper.scale.setScalar(w.skala ?? 1);
        koerper.userData = { ...koerper.userData, wesen: w, animieren: modul.animieren };
        koerper.traverse((t) => { if (t.isMesh) { t.castShadow = true; t.receiveShadow = true; } });
        const [x = 0, z = 0] = Array.isArray(w.zuhause) ? w.zuhause : [];
        koerper.position.set(x, 0, z);
        gruppe.add(koerper);
        const schild = document.createElement('div');
        schild.className = 'wesen-schild';
        schild.textContent = w.name ?? w.id;
        schild.hidden = true;
        document.body.append(schild);
        schilder.set(w.id, schild);
      } catch (fehler) {
        console.warn(`Wesen "${w.id}" konnte nicht gebaut werden:`, fehler);
      }
    }
  }

  // Was ein Wesen gerade sagt (z. B. bei einer Begegnung mit Vision)
  const sagt = new Map();
  function sage(id, text, sekunden = 8) {
    sagt.set(id, { text, bis: performance.now() + sekunden * 1000, art: 'redet' });
  }
  // Ein eigener Gedanke des Wesens (aus world/innen.json), als Denkblase über seinem Kopf
  function denke(id, text, sekunden = 9) {
    const da = sagt.get(id);
    if (da && da.art === 'redet' && performance.now() < da.bis) return false; // Reden geht vor
    sagt.set(id, { text, bis: performance.now() + sekunden * 1000, art: 'denkt' });
    return true;
  }
  // Wo ist ein Wesen gerade, und was tut es?
  function wo(id) {
    const k = gruppe.children.find((c) => c.userData.wesen?.id === id);
    return k ? { x: k.position.x, z: k.position.z, modus: k.userData.modus ?? null } : null;
  }

  const v = new THREE.Vector3();
  // halt(id): wo ein Wesen gerade festgehalten wird (Haustier frisst am Napf oder macht ein Nickerchen), sonst null
  function aktualisiere(t, dt, orte, halt = () => null) {
    const jetzt = Date.now();
    for (const k of gruppe.children) {
      const w = k.userData.wesen;
      const fest = halt(w.id);
      const lage = fest ? { x: fest.x, z: fest.z, modus: fest.modus, richtung: null } : wesenLage(w, jetzt, orte);
      let x, z;
      if (lage.von && lage.modus !== 'schlafen') {
        // Den Weg um Häuser und andere Dinge herum gehen, statt hindurch
        const weg = wegFuer(w.id, lage.takt, lage.von, lage.nach);
        [x, z] = punktAufWeg(weg, lage.f);
        if (lage.modus === 'gehen') {
          const [x2, z2] = punktAufWeg(weg, Math.min(1, lage.f + 0.02));
          if (Math.hypot(x2 - x, z2 - z) > 0.001) lage.richtung = Math.atan2(x2 - x, z2 - z);
        }
      } else {
        [x, z] = gueltig ? gueltig([lage.x, lage.z]) : [lage.x, lage.z];
      }
      const y = bodenHoehe ? bodenHoehe(x, z) : 0;
      k.position.x += (x - k.position.x) * Math.min(1, dt * 8);
      k.position.z += (z - k.position.z) * Math.min(1, dt * 8);
      k.position.y = y + (lage.modus === 'gehen' ? Math.abs(Math.sin(t * 7)) * 0.05 : 0);
      if (lage.richtung !== null) {
        let d = lage.richtung - k.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        k.rotation.y += d * Math.min(1, dt * 6);
      }
      k.userData.modus = lage.modus;
      try { k.userData.animieren?.(k, t, dt, lage.modus); } catch { /* ein kaputtes Wesen hält die Welt nicht an */ }

      // Namensschild und Sprechblase über dem Kopf
      const schild = schilder.get(w.id);
      if (!schild) continue;
      const rede = sagt.get(w.id);
      const redet = rede && performance.now() < rede.bis;
      v.set(k.position.x, k.position.y + (w.hoehe ?? 1.1) + 0.3, k.position.z);
      const nah = kamera.position.distanceTo(v) < 18;
      v.project(kamera);
      const sichtbar = v.z < 1 && (nah || redet);
      schild.hidden = !sichtbar;
      if (!sichtbar) continue;
      const denkt = redet && rede.art === 'denkt';
      const text = denkt ? (w.haustier ? (/^[a-zäöü]/.test(rede.text) ? `${w.name ?? w.id} ${rede.text}` : `${w.name ?? w.id}: ${rede.text}`) : `${w.name ?? w.id} denkt: ${rede.text}`) : redet ? `${w.name ?? w.id}: ${rede.text}` : `${w.name ?? w.id}${lage.modus === 'schlafen' ? ' · schläft' : ''}`;
      if (schild.textContent !== text) schild.textContent = text;
      schild.classList.toggle('redet', Boolean(redet));
      schild.classList.toggle('denkt', Boolean(denkt));
      schild.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  }

  return { baue, aktualisiere, sage, denke, wo, gruppe, anzahl: () => gruppe.children.length, wegFuer, punktAufWeg };
}
