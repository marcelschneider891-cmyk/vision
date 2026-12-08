// Tag und Nacht in Visions Welt, nach der echten deutschen Uhrzeit und Jahreszeit.
// Morgens geht die Sonne auf, mittags ist der Himmel hell und blau, abends glüht er warm (wie früher immer),
// nachts ist es dunkel, Sterne leuchten und ein kühles Mondlicht liegt über der Stadt.
// Im Winter sind die Tage kurz, im Sommer lang (ungefähr wie in Berlin).
//
// Für Dinge in der Welt: hilfe.licht() gibt { tag, nacht, daemmerung } zurück (jeweils 0 bis 1).
// Damit kann z. B. eine Laterne in ihrem animieren() nachts leuchten: material.emissiveIntensity = hilfe.licht().nacht * 2

const STUNDE_MIN = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const UTC_STUNDE = (d) => d.getUTCHours() + d.getUTCMinutes() / 60;
const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const weich = (x) => { const t = klemme(x); return t * t * (3 - 2 * t); };

// Wo steht die Sonne? e: 1 mittags, 0 bei Auf- und Untergang, negativ nachts
export function sonnenstand(zeit = Date.now()) {
  const d = new Date(zeit);
  const [h, m] = STUNDE_MIN.format(d).split(':').map(Number);
  const stunde = h + m / 60;
  const sommerzeit = ((h + m / 60 - UTC_STUNDE(d) + 24) % 24) > 1.5;
  const tagImJahr = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  const jahr = Math.sin((2 * Math.PI * (tagImJahr - 80)) / 365);
  const laenge = 12.2 + 4.6 * jahr;                // Stunden mit Sonne
  const mittag = 12.3 + (sommerzeit ? 1 : 0);
  const aufgang = mittag - laenge / 2;
  const seitAufgang = (stunde - aufgang + 24) % 24;
  const e = seitAufgang < laenge
    ? Math.sin((Math.PI * seitAufgang) / laenge)
    : -Math.sin((Math.PI * (seitAufgang - laenge)) / (24 - laenge));
  const bogen = seitAufgang < laenge ? seitAufgang / laenge : null; // 0 = Osten, 1 = Westen
  const hoechste = 38 + 23.5 * jahr;                // Grad, mittags
  return { e, bogen, hoechste, stunde, aufgang, untergang: aufgang + laenge };
}

// Wie hell ist es? (für Dinge in der Welt)
export function lichtWerte(zeit = Date.now()) {
  const { e } = sonnenstand(zeit);
  const tag = weich((e - 0.05) / 0.35);
  const nacht = weich((-e - 0.02) / 0.2);
  return { tag, nacht, daemmerung: klemme(1 - tag - nacht) };
}

export function erzeugeTageslicht({ THREE, szene, himmel, sterne, hemi, sonne, horizont }) {
  const C = (x) => new THREE.Color(x);
  // Himmelsfarben: [Horizont, Mitte, oben]
  const NACHT = [C(0x1a2340), C(0x121a33), C(0x070b1c)];
  const DAEMMERUNG = [C(0xffe3b8), C(0xf4b6b0), C(0x6f8fd8)];
  const TAG = [C(0xe2eef6), C(0xb3d3f0), C(0x5a8fd8)];
  const farbe = [C(0), C(0), C(0)];
  const richtung = new THREE.Vector3(6, 12, 5);
  const pos = himmel.geometry.attributes.position;
  const farben = himmel.geometry.attributes.color;
  const c = C(0);
  const SONNE_TAG = C(0xfff1d6), SONNE_TIEF = C(0xffb46e), MOND = C(0x9fb2ff);
  const HIMMEL_TAG = C(0xf2f6ff), HIMMEL_NACHT = C(0x6f80b8), GRUND_TAG = C(0xa9b48a), GRUND_NACHT = C(0x2a2a3a);
  let stand = null;

  function mische(ziel, w) {
    for (let i = 0; i < 3; i++) {
      ziel[i].setRGB(0, 0, 0);
      ziel[i].r = NACHT[i].r * w.nacht + DAEMMERUNG[i].r * w.daemmerung + TAG[i].r * w.tag;
      ziel[i].g = NACHT[i].g * w.nacht + DAEMMERUNG[i].g * w.daemmerung + TAG[i].g * w.tag;
      ziel[i].b = NACHT[i].b * w.nacht + DAEMMERUNG[i].b * w.daemmerung + TAG[i].b * w.tag;
    }
  }

  function aktualisiere(zeit = Date.now()) {
    const s = sonnenstand(zeit);
    const w = lichtWerte(zeit);
    const schluessel = `${w.tag.toFixed(3)}|${w.nacht.toFixed(3)}`;
    if (schluessel !== stand) {
      stand = schluessel;
      mische(farbe, w);
      const [unten, mitte, oben] = farbe;
      for (let i = 0; i < pos.count; i++) {
        const h = Math.max(0, pos.getY(i) / 300);
        if (h < 0.35) c.copy(unten).lerp(mitte, h / 0.35);
        else c.copy(mitte).lerp(oben, Math.min(1, (h - 0.35) / 0.55));
        farben.setXYZ(i, c.r, c.g, c.b);
      }
      farben.needsUpdate = true;
      horizont.copy(unten);
      if (szene.fog) szene.fog.color.copy(unten);
      if (szene.background?.isColor) szene.background.copy(unten);
      if (sterne) sterne.userData.helligkeit = 0.15 + w.nacht * 0.85 + w.daemmerung * 0.25;
      hemi.intensity = 0.45 + 1.75 * w.tag + 1.2 * w.daemmerung;
      hemi.color.copy(HIMMEL_NACHT).lerp(HIMMEL_TAG, 1 - w.nacht);
      hemi.groundColor.copy(GRUND_NACHT).lerp(GRUND_TAG, 1 - w.nacht);
      szene.environmentIntensity = 0.04 + 0.1 * (1 - w.nacht);
    }
    // Sonne (oder nachts der Mond) wandert über den Himmel
    if (s.bogen !== null && s.e > -0.02) {
      const hoehe = ((25 + 0.6 * s.hoechste) * Math.max(0.06, s.e) * Math.PI) / 180;
      const az = (s.bogen - 0.5) * Math.PI * 1.1; // Osten links, Süden vorne, Westen rechts
      richtung.set(Math.sin(az) * Math.cos(hoehe), Math.sin(hoehe), Math.cos(az) * Math.cos(hoehe)).multiplyScalar(14);
      sonne.color.copy(SONNE_TIEF).lerp(SONNE_TAG, weich(s.e / 0.45));
      sonne.intensity = 0.25 + 1.95 * weich(s.e / 0.3);
    } else {
      richtung.set(-5, 11, 6); // Mond
      sonne.color.copy(MOND);
      sonne.intensity = 0.32 * w.nacht + 0.25 * (1 - w.nacht);
    }
    return w;
  }

  aktualisiere();
  return { aktualisiere, richtung, licht: () => lichtWerte() };
}
