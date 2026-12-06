// Gott-Modus: Der Besucher fliegt frei durch Visions Welt.
// Am PC: W A S D (oder Pfeiltasten) zum Fliegen, E/Leertaste hoch, Q/C runter, Maus ziehen zum Umschauen,
// Shift für schneller. Am Handy: Tasten auf dem Bildschirm, Wischen zum Umschauen.

export function erzeugeGottmodus({ THREE, kamera, leinwand, steuerung, zurueck }) {
  let aktiv = false;
  let gier = 0;   // links/rechts drehen
  let neigung = 0; // hoch/runter schauen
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
    pad.append(k);
  }
  document.body.append(pad);

  const hinweis = document.createElement('div');
  hinweis.className = 'gott-hinweis';
  hinweis.hidden = true;
  hinweis.textContent = matchMedia('(pointer: coarse)').matches
    ? 'Wischen zum Umschauen · Tasten zum Fliegen'
    : 'W A S D fliegen · E hoch · Q runter · Maus ziehen zum Umschauen · Shift schneller';
  document.body.append(hinweis);

  const tippt = (e) => /INPUT|TEXTAREA/.test(e.target?.tagName ?? '');
  addEventListener('keydown', (e) => {
    if (!aktiv || tippt(e)) return;
    tasten.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Escape') schalte(false);
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => { tasten.clear(); knoepfe.clear(); });

  leinwand.addEventListener('pointerdown', (e) => {
    if (!aktiv) return;
    ziehen = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', (e) => {
    if (!aktiv || !ziehen) return;
    const empf = e.pointerType === 'touch' ? 0.006 : 0.004;
    gier -= (e.clientX - ziehen.x) * empf;
    neigung -= (e.clientY - ziehen.y) * empf;
    neigung = Math.max(-1.45, Math.min(1.45, neigung));
    ziehen = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointerup', () => { ziehen = null; });
  leinwand.addEventListener('wheel', (e) => {
    if (!aktiv) return;
    e.preventDefault();
    const vor = new THREE.Vector3();
    kamera.getWorldDirection(vor);
    kamera.position.addScaledVector(vor, -e.deltaY * 0.02);
  }, { passive: false });

  function schalte(an) {
    aktiv = an;
    steuerung.enabled = !an;
    pad.hidden = !an;
    hinweis.hidden = !an;
    tasten.clear(); knoepfe.clear(); ziehen = null;
    if (an) {
      const e = new THREE.Euler().setFromQuaternion(kamera.quaternion, 'YXZ');
      gier = e.y;
      neigung = e.x;
    } else {
      zurueck();
    }
    document.body.dataset.gott = an ? 'an' : '';
  }

  const vor = new THREE.Vector3();
  const seite = new THREE.Vector3();
  const OBEN = new THREE.Vector3(0, 1, 0);
  function aktualisiere(dt) {
    if (!aktiv) return;
    kamera.rotation.set(neigung, gier, 0, 'YXZ');
    const gedrueckt = (...codes) => codes.some((c) => tasten.has(c));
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
    const weit = Math.hypot(kamera.position.x, kamera.position.z);
    if (weit > 250) kamera.position.multiplyScalar(250 / weit);
  }

  return { schalte, aktualisiere, istAktiv: () => aktiv };
}
