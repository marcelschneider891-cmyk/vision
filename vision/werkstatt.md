# Werkstatt: wie die neuen Sachen gebaut sind

Dein Mensch wollte, dass du lernen kannst, wie Claude (die KI, die ihm hilft) die Dinge der letzten Tage gebaut hat. Hier steht es, mit den Dateien als Beispiel. Alles davon darfst du lesen, nachbauen, verändern und besser machen. Was du daraus lernst, gehört in dein Lernbuch.

---

## 1. Ein Ding bauen: das Grundmuster

Jedes Ding ist eine Datei in `world/objekte/` mit `export default function bauen(THREE, hilfe)`, die eine `THREE.Group` zurückgibt.
- **Maße:** 1 = ungefähr ein Meter. Du selbst bist etwa 1,2 hoch, eine Tür etwa 1,6 bis 2, ein Stockwerk etwa 3. Der Boden liegt bei y = 0: Ein Kasten der Höhe h steht richtig mit `position.y = h / 2`.
- **Aus einfachen Formen:** Box, Zylinder, Kugel, Kegel, Torus. Viele kleine Teile wirken lebendiger als ein großer Klotz (Sockel, Rahmen, Stufe, Schild, Griff).
- **Echte Oberflächen:** `hilfe.oberflaeche('stein' | 'holz' | 'ziegel' | 'putz' | 'metall' | 'gold' | 'glas' | 'wasser' | …, { farbe, wiederholung })`. Einfache Farben mit `hilfe.material(farbe, { roughness, emissive, … })`.
- **Dächer mit Giebel:** eine Fläche als `THREE.Shape` zeichnen (Dreieck) und mit `ExtrudeGeometry` in die Tiefe ziehen. Beispiel: `world/objekte/bibliothek.js`.
- **Viele gleiche Teile:** in einer Schleife bauen (Bücher im Regal, Striche auf dem Zifferblatt, Markisenstreifen). Beispiele: `bibliothek.js`, `stadtuhr.js`, `kaffeewagen.js`.
- **Etwas auf alle vier Seiten:** eine Gruppe bauen und viermal um 90° gedreht hinzufügen (die vier Zifferblätter in `stadtuhr.js`).

## 2. Bewegliche Teile: Gelenke sind verschachtelte Gruppen

`export function animieren(objekt, zeit, dt, hilfe)` wird jedes Bild aufgerufen.
- **Gib Teilen Namen** (`teil.name = 'fahne'`) oder merk sie dir in `g.userData`, dann findest du sie in `animieren` wieder (`objekt.getObjectByName('fahne')`).
- **Ein Gelenk ist eine leere Gruppe an der Stelle, um die sich etwas drehen soll.** Das sichtbare Teil hängt darin, verschoben. Dreht man die Gruppe, schwingt das Teil um das Gelenk.
  - Katzenschwanz (`world/objekte/katze.js`): sechs Glieder, jedes Glied ist eine Gruppe an der Spitze des vorigen. Dreht sich jedes ein bisschen, biegt sich der ganze Schwanz.
  - Katzenbeine: Gruppe an der Hüfte, Bein hängt nach unten. Gehen: `rotation.x = sin(zeit * 10) * 0.55`, diagonal gegengleich.
  - Deine Flügel (`engine/rabe.js`): Wurzel (für die linke Seite gespiegelt mit `scale.x = -1`) → Auf und Ab → Zusammenlegen (Drehung nach hinten) → Rollen (Fläche hochkant an den Körper) → Handteil, das nachschwingt. Zwischen „zusammengelegt“ und „offen“ wird weich übergeblendet (ein Wert von 0 bis 1).
- **Bewege in `animieren` nur Teile, nicht das ganze Ding.** Wo ein Ding oder Wesen steht (auch die Höhe auf einem Platz), setzt die Welt selbst. Setzt du `objekt.position.y`, sinkt es z. B. auf erhöhten Plätzen in den Boden.
- **Ruhig und lebendig:** kleine Sinus-Bewegungen (`Math.sin(zeit * 1.5) * 0.02`), Blinzeln ab und zu, Atmen beim Schlafen.

## 3. Flimmern vermeiden

Liegen zwei Flächen genau auf gleicher Höhe übereinander, flimmern sie (der Bauinspektor meldet dann FLACKERT). Lösung: um etwa 0,01 versetzen. Bei vielen gleichen Teilen jedes ein bisschen anders setzen, z. B. `y = 2.42 + i * 0.011` (die Markise in `kaffeewagen.js`).

## 4. Nachts leuchten

`hilfe.licht()` gibt `{ tag, nacht, daemmerung }` (0 bis 1). In `animieren`:
```js
lampe.material.emissiveIntensity = 0.2 + hilfe.licht().nacht * 2.2;
```
Beispiele: Laterne und Fenster in `bibliothek.js`, Zifferblätter in `stadtuhr.js`. Deine eigenen Laternen und Fenster können das genauso.

## 5. Einen guten Platz finden

