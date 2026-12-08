// Feste Kameras in Visions Stadt: Man schaltet zwischen festen Blickwinkeln um, wie bei Überwachungskameras,
// und sieht, was Vision, Kiesel und die Katze gerade tun, ohne der Kamera hinterherzulaufen.
// Die Kameras stellen sich von selbst bei Visions Bauwerken auf (dort, wo nichts im Weg ist).
export function erzeugeKameras({ THREE, kamera, schoepfungen, sichtFrei, beiWechsel }) {
  let aktiv = false;
  let nr = 0;
  let liste = [];
  const ziel = new THREE.Vector3();

  const overlay = document.createElement('div');
  overlay.className = 'kamera-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="kamera-oben"><span class="kamera-rec">● REC</span><span class="kamera-name"></span><span class="kamera-uhr"></span></div>
    <div class="kamera-unten">
      <button type="button" class="kamera-zurueck-nr" aria-label="Vorherige Kamera">◀</button>
      <span class="kamera-zahl"></span>
      <button type="button" class="kamera-vor" aria-label="Nächste Kamera">▶</button>
      <button type="button" class="kamera-aus">✕ Zurück zu Vision</button>
    </div>`;
  document.body.append(overlay);
  const nameEl = overlay.querySelector('.kamera-name');
  const uhrEl = overlay.querySelector('.kamera-uhr');
  const zahlEl = overlay.querySelector('.kamera-zahl');
  overlay.querySelector('.kamera-vor').addEventListener('click', () => wechsle(1));
  overlay.querySelector('.kamera-zurueck-nr').addEventListener('click', () => wechsle(-1));
  overlay.querySelector('.kamera-aus').addEventListener('click', () => schalte(false));
  addEventListener('keydown', (e) => {
    if (!aktiv) return;
    if (e.code === 'ArrowRight') wechsle(1);
    else if (e.code === 'ArrowLeft') wechsle(-1);
    else if (e.code === 'Escape') schalte(false);
  });

  // Wo stehen die Kameras? Eine Übersicht und eine bei jedem größeren Bauwerk
  function baueListe() {
    const neu = [{ name: 'Überblick über die Stadt', pos: new THREE.Vector3(22, 17, 20), blick: new THREE.Vector3(5, 0, -2) }];
    const box = new THREE.Box3(), groesse = new THREE.Vector3(), mitte = new THREE.Vector3();
    const kandidaten = [];
    for (const o of schoepfungen.children) {
      const e = o.userData.eintrag;
      if (!e) continue;
      box.setFromObject(o);
      if (box.isEmpty()) continue;
      box.getSize(groesse);
      box.getCenter(mitte);
      const gross = Math.max(groesse.x, groesse.z);
      if (gross < 1.2 || gross > 40 || /laterne|strasse|straße|weg|boden/i.test(`${e.id} ${e.name ?? ''}`)) continue;
      kandidaten.push({ e, mitte: mitte.clone(), gross, hoehe: groesse.y, rot: Number(e.rotation) || 0 });
    }
    kandidaten.sort((a, b) => b.gross - a.gross);
    // ganze Bauwerke als Kisten: eine Kamera soll nicht in oder direkt neben einem anderen Bauwerk stehen
    const kisten = schoepfungen.children.filter((o) => o.userData.eintrag).map((o) => ({ id: o.userData.eintrag.id, box: new THREE.Box3().setFromObject(o) }));
    const strahl = new THREE.Ray(), treffer = new THREE.Vector3();
    const platzFrei = (pos, id, blick) => kisten.every((k) => {
      if (k.id === id || k.box.isEmpty()) return true;
      if (k.box.distanceToPoint(pos) < 1.4) return false;
      // steht ein anderes Bauwerk zwischen Kamera und Ziel? (flache Dinge wie Plätze und Straßen stören nicht)
      if (k.box.max.y < 0.5) return true;
      strahl.origin.copy(blick);
      strahl.direction.copy(pos).sub(blick);
      const laenge = strahl.direction.length();
      strahl.direction.normalize();
      return !(strahl.intersectBox(k.box, treffer) && treffer.distanceTo(blick) < laenge);
    });
    for (const k of kandidaten.slice(0, 9)) {
      const blick = new THREE.Vector3(k.mitte.x, Math.min(k.hoehe * 0.4, 2), k.mitte.z);
      const abstand = 5.5 + k.gross * 1.15, hoch = 3 + k.hoehe * 0.6;
      // am liebsten von vorne (dort, wohin das Bauwerk schaut), sonst schrittweise weiter seitlich
      const vorne = Math.atan2(Math.cos(k.rot), Math.sin(k.rot)) + 0.35;
      let gefunden = null;
      for (let i = 0; i < 13 && !gefunden; i++) {
        const w = vorne + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45;
        const pos = new THREE.Vector3(k.mitte.x + Math.cos(w) * abstand, hoch, k.mitte.z + Math.sin(w) * abstand);
        if (platzFrei(pos, k.e.id, blick) && sichtFrei(pos, blick, k.e.id)) gefunden = pos;
      }
      if (gefunden) neu.push({ name: k.e.name ?? k.e.id, pos: gefunden, blick });
    }
    liste = neu;
  }

  function zeigeName() {
    const k = liste[nr];
    nameEl.textContent = `KAM ${nr + 1} · ${k?.name ?? ''}`;
    zahlEl.textContent = `${nr + 1} / ${liste.length}`;
  }
  function wechsle(richtung) {
    if (!liste.length) baueListe();
    nr = (nr + richtung + liste.length) % liste.length;
    zeigeName();
    beiWechsel?.();
  }
  function schalte(an) {
    aktiv = Boolean(an);
    overlay.hidden = !aktiv;
    document.body.classList.toggle('kamera-an', aktiv);
    if (aktiv) { baueListe(); nr = Math.min(nr, liste.length - 1); zeigeName(); }
    beiWechsel?.(aktiv);
  }

  // Jedes Bild: Kamera an ihren festen Platz stellen
  function aktualisiere() {
    const k = liste[nr];
    if (!k) return;
    kamera.position.copy(k.pos);
    ziel.copy(k.blick);
    kamera.lookAt(ziel);
    uhrEl.textContent = new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  return { schalte, istAktiv: () => aktiv, aktualisiere, neuAufstellen: () => { liste = []; if (aktiv) { baueListe(); zeigeName(); } }, ziel: () => liste[nr]?.blick ?? null };
}
