// Malerei: macht aus einem SVG-Bild von Vision oder Kiesel ein Gemälde, das wie echt gemalt aussieht.
// Das Bild selbst bleibt, wie es gemalt wurde. Beim Anzeigen kommen Pinselstriche, Leinwand oder Papier, Farbverlauf an den Kanten,
// Firnis-Glanz und eine leichte Vignette dazu. Die Technik wählt der Maler selbst:
//   im Bild: <svg data-technik="aquarell" …>   oder im Eintrag: "technik": "aquarell"
//   oel (Standard), aquarell, kohle, pastell, roh (ohne Veredelung)
// Vision darf diese Datei verändern und neue Techniken erfinden.

export const TECHNIKEN = ['oel', 'aquarell', 'kohle', 'pastell', 'roh'];

function zahlAus(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 997 + 1;
}

// Die Filter je Technik. W und H: Größe des Bildes (viewBox), damit Pinsel und Leinwand passend groß sind.
function filter(id, technik, s, W) {
  const k = W / 200; // Maßstab: Bilder sind meist 200 breit
  const f = (x) => (x / k).toFixed(4); // Frequenzen kleiner, wenn das Bild größer ist
  if (technik === 'aquarell') return `
    <filter id="${id}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.022)}" numOctaves="3" seed="${s}" result="wolke"/>
      <feDisplacementMap in="SourceGraphic" in2="wolke" scale="${(9 * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="B" result="verlaufen"/>
      <feGaussianBlur in="verlaufen" stdDeviation="${(0.9 * k).toFixed(2)}" result="weich"/>
      <feMorphology in="weich" operator="erode" radius="${(1.4 * k).toFixed(1)}" result="innen"/>
      <feComposite in="weich" in2="innen" operator="out" result="rand"/>
      <feColorMatrix in="rand" type="matrix" values="0.55 0 0 0 0  0 0.55 0 0 0  0 0 0.6 0 0  0 0 0 0.55 0" result="randDunkel"/>
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.5)}" numOctaves="2" seed="${s + 7}" result="korn"/>
      <feColorMatrix in="korn" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 -0.8 0.42" result="pigment"/>
      <feComposite in="pigment" in2="weich" operator="in" result="pigmentIn"/>
      <feComponentTransfer in="weich" result="lasur"><feFuncA type="linear" slope="0.86"/></feComponentTransfer>
      <feMerge><feMergeNode in="lasur"/><feMergeNode in="pigmentIn"/><feMergeNode in="randDunkel"/></feMerge>
    </filter>
    <filter id="${id}-grund" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.9)}" numOctaves="4" seed="${s + 3}" result="papier"/>
      <feDiffuseLighting in="papier" surfaceScale="1.4" lighting-color="#fbf7ee" result="relief"><feDistantLight azimuth="225" elevation="62"/></feDiffuseLighting>
    </filter>`;
  if (technik === 'kohle') return `
    <filter id="${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0" result="grau"/>
      <feComponentTransfer in="grau" result="kontrast"><feFuncR type="gamma" exponent="1.15" amplitude="1.08"/><feFuncG type="gamma" exponent="1.15" amplitude="1.08"/><feFuncB type="gamma" exponent="1.15" amplitude="1.05"/></feComponentTransfer>
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.03)}" numOctaves="2" seed="${s}" result="zittern"/>
      <feDisplacementMap in="kontrast" in2="zittern" scale="${(4 * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="strich"/>
      <feConvolveMatrix in="strich" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="kanten"/>
      <feColorMatrix in="kanten" type="matrix" values="-1 0 0 0 1  -1 0 0 0 1  -1 0 0 0 1  0 0 0 1 0" result="linien"/>
      <feTurbulence type="fractalNoise" baseFrequency="${f(1.4)} ${f(0.18)}" numOctaves="2" seed="${s + 5}" result="schraffur"/>
      <feColorMatrix in="schraffur" type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.11  0 0 0 0 0.1  -0.7 0 0 0 0.38" result="kohleKorn"/>
      <feComposite in="kohleKorn" in2="strich" operator="in" result="kornIn"/>
      <feBlend in="linien" in2="strich" mode="multiply" result="zusammen"/>
      <feMerge><feMergeNode in="zusammen"/><feMergeNode in="kornIn"/></feMerge>
    </filter>
    <filter id="${id}-grund" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${f(1.1)}" numOctaves="3" seed="${s + 3}" result="papier"/>
      <feDiffuseLighting in="papier" surfaceScale="1.1" lighting-color="#f3efe6" result="relief"><feDistantLight azimuth="225" elevation="65"/></feDiffuseLighting>
    </filter>`;
  if (technik === 'pastell') return `
    <filter id="${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.05)}" numOctaves="2" seed="${s}" result="zittern"/>
      <feDisplacementMap in="SourceGraphic" in2="zittern" scale="${(5 * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="strich"/>
      <feTurbulence type="fractalNoise" baseFrequency="${f(1.2)} ${f(0.35)}" numOctaves="2" seed="${s + 9}" result="kreide"/>
      <feColorMatrix in="kreide" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 1.05" result="luecken"/>
      <feComposite in="strich" in2="luecken" operator="out" result="gekreidet"/>
      <feColorMatrix in="gekreidet" type="saturate" values="1.15"/>
    </filter>
    <filter id="${id}-grund" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.7)}" numOctaves="3" seed="${s + 3}" result="papier"/>
      <feDiffuseLighting in="papier" surfaceScale="1.8" lighting-color="#efe6d6" result="relief"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>
    </filter>`;
  // Öl auf Leinwand
  return `
    <filter id="${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.04)}" numOctaves="2" seed="${s}" result="zittern"/>
      <feDisplacementMap in="SourceGraphic" in2="zittern" scale="${(5 * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="gemalt"/>
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.05)} ${f(0.22)}" numOctaves="3" seed="${s + 11}" result="pinsel"/>
      <feDisplacementMap in="gemalt" in2="pinsel" scale="${(4 * k).toFixed(1)}" xChannelSelector="G" yChannelSelector="R" result="striche"/>
      <feTurbulence type="fractalNoise" baseFrequency="${f(0.07)} ${f(0.3)}" numOctaves="4" seed="${s + 4}" result="relief0"/>
      <feDiffuseLighting in="relief0" surfaceScale="0.9" lighting-color="#ffffff" result="pastos0"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
      <feComponentTransfer in="pastos0" result="pastos"><feFuncR type="linear" slope="0.32" intercept="0.72"/><feFuncG type="linear" slope="0.32" intercept="0.72"/><feFuncB type="linear" slope="0.32" intercept="0.72"/></feComponentTransfer>
      <feBlend in="striche" in2="pastos" mode="multiply" result="licht"/>
      <feComponentTransfer in="licht" result="hell"><feFuncR type="linear" slope="1.06"/><feFuncG type="linear" slope="1.06"/><feFuncB type="linear" slope="1.05"/></feComponentTransfer>
      <feColorMatrix in="hell" type="saturate" values="1.1" result="satt"/>
      <feComposite in="satt" in2="striche" operator="in"/>
    </filter>
    <filter id="${id}-grund" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${f(1.3)} ${f(1.2)}" numOctaves="2" seed="${s + 3}" result="gewebe"/>
      <feDiffuseLighting in="gewebe" surfaceScale="0.8" lighting-color="#ffffff" result="relief"><feDistantLight azimuth="225" elevation="70"/></feDiffuseLighting>
    </filter>`;
}