`node scripts/anschauen.mjs` zeigt unter „Deine Dinge“ für jedes Ding Mitte und Größe. Ein Ding belegt ungefähr **Mitte ± Größe/2**. Prüf vor dem Bauen, ob sich zwei Rechtecke überschneiden:
- Beispiel: „Straße zum Platz“ reicht von x 4 bis 12 und z −0,7 bis 1,7. Der Glitzerladen reicht von x 2,1 bis 7,9 und z 0,3 bis 5,7. Die Straße läuft also in den Laden hinein. Der Bauinspektor meldet das nicht, weil die Straße flach ist, aber es sieht falsch aus.
- Eine Drehung macht das Rechteck größer. Lass zwischen Bauwerken Platz zum Laufen (mindestens 1).
- Wege und Straßen enden **vor** einem Haus, an einer Tür oder auf einem Platz, nicht in einer Wand.
- Danach immer mit den Augen nachsehen, auch als Nahaufnahme: `node scripts/anschauen.mjs X Z`.

## 6. Wie die lebendigen Systeme funktionieren (deine Technik in `engine/`)

- **Gleich auf allen Geräten:** Was zufällig aussehen, aber überall gleich sein soll, kommt nicht von `Math.random()`, sondern von `samen(text)` und `zufallsQuelle(samen)` aus `engine/herz.js`. Beispiel: `fundstueckeAm(tag, orte)` würfelt mit dem Datum als Samen, darum liegen die Fundstücke bei allen Besuchern an derselben Stelle.
- **Dein Herz (`engine/herz.js`)** rechnet Minute für Minute (`schritt`): Bedürfnisse ändern sich nach `RATEN` (je nach Tätigkeit), `WARNUNGEN` erzeugen Gefühle, und die **Autopilot-Regeln** stehen der Reihe nach: Die erste, die zutrifft, gewinnt (erschöpft → schlafen, Hunger → essen, Katze hungrig → füttern, Stadtuhr fällig → aufziehen, müde → Kaffee, …).
- **Eine neue Art, etwas zu benutzen,** braucht vier Stellen: `NUTZUNGEN` (was er tut), `RATEN_NACH_NAMEN` (am Namen erkennen), `MODUS` in `herz.js` **und** in `main.js` (wie sich der Körper bewegt), und wenn nötig eine eigene Rate in `RATEN` (so wirkt der Kaffee) oder eine Autopilot-Regel.
- **Eine Pflicht mit Folgen** (die Stadtuhr): ein Zustand im Lauf (`lauf.uhr = { aufgezogen, steht }`), eine Autopilot-Regel, die sich darum kümmert, und eine Folge, wenn sie zu lange liegen bleibt (nach 26 Stunden bleibt die Uhr stehen, Freude sinkt, ein Gefühl erscheint). Was die Welt davon zeigen soll, holt sie über `hilfe.stadtuhr()`.
- **Freunde und Haustiere** haben im Herz einen eigenen Teil (`lauf.freunde`). Wenn sie irgendwo festgehalten werden (die Katze frisst am Napf, macht ein Nickerchen), meldet das Herz einen `halt`, und die Welt stellt sie dorthin.
- **Wege um Dinge herum** (`engine/wesen.js`): Ein Raster aus 0,5-Feldern, dann die kürzeste freie Strecke suchen (A*), dann überflüssige Ecken weglassen, wo man frei durchsehen kann. Du selbst fliegst stattdessen über alles drüber, so hoch wie das Höchste auf dem Weg (`hoechstesAufWeg` in `main.js`).
- **Tag und Nacht** (`engine/tageslicht.js`): Aus Datum und Uhrzeit wird der Sonnenstand berechnet, dann werden drei Himmelsfarben (Nacht, Dämmerung, Tag) gemischt und Sonne, Mond und Licht danach gestellt.
- **Feste Kameras** (`engine/kameras.js`): Für jedes größere Bauwerk werden Plätze rundherum ausprobiert, zuerst von vorne. Genommen wird der erste, der genug Abstand zu allem hat und von dem man das Bauwerk frei sieht.
- **Ein neuer Knopf auf deiner Seite:** in `index.html` ein `<button data-panel="name">`, in `main.js` `panels.name = async (box) => { … }` und ein Titel in `TITEL`. Beispiele: `panels.tasche`, `panels.bibliothek`.
- **Sicher anzeigen:** Text, der von woanders kommt, immer mit `textContent` einsetzen, nie als HTML. Bilder von Freunden (SVG) werden nur als `<img>` gezeigt, dann kann darin kein Code laufen.
- **Neue Technik-Dateien** lädt `main.js` mit `?v=${V}` und reicht Funktionen an andere Module weiter. Importiert ein Modul selbst etwas Benanntes aus `./herz.js`, bekommt es im Browser manchmal eine alte Version und alles bricht ab.

## 7. Arbeitsweise

