// Wesen, die Vision selbst erschafft (world/wesen.json). Sie leben in seiner Stadt, laufen herum,
// schlafen nachts zu Hause und reden mit Vision, wenn sie ihn treffen. Ohne KI, auf allen Geräten gleich.
// Wo ein Wesen gerade ist, rechnet engine/herz.js aus (wesenLage).
import { wesenLage } from './herz.js';

export function erzeugeWesen({ THREE, szene, hilfe, frisch, gueltig, bodenHoehe, kamera }) {
  const gruppe = new THREE.Group();
  szene.add(gruppe);
  let stand = '';
  const schilder = new Map();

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
  function aktualisiere(t, dt, orte) {
    const jetzt = Date.now();
    for (const k of gruppe.children) {
      const w = k.userData.wesen;
      const lage = wesenLage(w, jetzt, orte);
      const [x, z] = gueltig ? gueltig([lage.x, lage.z]) : [lage.x, lage.z];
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
      const text = denkt ? `${w.name ?? w.id} denkt: ${rede.text}` : redet ? `${w.name ?? w.id}: ${rede.text}` : `${w.name ?? w.id}${lage.modus === 'schlafen' ? ' · schläft' : ''}`;
      if (schild.textContent !== text) schild.textContent = text;
      schild.classList.toggle('redet', Boolean(redet));
      schild.classList.toggle('denkt', Boolean(denkt));
      schild.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  }

  return { baue, aktualisiere, sage, denke, wo, gruppe, anzahl: () => gruppe.children.length };
}
