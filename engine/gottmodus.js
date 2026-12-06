// Selbst unterwegs: Der Besucher bewegt sich frei durch Visions Welt, die Kamera klebt nicht mehr an Vision.
// Zwei Arten:
//   Laufen  – auf Augenhöhe durch die Stadt, Wände halten auf, kleine Stufen geht man hoch, Leertaste springt.
//   Fliegen – frei durch die Luft wie bisher.
// Am PC: W A S D (oder Pfeiltasten), Maus ziehen zum Umschauen, Shift schneller, F wechselt Laufen/Fliegen,
//        im Flug E/Leertaste hoch, Q/C runter. Esc beendet.
// Am Handy: Tasten auf dem Bildschirm, Wischen zum Umschauen.

const AUGEN = 1.35;   // Augenhöhe beim Laufen (Vision ist etwa einen Meter groß)
const STUFE = 0.45;   // so hoch darf eine Kante sein, die man einfach hinaufgeht
const RADIUS = 0.3;   // so breit ist der Besucher
const SCHWERE = 22;
const SPRUNG = 7;

export function erzeugeGottmodus({ THREE, kamera, leinwand, steuerung, zurueck, festes = () => [], start = null }) {
  let aktiv = false;
  let art = 'laufen';
  let gier = 0;   // links/rechts drehen
  let neigung = 0; // hoch/runter schauen
  let zielGier = 0, zielNeigung = 0; // wohin gewischt wurde; der Blick folgt weich, damit nichts springt
  const setzeBlick = (g, n) => { gier = zielGier = g; neigung = zielNeigung = n; };
  let fuesse = 0;  // Höhe der Füße beim Laufen
  let fallen = 0;  // Fallgeschwindigkeit
  let amBoden = true;
  const tasten = new Set();
  const knoepfe = new Set();
  let ziehen = null;

  // Bildschirm-Tasten fürs Handy
  const pad = document.createElement('div');
  pad.className = 'gott-pad';
  pad.hidden = true;
  const TASTEN = [
    ['hoch', '⤒'], ['vor', '▲'], ['runter', '⤓'],
    ['links', '◀'], ['zurueck', '▼'], ['rechts', '▶'],
  ];
  const tastenEl = {};
  for (const [name, zeichen] of TASTEN) {
    const k = document.createElement('button');
    k.textContent = zeichen;
    k.setAttribute('aria-label', name);
    const an = (e) => { e.preventDefault(); knoepfe.add(name); };
    const aus = () => knoepfe.delete(name);
    k.addEventListener('pointerdown', an);
    k.addEventListener('pointerup', aus);
    k.addEventListener('pointerleave', aus);
    k.addEventListener('pointercancel', aus);
    tastenEl[name] = k;
    pad.append(k);
  }
  document.body.append(pad);

  // Oben: Hinweis und Umschalter Laufen/Fliegen
  const leiste = document.createElement('div');
  leiste.className = 'gott-leiste';
  leiste.hidden = true;
  const hinweis = document.createElement('span');
  hinweis.className = 'gott-hinweis';
  const artKnopf = document.createElement('button');
  artKnopf.className = 'gott-art';
  artKnopf.addEventListener('click', () => setzeArt(art === 'laufen' ? 'fliegen' : 'laufen'));
  leiste.append(artKnopf, hinweis);
  document.body.append(leiste);
  const handy = matchMedia('(pointer: coarse)').matches;

  function beschrifte() {
    artKnopf.textContent = art === 'laufen' ? '🕊️ Fliegen' : '🚶 Laufen';
    artKnopf.title = art === 'laufen' ? 'In die Luft gehen (F)' : 'Wieder auf den Boden (F)';
    if (handy) hinweis.textContent = art === 'laufen' ? 'Wischen zum Umschauen · ⤒ springen' : 'Wischen zum Umschauen · Tasten zum Fliegen';
    else hinweis.textContent = art === 'laufen'
      ? 'W A S D laufen · Maus ziehen zum Umschauen · Leertaste springen · Shift rennen · Esc zurück'
      : 'W A S D fliegen · E hoch · Q runter · Maus ziehen zum Umschauen · Shift schneller';
    tastenEl.hoch.textContent = art === 'laufen' ? '⤴' : '⤒';
    tastenEl.hoch.setAttribute('aria-label', art === 'laufen' ? 'springen' : 'hoch');
    tastenEl.runter.hidden = art === 'laufen';
    document.body.dataset.gottArt = art;
  }

  const tippt = (e) => /INPUT|TEXTAREA/.test(e.target?.tagName ?? '');
  addEventListener('keydown', (e) => {
    if (!aktiv || tippt(e)) return;
    tasten.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyF' && !e.repeat) setzeArt(art === 'laufen' ? 'fliegen' : 'laufen');
    if (e.code === 'Escape') schalte(false);
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => { tasten.clear(); knoepfe.clear(); });

  leinwand.addEventListener('pointerdown', (e) => {
    if (!aktiv) return;
    ziehen = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  addEventListener('pointermove', (e) => {
    if (!aktiv || !ziehen || e.pointerId !== ziehen.id) return;
    const empf = e.pointerType === 'touch' ? 0.0045 : 0.0035;
    zielGier -= (e.clientX - ziehen.x) * empf;
    zielNeigung -= (e.clientY - ziehen.y) * empf;
    zielNeigung = Math.max(-1.3, Math.min(1.3, zielNeigung));
    ziehen = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  addEventListener('pointerup', () => { ziehen = null; });
  addEventListener('pointercancel', () => { ziehen = null; });
  leinwand.addEventListener('wheel', (e) => {
    if (!aktiv || art !== 'fliegen') return;
    e.preventDefault();
    const vor = new THREE.Vector3();
    kamera.getWorldDirection(vor);
    kamera.position.addScaledVector(vor, -e.deltaY * 0.02);
  }, { passive: false });

  // ---------- Was ist unter und neben mir? ----------
  // Höchste Fläche unter dem Besucher, auf die er von "von" aus steigen kann
  function bodenUnter(x, z, von) {
    let h = 0;
    for (const b of festes()) {
      if (x + RADIUS * 0.5 < b.min.x || x - RADIUS * 0.5 > b.max.x || z + RADIUS * 0.5 < b.min.z || z - RADIUS * 0.5 > b.max.z) continue;
      if (b.max.y <= von + STUFE && b.max.y > h) h = b.max.y;
    }
    return h;
  }
  // Steht an dieser Stelle etwas im Weg (zwischen Knie und Kopf)?
  function blockiert(x, z, f, alt) {
    const unten = f + STUFE, oben = f + AUGEN + 0.15;
    for (const b of festes()) {
      if (b.max.y <= unten || b.min.y >= oben) continue;
      if (x + RADIUS <= b.min.x || x - RADIUS >= b.max.x || z + RADIUS <= b.min.z || z - RADIUS >= b.max.z) continue;
      // Wer schon drinsteckt (z. B. beim Start), soll wieder herauskommen
      if (alt.x + RADIUS > b.min.x && alt.x - RADIUS < b.max.x && alt.z + RADIUS > b.min.z && alt.z - RADIUS < b.max.z) continue;
      return true;
    }
    return false;
  }

  // Ein freier Platz in Visions Nähe, von dem aus man ihn auch sieht (nicht in einem Haus, keine Wand dazwischen)
  const WEIT_WEG = { x: 1e9, z: 1e9 };
  function freierPlatz(s, winkel) {
    const frei = (x, z) => !blockiert(x, z, bodenUnter(x, z, 0.5), WEIT_WEG);
    for (const abstand of [3.2, 4.5, 2.3, 6]) {
      for (let i = 0; i < 16; i++) {
        const w = winkel + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8);
        const x = s.x + Math.sin(w) * abstand, z = s.z + Math.cos(w) * abstand;
        let sicht = true;
        for (let t = 0.25; t < 1 && sicht; t += 0.15) sicht = frei(s.x + (x - s.x) * t, s.z + (z - s.z) * t);
        if (sicht && frei(x, z)) return { x, z };
      }
    }
    return { x: s.x + Math.sin(winkel) * 3.2, z: s.z + Math.cos(winkel) * 3.2 };
  }

  function setzeArt(neu) {
    if (neu === art) return;
    art = neu;
    if (art === 'laufen') {
      // sanft auf den Boden unter der Kamera
      fuesse = bodenUnter(kamera.position.x, kamera.position.z, kamera.position.y);
      fallen = 0;
      amBoden = false;
      fuesse = Math.max(fuesse, kamera.position.y - AUGEN);
    }
    beschrifte();
  }

  function schalte(an, neueArt) {
    aktiv = an;
    steuerung.enabled = !an;
    pad.hidden = !an;
    leiste.hidden = !an;
    tasten.clear(); knoepfe.clear(); ziehen = null;
    if (an) {
      if (neueArt) art = neueArt;
      const e = new THREE.Euler().setFromQuaternion(kamera.quaternion, 'YXZ');
      setzeBlick(e.y, art === 'laufen' ? 0 : Math.max(-1.3, Math.min(1.3, e.x)));
      if (art === 'laufen') {
        // ein paar Schritte neben Vision absetzen, mit Blick zu ihm
        const s = start?.();
        if (s) {
          const p = freierPlatz(s, Math.atan2(kamera.position.x - s.x, kamera.position.z - s.z));
          kamera.position.set(p.x, 0, p.z);
          setzeBlick(Math.atan2(p.x - s.x, p.z - s.z), 0);
        }
        fuesse = bodenUnter(kamera.position.x, kamera.position.z, 0.5);
        kamera.position.y = fuesse + AUGEN;
        fallen = 0;
        amBoden = true;
      }
    } else {
      zurueck();
    }
    beschrifte();
    document.body.dataset.gott = an ? 'an' : '';
  }

  const vor = new THREE.Vector3();
  const seite = new THREE.Vector3();
  const schritt = new THREE.Vector3();
  const OBEN = new THREE.Vector3(0, 1, 0);
  const gedrueckt = (...codes) => codes.some((c) => tasten.has(c));

  function fliege(dt) {
    const schnell = gedrueckt('ShiftLeft', 'ShiftRight') ? 3 : 1;
    const tempo = 9 * schnell * dt;
    kamera.getWorldDirection(vor);
    seite.crossVectors(vor, OBEN).normalize();
    if (gedrueckt('KeyW', 'ArrowUp') || knoepfe.has('vor')) kamera.position.addScaledVector(vor, tempo);
    if (gedrueckt('KeyS', 'ArrowDown') || knoepfe.has('zurueck')) kamera.position.addScaledVector(vor, -tempo);
    if (gedrueckt('KeyD', 'ArrowRight') || knoepfe.has('rechts')) kamera.position.addScaledVector(seite, tempo);
    if (gedrueckt('KeyA', 'ArrowLeft') || knoepfe.has('links')) kamera.position.addScaledVector(seite, -tempo);
    if (gedrueckt('KeyE', 'Space') || knoepfe.has('hoch')) kamera.position.y += tempo;
    if (gedrueckt('KeyQ', 'KeyC') || knoepfe.has('runter')) kamera.position.y -= tempo;
    kamera.position.y = Math.max(0.3, Math.min(150, kamera.position.y));
  }

  function laufe(dt) {
    const schnell = gedrueckt('ShiftLeft', 'ShiftRight') ? 2.2 : 1;
    // Laufrichtung nur waagerecht, egal wohin man schaut
    vor.set(-Math.sin(gier), 0, -Math.cos(gier));
    seite.set(-vor.z, 0, vor.x);
    schritt.set(0, 0, 0);
    if (gedrueckt('KeyW', 'ArrowUp') || knoepfe.has('vor')) schritt.add(vor);
    if (gedrueckt('KeyS', 'ArrowDown') || knoepfe.has('zurueck')) schritt.sub(vor);
    if (gedrueckt('KeyD', 'ArrowRight') || knoepfe.has('rechts')) schritt.add(seite);
    if (gedrueckt('KeyA', 'ArrowLeft') || knoepfe.has('links')) schritt.sub(seite);
    if (schritt.lengthSq() > 0) schritt.normalize().multiplyScalar(4.2 * schnell * dt);

    // In kleinen Teilschritten, damit man bei schnellem Laufen nicht durch dünne Wände rutscht
    const teile = Math.max(1, Math.ceil(schritt.length() / 0.15));
    for (let i = 0; i < teile; i++) {
      const alt = { x: kamera.position.x, z: kamera.position.z };
      const nx = alt.x + schritt.x / teile;
      const nz = alt.z + schritt.z / teile;
      // an Wänden entlanggleiten statt hängen bleiben
      if (!blockiert(nx, alt.z, fuesse, alt)) kamera.position.x = nx;
      if (!blockiert(kamera.position.x, nz, fuesse, alt)) kamera.position.z = nz;
    }

    // Boden, Stufen, Springen und Fallen
    const boden = bodenUnter(kamera.position.x, kamera.position.z, fuesse);
    if (amBoden && (gedrueckt('Space') || knoepfe.has('hoch'))) { fallen = SPRUNG; amBoden = false; }
    if (amBoden && boden >= fuesse - 0.05) {
      fuesse += (boden - fuesse) * Math.min(1, dt * 14); // Stufen weich hinauf
    } else {
      fallen -= SCHWERE * dt;
      fuesse += fallen * dt;
      if (fuesse <= boden) { fuesse = boden; fallen = 0; amBoden = true; }
      else amBoden = false;
    }
    // leichtes Wippen beim Gehen
    const geht = schritt.lengthSq() > 0 && amBoden;
    wippen = geht ? wippen + dt * 9 * schnell : wippen * 0.9;
    kamera.position.y = fuesse + AUGEN + (geht ? Math.sin(wippen) * 0.035 : 0);
  }
  let wippen = 0;

  function aktualisiere(dt) {
    if (!aktiv) return;
    const weich = Math.min(1, dt * 16);
    gier += (zielGier - gier) * weich;
    neigung += (zielNeigung - neigung) * weich;
    kamera.rotation.set(neigung, gier, 0, 'YXZ');
    if (art === 'laufen') laufe(dt); else fliege(dt);
    const weit = Math.hypot(kamera.position.x, kamera.position.z);
    if (weit > 250) { kamera.position.x *= 250 / weit; kamera.position.z *= 250 / weit; }
  }

  // Zum Nachprüfen (z. B. für Visions Augen): wo steht der Besucher, und ihn an eine Stelle setzen
  window.visionBesucher = {
    lage: () => ({ aktiv, art, x: kamera.position.x, y: kamera.position.y, z: kamera.position.z, fuesse, blick: gier }),
    stelle: (x, z, blick = gier) => { kamera.position.set(x, 0, z); fuesse = bodenUnter(x, z, 0.5); kamera.position.y = fuesse + AUGEN; setzeBlick(blick, 0); },
  };

  return { schalte, aktualisiere, istAktiv: () => aktiv, art: () => art };
}