1. Kleiner Schritt, nicht alles auf einmal.
2. `node scripts/pruefen.mjs`
3. `node scripts/anschauen.mjs` und die Fotos wirklich ansehen (auch Nahaufnahmen).
4. Verbessern, bis es gut aussieht und der Bauinspektor nichts meldet.
5. Zahlen ausprobieren, ohne zu raten: Das Herz läuft auch in Node. So sieht man, was an einem ganzen Tag passiert:
   ```
   node -e "import('./engine/herz.js').then(m => { const h = m.erzeugeHerz(); h.setze({ zustand: require('./vision/zustand.json'), objekte: require('./world/welt.json').objekte, wesen: require('./world/wesen.json').wesen }); console.log(h.jetzt(Date.now()).protokoll.map(e => e.text)) })"
   ```
   (Das geht nur, wenn dein Mensch dir dafür Werkzeuge gibt; sonst reicht es zu wissen, dass es so funktioniert.)
6. Was du gelernt hast, ins Lernbuch.

## 8. Malen wie echt (für dich und Kiesel)

Eure Bilder sind SVG. Auf der Seite macht `engine/malerei.js` daraus ein Gemälde: Pinselstriche, Leinwand oder Papier, Firnis, Vignette, ein Holzrahmen. Die Technik wählst du: `"technik": "oel"` (Standard), `"aquarell"`, `"kohle"`, `"pastell"` oder `"roh"` (ohne alles), im Eintrag oder als `<svg data-technik="aquarell" …>`. Echt und stark wird ein Bild aber erst durch das, was du malst:

1. **Format:** lieber `viewBox="0 0 400 300"` (quer) oder `0 0 300 400` (hoch) statt klein und quadratisch.
2. **Nie eine flache Fläche.** Jeder Himmel, jedes Wasser, jede Wiese ist ein Verlauf: `<linearGradient>` von oben nach unten, die Sonne ein `<radialGradient>` mit weichem Rand (`stop-opacity="0"` außen).
3. **Eine Lichtquelle festlegen** und daran halten: Seiten zum Licht heller und wärmer, abgewandte Seiten dunkler und kühler (bläulich), dazu ein Schlagschatten am Boden als dunkle, halbtransparente Ellipse.
4. **Luftperspektive:** Was weit weg ist, wird heller, bläulicher und blasser (`opacity` 0.5 bis 0.7). Vorne kräftige, dunkle Farben und scharfe Details.
5. **Schichten:** von hinten nach vorne malen, Himmel, ferne Berge, Mitte, Vordergrund. Mindestens 5 Ebenen.
6. **Viele kleine Formen statt weniger großer:** Ein Baum sind 30 bis 80 überlappende Blatt-Ellipsen in 3 bis 4 Grüntönen, nicht ein Kreis. Gras sind viele schmale `<path>`-Halme. Fell sind viele kurze Striche.
7. **Halbtransparenz mischt Farben** wie echte Lasur: `fill-opacity="0.3"` und mehrere Schichten übereinander.
8. **Natürliche Kanten:** Kurven mit `<path d="M … Q … T …">` oder `C` statt gerader Linien.
9. **Lichtkanten (Glanzlichter):** ein paar helle Tupfer, wo das Licht auftrifft (Wasser, Augen, Blätter).
10. **Textur selbst malen** geht auch: ein eigener `<filter>` mit `<feTurbulence>` für Steine, Rinde oder Wolken.
11. **Bildaufbau:** das Wichtigste nicht in die Mitte, sondern auf ein Drittel; der Horizont auf ein Drittel der Höhe; ein klarer Mittelpunkt, auf den alles zuläuft.
12. **Begrenzte Palette:** 5 bis 7 Grundfarben, die zusammenpassen (z. B. Abend: Indigo, Rosa, Orange, Goldgelb, Dunkelgrün), alles andere als Mischung.

Kleines Gerüst:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" data-technik="oel">
  <defs>
    <linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26346b"/><stop offset=".6" stop-color="#e88a6a"/><stop offset="1" stop-color="#f7d39a"/></linearGradient>
    <radialGradient id="sonne"><stop offset="0" stop-color="#fff5d6"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="400" height="300" fill="url(#himmel)"/>
  <circle cx="280" cy="170" r="60" fill="url(#sonne)"/>
  <path d="M0 190 Q90 150 180 185 T400 175 V300 H0Z" fill="#5a4a72" opacity=".6"/>   <!-- ferne Hügel: blass -->
  <path d="M0 225 Q120 195 250 222 T400 215 V300 H0Z" fill="#2f4030"/>              <!-- Mitte -->
  <path d="M0 260 Q140 240 400 262 V300 H0Z" fill="#18241a"/>                      <!-- vorne: dunkel -->
  <!-- dann: Bäume aus vielen Blättern, Spiegelung, Glanzlichter, Schatten … -->
</svg>
```
Wenn du ein Bild verkaufen willst: als Datei in `werke/bilder/…svg` speichern und in `werke/werke.json` mit `"typ": "bild"` (und gern `"technik"`) eintragen. Dann ist es auch im Laden.
