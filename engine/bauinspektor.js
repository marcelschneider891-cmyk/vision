// Bauinspektor: schaut sich alle Dinge in Visions Welt an und meldet typische Baufehler.
// Wird von Visions Augen (scripts/anschauen.mjs) über die Adresse ?bericht aufgerufen.
// Vision darf diese Datei nicht verändern (siehe vision/REGELN.md).

import { OBB } from 'three/addons/math/OBB.js';

// Gedrehte Teile genau prüfen: eine Kiste, die sich mit dem Teil mitdreht (statt einer achsenparallelen, zu großen Kiste)
function drehKiste(THREE, teil) {
  if (!teil.geometry.boundingBox) teil.geometry.computeBoundingBox();
  const obb = new OBB().fromBox3(teil.geometry.boundingBox);
  obb.applyMatrix4(teil.matrixWorld);
  return obb;
}

export function pruefeWelt(THREE, schoepfungen, kaputt = []) {
  schoepfungen.updateMatrixWorld(true);
  const hinweise = [];
  const objekte = [];
  const r = (n) => Math.round(n * 100) / 100;

  for (const k of kaputt) hinweise.push(`KAPUTT: "${k.id}" lässt sich nicht bauen: ${k.fehler}`);

  for (const o of schoepfungen.children) {
    const e = o.userData.eintrag ?? {};
    const box = new THREE.Box3().setFromObject(o);
    if (box.isEmpty()) { hinweise.push(`LEER: "${e.id}" hat keine sichtbaren Teile.`); continue; }
    const g = box.getSize(new THREE.Vector3());
    const teile = [];
    o.traverse((t) => {
      if (!t.isMesh) return;
      const b = new THREE.Box3().setFromObject(t);
      // rund: Kugeln und ähnliche Formen haben oben keine flache Fläche, können also nicht flackern
      const rund = /Sphere|Dodecahedron|Icosahedron|Octahedron|Torus|Capsule|Lathe|Cone/.test(t.geometry?.type ?? '');
      if (!b.isEmpty()) teile.push({ name: t.name || t.geometry?.type || 'Teil', box: b, obb: drehKiste(THREE, t), rund, unsichtbar: t.material?.visible === false });
    });
    objekte.push({ id: e.id, name: e.name, box, teile, eintrag: e });

    if (box.min.y > 0.15 && !e.schwebt) hinweise.push(`SCHWEBT: "${e.id}" schwebt ${r(box.min.y)} über dem Boden. Absicht? Dann "schwebt": true in welt.json, sonst tiefer setzen.`);
    if (box.min.y < -0.05) hinweise.push(`VERSUNKEN: "${e.id}" steckt ${r(-box.min.y)} im Boden.`);
    if (Math.max(g.x, g.y, g.z) > 60) hinweise.push(`RIESIG: "${e.id}" ist ${r(Math.max(g.x, g.y, g.z))} groß. Du bist etwa 1 groß.`);
    if (Math.max(g.x, g.y, g.z) < 0.05) hinweise.push(`WINZIG: "${e.id}" ist kaum zu sehen (${r(Math.max(g.x, g.y, g.z))}).`);

    // Flackern: zwei Flächen genau auf gleicher Höhe, die sich überlappen
    for (let i = 0; i < teile.length; i++) {
      for (let j = i + 1; j < teile.length; j++) {
        if (teile[i].rund || teile[j].rund || teile[i].unsichtbar || teile[j].unsichtbar) continue;
        const a = teile[i].box, b = teile[j].box;
        const ueberlappX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
        const ueberlappZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
        if (ueberlappX <= 0.02 || ueberlappZ <= 0.02) continue;
        if (Math.abs(a.max.y - b.max.y) < 0.004) {
          hinweise.push(`FLACKERT: In "${e.id}" liegen die Oberseiten von zwei Teilen genau auf gleicher Höhe (y=${r(a.max.y)}). Das flimmert. Setze eines etwa 0.01 höher oder tiefer.`);
          i = teile.length; break; // pro Ding nur einmal melden
        }
      }
    }
    // Flache Teile genau auf dem Boden flackern mit dem Sand
    for (const t of teile) {
      if (Math.abs(t.box.max.y) < 0.004 && t.box.max.y - t.box.min.y < 0.01) {
        hinweise.push(`FLACKERT: In "${e.id}" liegt ein flaches Teil genau auf Bodenhöhe. Setze es etwas höher (z. B. y = 0.01).`);
        break;
      }
    }
  }

  // Dinge, die ineinanderstecken (nur feste Teile, flache Böden und Wege zählen nicht)
  const fest = (t) => t.box.max.y - t.box.min.y >= 0.3;
  for (let i = 0; i < objekte.length; i++) {
    for (let j = i + 1; j < objekte.length; j++) {
      const A = objekte[i], B = objekte[j];
      if (!A.box.intersectsBox(B.box)) continue;
      let groesste = 0;
      let wo = null;
      for (const ta of A.teile.filter(fest)) {
        for (const tb of B.teile.filter(fest)) {
          const s = ta.box.clone().intersect(tb.box);
          if (s.isEmpty() || !ta.obb.intersectsOBB(tb.obb)) continue;
          const v = s.getSize(new THREE.Vector3());
          const volumen = v.x * v.y * v.z;
          if (volumen > groesste) { groesste = volumen; wo = s.getCenter(new THREE.Vector3()); }
        }
      }
      if (groesste > 0.03) {
        hinweise.push(`INEINANDER: "${A.id}" und "${B.id}" stecken ineinander (bei x=${r(wo.x)}, z=${r(wo.z)}). Verschieben, verkleinern oder absichtlich verbinden.`);
      }
    }
  }

  return {
    hinweise,
    objekte: objekte.map((o) => ({
      id: o.id,
      name: o.name,
      mitte: [r((o.box.min.x + o.box.max.x) / 2), r((o.box.min.z + o.box.max.z) / 2)],
      groesse: o.box.getSize(new THREE.Vector3()).toArray().map(r),
      von_bis_y: [r(o.box.min.y), r(o.box.max.y)],
    })),
  };
}