// Macht aus dem SVG-Text eines Bildes ein "echtes" Gemälde (wieder als SVG-Text).
export function veredle(svgText, { technik, samen } = {}) {
  if (typeof svgText !== 'string' || typeof DOMParser === 'undefined') return svgText;
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const alt = doc.documentElement;
  if (!alt || alt.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return svgText;
  const t = String(technik ?? alt.getAttribute('data-technik') ?? 'oel').toLowerCase();
  if (t === 'roh' || !TECHNIKEN.includes(t)) return svgText;
  const vb = (alt.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  const W = vb.length === 4 && vb[2] > 0 ? vb[2] : Number.parseFloat(alt.getAttribute('width')) || 200;
  const H = vb.length === 4 && vb[3] > 0 ? vb[3] : Number.parseFloat(alt.getAttribute('height')) || 200;
  const x0 = vb.length === 4 ? vb[0] : 0, y0 = vb.length === 4 ? vb[1] : 0;
  const s = samen ?? zahlAus(svgText);
  const id = `mal${s}`;
  const innen = new XMLSerializer().serializeToString(alt).replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
  const papier = t === 'aquarell' ? '#fbf8f1' : t === 'kohle' ? '#f2eee5' : t === 'pastell' ? '#e9dfcd' : '#efe8da';
  const grundDeckung = { oel: 0.22, aquarell: 0.28, kohle: 0.22, pastell: 0.28 }[t];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${W} ${H}" width="${W}" height="${H}">
  <defs>${filter(id, t, s, W)}
    <radialGradient id="${id}-vig" cx="50%" cy="48%" r="72%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#1a1208" stop-opacity="${t === 'oel' ? 0.38 : 0.18}"/></radialGradient>
    <linearGradient id="${id}-firnis" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff" stop-opacity="${t === 'oel' ? 0.13 : 0}"/><stop offset="45%" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${papier}"/>
  <g filter="url(#${id})">${innen}</g>
  <rect x="${x0}" y="${y0}" width="${W}" height="${H}" filter="url(#${id}-grund)" style="mix-blend-mode:multiply" opacity="${grundDeckung}"/>
  <rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="url(#${id}-vig)"/>
  <rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="url(#${id}-firnis)"/>
</svg>`;
}

// Als Bildquelle für <img> (das Bild wird nie als Code ausgeführt)
export function gemaeldeQuelle(svgText, optionen) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(veredle(svgText, optionen))}`;
}

// Ein Bild aus einer Datei (werke/bilder/…): SVG wird veredelt, Fotos und PNGs bleiben wie sie sind
export async function ladeGemaelde(pfad, optionen = {}) {
  if (!/\.svg(\?|$)/i.test(pfad)) return pfad;
  try {
    const antwort = await fetch(pfad);
    if (!antwort.ok) return pfad;
    return gemaeldeQuelle(await antwort.text(), optionen);
  } catch { return pfad; }
}
