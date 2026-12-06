// Realistische Oberflächen für Visions Bauwerke.
// Benutzung in einem Ding (world/objekte/…): hilfe.oberflaeche('holz'), hilfe.oberflaeche('stein', { farbe: 0xb0a090, wiederholung: 2 })
// Arten: holz, stein, ziegel, putz, gras, sand, erde, blatt, metall, rost, gold, glas, wasser
// Die Muster werden im Browser gemalt (keine Bilddateien nötig) und bekommen etwas Relief.
// Vision darf diese Datei verändern und neue Arten erfinden.

export function erzeugeWerkstoffe(THREE) {
  const karten = new Map();

  // Zufall mit festem Startwert, damit ein Muster immer gleich aussieht
  function zufall(start) {
    let s = start >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function male(art, malen) {
    if (karten.has(art)) return karten.get(art);
    const groesse = 256;
    const c = document.createElement('canvas');
    c.width = c.height = groesse;
    const g = c.getContext('2d');
    malen(g, groesse, zufall(art.length * 9973 + art.charCodeAt(0)));
    const karte = new THREE.CanvasTexture(c);
    karte.wrapS = karte.wrapT = THREE.RepeatWrapping;
    karte.colorSpace = THREE.SRGBColorSpace;
    karte.anisotropy = 4;
    karten.set(art, karte);
    return karte;
  }

  const flecken = (g, n, z, anzahl, farben, rMin, rMax, alpha = 0.5) => {
    for (let i = 0; i < anzahl; i++) {
      g.globalAlpha = alpha * (0.4 + z() * 0.6);
      g.fillStyle = farben[Math.floor(z() * farben.length)];
      const r = rMin + z() * (rMax - rMin);
      const x = z() * n, y = z() * n;
      for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { // nahtlos kachelbar
        g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;
  };

  const MUSTER = {
    holz(g, n, z) {
      g.fillStyle = '#8b5a33'; g.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += 2) {
        const hell = 0.75 + 0.25 * Math.sin(y * 0.11 + Math.sin(y * 0.031) * 3) + (z() - 0.5) * 0.12;
        g.fillStyle = `rgba(${60 + 70 * hell | 0},${35 + 45 * hell | 0},${18 + 20 * hell | 0},0.55)`;
        g.fillRect(0, y, n, 2);
      }
      for (let i = 0; i < 6; i++) { // Astlöcher
        g.strokeStyle = 'rgba(50,28,12,0.35)';
        const x = z() * n, y = z() * n;
        for (let r = 2; r < 9; r += 2) { g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, Math.PI * 2); g.stroke(); }
      }
    },
    stein(g, n, z) {
      g.fillStyle = '#8d8a84'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 900, ['#6f6c67', '#a6a39c', '#7d7a73', '#9a968e', '#5d5a55'], 1, 7, 0.45);
    },
    ziegel(g, n, z) {
      g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, n, n);
      const h = n / 8, b = n / 4;
      for (let reihe = 0; reihe < 8; reihe++) {
        const versatz = reihe % 2 ? b / 2 : 0;
        for (let x = -b; x < n + b; x += b) {
          const t = 0.8 + z() * 0.35;
          g.fillStyle = `rgb(${150 * t | 0},${62 * t | 0},${44 * t | 0})`;
          g.fillRect(x + versatz + 2, reihe * h + 2, b - 4, h - 4);
        }
      }
    },
    putz(g, n, z) {
      g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 1400, ['#dcd5c7', '#f2ede4', '#d3cbbc'], 0.5, 3, 0.4);
    },
    gras(g, n, z) {
      g.fillStyle = '#4f7d33'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 2600; i++) {
        g.strokeStyle = ['#3d6626', '#6a9a3f', '#5b8b36', '#7fae4e'][Math.floor(z() * 4)];
        g.globalAlpha = 0.7;
        const x = z() * n, y = z() * n;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (z() - 0.5) * 3, y - 3 - z() * 4); g.stroke();
      }
      g.globalAlpha = 1;
    },
    sand(g, n, z) {
      g.fillStyle = '#dcc39b'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 2200, ['#c9ae86', '#ead3ad', '#d2b891'], 0.5, 1.8, 0.5);
    },
    erde(g, n, z) {
      g.fillStyle = '#5e4632'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 1500, ['#4a3626', '#735a42', '#3d2c1f', '#6b543d'], 0.6, 3, 0.5);
    },
    blatt(g, n, z) {
      g.fillStyle = '#3f6e2c'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 500, ['#2f5a20', '#5b8f3a', '#4a7d30', '#6fa04a'], 3, 10, 0.55);
    },
    metall(g, n, z) {
      g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y++) {
        g.fillStyle = `rgba(255,255,255,${z() * 0.08})`; g.fillRect(0, y, n, 1);
        g.fillStyle = `rgba(0,0,0,${z() * 0.06})`; g.fillRect(0, y, n, 1);
      }
    },
    rost(g, n, z) {
      g.fillStyle = '#8a4a26'; g.fillRect(0, 0, n, n);
      flecken(g, n, z, 900, ['#a35a2c', '#6b3519', '#c07a3f', '#5a3a2a'], 1, 6, 0.5);
    },
  };

  const EIGENSCHAFTEN = {
    holz: { roughness: 0.78, metalness: 0, relief: 0.6 },
    stein: { roughness: 0.95, metalness: 0, relief: 1.2 },
    ziegel: { roughness: 0.9, metalness: 0, relief: 1.4 },
    putz: { roughness: 0.95, metalness: 0, relief: 0.5 },
    gras: { roughness: 1, metalness: 0, relief: 0.8 },
    sand: { roughness: 1, metalness: 0, relief: 0.6 },
    erde: { roughness: 1, metalness: 0, relief: 1 },
    blatt: { roughness: 0.75, metalness: 0, relief: 0.6 },
    metall: { roughness: 0.32, metalness: 0.95, relief: 0.15 },
    rost: { roughness: 0.85, metalness: 0.4, relief: 1 },
  };

  return function oberflaeche(art = 'stein', optionen = {}) {
    const { farbe, wiederholung = 1, extra = {} } = optionen;
    if (art === 'glas') {
      return new THREE.MeshPhysicalMaterial({ color: farbe ?? 0xeef6ff, roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 0.3, ior: 1.5, transparent: true, ...extra });
    }
    if (art === 'wasser') {
      return new THREE.MeshPhysicalMaterial({ color: farbe ?? 0x2d7896, roughness: 0.06, metalness: 0, transmission: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.88, ...extra });
    }
    if (art === 'gold') {
      return new THREE.MeshStandardMaterial({ color: farbe ?? 0xd4a937, roughness: 0.22, metalness: 1, ...extra });
    }
    const muster = MUSTER[art] ?? MUSTER.stein;
    const eig = EIGENSCHAFTEN[art] ?? EIGENSCHAFTEN.stein;
    const karte = male(MUSTER[art] ? art : 'stein', muster).clone();
    karte.needsUpdate = true;
    karte.repeat.set(wiederholung, wiederholung);
    return new THREE.MeshStandardMaterial({
      map: karte,
      bumpMap: karte,
      bumpScale: eig.relief,
      color: farbe ?? 0xffffff,
      roughness: eig.roughness,
      metalness: eig.metalness,
      ...extra,
    });
  };
}
