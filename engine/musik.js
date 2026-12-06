// Ein kleiner Synthesizer, der Visions Musikstücke abspielt.
// Format eines Stücks (JSON):
// {
//   "titel": "Erstes Licht",
//   "bpm": 92,
//   "spuren": [
//     { "instrument": "klavier", "lautstaerke": 0.8, "noten": [["C4", 0, 1], ["E4", 1, 1], ["G4", 2, 2]] },
//     { "instrument": "trommel", "noten": [["kick", 0, 1], ["hihat", 0.5, 0.5], ["snare", 1, 1]] }
//   ]
// }
// Jede Note: [Tonhöhe, Start in Schlägen, Dauer in Schlägen]. Akkorde: mehrere Noten mit gleichem Start.
// Instrumente: klavier, synth, bass, pad, glocke, pluck, trommel (kick, snare, hihat, clap)

let ctx = null;

// Muss direkt in einem Klick aufgerufen werden: Handys erlauben Ton nur nach einer Berührung.
export function weckeTon() {
  ctx = ctx ?? new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

function frequenz(ton) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(ton).trim());
  if (!m) return null;
  const basis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 }[m[1].toUpperCase()];
  const vorz = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  const midi = (Number(m[3]) + 1) * 12 + basis + vorz;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const KLANG = {
  klavier: { welle: 'triangle', a: 0.005, d: 0.9, s: 0.0, r: 0.4, filter: 3200, oberton: 0.25 },
  synth:   { welle: 'sawtooth', a: 0.02, d: 0.3, s: 0.6, r: 0.3, filter: 2200, oberton: 0 },
  bass:    { welle: 'square', a: 0.01, d: 0.2, s: 0.7, r: 0.15, filter: 700, oberton: 0 },
  pad:     { welle: 'sawtooth', a: 0.6, d: 0.5, s: 0.8, r: 1.4, filter: 1200, oberton: 0, verstimmt: true },
  glocke:  { welle: 'sine', a: 0.002, d: 1.6, s: 0.0, r: 1.0, filter: 8000, oberton: 0.5, faktor: 2.76 },
  pluck:   { welle: 'triangle', a: 0.002, d: 0.25, s: 0.0, r: 0.2, filter: 2600, oberton: 0.15 },
};

function spieleTon(ziel, instrument, f, start, dauer, laut) {
  const k = KLANG[instrument] ?? KLANG.klavier;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = k.filter;
  const huelle = ctx.createGain();
  huelle.gain.value = 0;
  filter.connect(huelle).connect(ziel);

  const osz = [];
  const neu = (typ, fr, pegel) => {
    const o = ctx.createOscillator();
    o.type = typ;
    o.frequency.value = fr;
    const g = ctx.createGain();
    g.gain.value = pegel;
    o.connect(g).connect(filter);
    osz.push(o);
  };
  neu(k.welle, f, 1);
  if (k.verstimmt) { neu(k.welle, f * 1.006, 0.7); neu(k.welle, f * 0.994, 0.7); }
  if (k.oberton) neu('sine', f * (k.faktor ?? 2), k.oberton);

  const g = huelle.gain;
  const spitze = 0.18 * laut;
  const ende = start + Math.max(dauer, k.a + 0.01);
  g.setValueAtTime(0, start);
  g.linearRampToValueAtTime(spitze, start + k.a);
  g.setTargetAtTime(spitze * k.s, start + k.a, k.d / 3);
  g.setValueAtTime(g.value, ende);
  g.cancelScheduledValues(ende);
  g.setTargetAtTime(0, ende, k.r / 3);

  for (const o of osz) { o.start(start); o.stop(ende + k.r * 2); }
}

function spieleTrommel(ziel, art, start, laut) {
  const g = ctx.createGain();
  g.connect(ziel);
  if (art === 'kick') {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(140, start);
    o.frequency.exponentialRampToValueAtTime(40, start + 0.18);
    g.gain.setValueAtTime(0.7 * laut, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
    o.connect(g);
    o.start(start);
    o.stop(start + 0.4);
    return;
  }
  const laenge = art === 'hihat' ? 0.06 : 0.2;
  const puffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * laenge), ctx.sampleRate);
  const daten = puffer.getChannelData(0);
  for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
  const quelle = ctx.createBufferSource();
  quelle.buffer = puffer;
  const filter = ctx.createBiquadFilter();
  filter.type = art === 'hihat' ? 'highpass' : 'bandpass';
  filter.frequency.value = art === 'hihat' ? 7000 : art === 'clap' ? 1500 : 1800;
  quelle.connect(filter).connect(g);
  g.gain.setValueAtTime((art === 'hihat' ? 0.15 : 0.35) * laut, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + laenge);
  quelle.start(start);
}

// Spielt ein Stück ab. Gibt eine Funktion zurück, die das Stück anhält.
export function spieleStueck(stueck) {
  weckeTon();
  const master = ctx.createGain();
  master.gain.value = 1.3;
  const hall = ctx.createDelay();
  hall.delayTime.value = 0.23;
  const rueck = ctx.createGain();
  rueck.gain.value = 0.22;
  master.connect(ctx.destination);
  master.connect(hall).connect(rueck).connect(hall);
  rueck.connect(ctx.destination);

  const schlag = 60 / Math.max(30, Math.min(240, Number(stueck.bpm) || 100));
  const anfang = ctx.currentTime + 0.1;
  let laenge = 0;
  for (const spur of stueck.spuren ?? []) {
    const laut = Math.max(0, Math.min(1.5, spur.lautstaerke ?? 0.8));
    for (const note of spur.noten ?? []) {
      const [ton, beginn, dauer = 1] = note;
      const s = anfang + Number(beginn) * schlag;
      const d = Number(dauer) * schlag;
      laenge = Math.max(laenge, Number(beginn) + Number(dauer));
      if (spur.instrument === 'trommel') spieleTrommel(master, ton, s, laut);
      else {
        const f = frequenz(ton);
        if (f) spieleTon(master, spur.instrument, f, s, d, laut);
      }
    }
  }
  const dauerSek = laenge * schlag + 2;
  return {
    dauer: dauerSek,
    stopp: () => { master.disconnect(); rueck.disconnect(); },
  };
}
