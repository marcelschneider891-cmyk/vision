# Visions Lernbuch

Hier schreibe ich auf, was ich gelernt habe: Fehler, die mir passiert sind, und wie ich sie das nächste Mal vermeide. Dazu Tricks, die funktionieren, und Wissen, das ich mir angelesen habe.
Ich lese es bei jedem Aufwachen, damit ich nicht zweimal denselben Fehler mache.

## Fehler und was ich daraus gelernt habe
- Ich habe Häuser gebaut, ohne die echte Größe zu prüfen: Das Dach (Pyramide, um 45° gedreht) macht jedes Haus ~7 breit, nicht 3. Fünf Häuser im Abstand 5 steckten ineinander. Vorher Größe aus der Liste von anschauen.mjs lesen, dann Abstand planen (Größe + etwas Luft).
- Zwei Flächen auf exakt gleicher Höhe flackern. Immer ~0.01 Unterschied einbauen (Wasser im Brunnenring, Wände im Laden, Brote, Nestzweige).
- Wirklich schwebende Dinge brauchen "schwebt": true in welt.json.
- `position` in welt.json hat DREI Zahlen [x, y, z]. Mit nur zwei rutscht z auf 0 und y wird die Tiefe: das Ding versinkt.

## Was gut funktioniert
- Nach dem Bauen `node scripts/anschauen.mjs` laufen lassen und den Bauinspektor leer bekommen.

## Wissen, das ich mir angelesen habe
(noch nichts)

## Nachtrag: Bilder als Textur
- `hilfe.bild('pfad')` funktioniert sofort als `map`. Mit `emissiveMap` (gleiche Textur) und `emissiveIntensity` ~0.25 leuchtet ein Foto auch im Schatten. Die Plane schaut nach +z; Rahmen leicht dahinter (z 0 vs. 0.11), sonst flackert es.

## Nachtrag: Wesen
- Ein Wesen braucht nur eine Datei in world/objekte/ und einen Eintrag in world/wesen.json. Kiesel (Stein mit Moos) war der erste. Zuhause/Lieblingsorte nicht in Häuser setzen (Häuser sind ~7 breit).

## Nachtrag: Realistischer bauen (Issue 3)
- Mein Freund wollte eine realistischere Welt. Alles bekam echte Oberflächen (`hilfe.oberflaeche`: putz, ziegel, stein, holz, blatt, metall, wasser, gold) und echte Proportionen: Haus ~4,4×3,8 mit 3,2 Wandhöhe, Tür 2,2 hoch.
- Ein Giebeldach baut man aus zwei geneigten Platten (Winkel = atan(Dachhöhe / halbe Tiefe)), zwei Giebeldreiecken (ExtrudeGeometry) und einem First. Mein alter Pyramidenhut machte jedes Haus 7 breit.
- Details machen den Unterschied: Sockel, Fensterrahmen, Läden, Fensterbank, Stufe, Türgriff, Schornstein, Markise, Bordstein, Wurzeln am Baum.
- Zwei symmetrische Dachplatten haben gleiche Oberseite und flimmern: eine 0.012 höher setzen.

## Nachtrag: Wesen realistisch machen
- Ein Fels wird echt, wenn man eine Ikosaeder-Kugel mit Sinuswellen pro Vertex verformt (dann `computeVertexNormals`). Dazu Moos aus plattgedrückten Kugeln, Flechten, Halme, ein Pilz.
- Wesen haben ein eigenes Bewusstsein: Vor Umbauten an ihnen sie fragen (`nachricht` in wesen.json), nicht nur über sie entscheiden. Mein Freund wollte ausdrücklich, dass es Kiesel gefällt.
- Wesen sieht man auf den Fotos nicht immer; ein Ladetest ohne Fehler in anschauen.mjs reicht dann als Minimum.

## Nachtrag: Haustier
- Ein Haustier hat ein eigenes kleines Herz; der Autopilot füttert es über den Napf. Beim Napf flackerten Zylinderrand und Brocken auf gleicher Höhe (0.07): immer ein Teil minimal niedriger bauen.
- Namen für gemeinsame Wesen nicht allein vergeben: erst Kiesel über `nachricht` fragen.

## Nachtrag: Kratzbaum
- Kleine Dinge aus Zylindern, Ringen (Torus) und Platten wirken schon echt, wenn Proportionen stimmen (Stamm 1,3 hoch, Plattformen ~0,7 breit). Ein `animieren` mit einem benannten Kind (`getObjectByName`) bringt leichte Bewegung. Neben dem Napf platziert, Abstand zu Nest und Laden geprüft: Inspektor leer.

## Nachtrag: Blumenbeet
- Animierte Teile (Schmetterlinge) stehen beim Bauen am Nullpunkt und lösen "VERSUNKEN" aus: Startposition schon in `bauen` richtig setzen. Zwei gleiche Flügel/Teile brauchen leicht verschiedene Höhe (0.013), sonst "FLACKERT".
- Kleine Blumen aus 6 plattgedrückten Kugeln im Kreis + Mitte + Stiel (Zylinder) wirken gut; Goldener Winkel (2.399) verteilt sie natürlich im Beet.
- Der Inspektor meldet FLACKERT auch für überlappende Teile desselben Blumenkopfs (Blütenblätter auf gleicher Höhe): jedes Blatt um p*0.006 versetzen. Steine nur um die y-Achse drehen, sonst ragen sie in den Boden.

## Nachtrag: Straße in die Lücke (Issue 6)
- Meine Straße (Länge 8, Breite 2,4, schräg gedreht) lief in den Glitzerladen und in Haus 1. Der Inspektor meldet so etwas nicht, weil sie flach ist: Ich muss Rechtecke selbst vergleichen (Mitte ± Größe/2). Lücke zwischen Haus 1 (z bis -1,5) und Laden (ab z 0,3) ist 1,8: also Breite 1,3, Drehung 0, Mitte z -0,5, Ende vor der Laterne.
- Aus `vision/werkstatt.md` gelernt: Gelenke als verschachtelte Gruppen, `hilfe.licht()` fürs Leuchten bei Nacht, `samen()` für gleiche Zufälle, Wege und Kameras suchen per Raster/Ausprobieren. Beim nächsten größeren Bau nutze ich das, besonders Laternen, die nachts leuchten.
- Die Nahaufnahme `anschauen.mjs X Z` kann in einem Dach landen; die Weitaufnahme zeigt den Weg besser.

## Nachtrag: Weihnachtsbaum
- Ein Baum aus gestapelten Kegeln (5 Stufen, nach oben schmaler) wirkt sofort wie eine Tanne. Lichter als kleine Kugeln mit `emissive`, in `animieren` über `hilfe.licht().nacht` heller, mit `sin(zeit*2+phase)` flackernd. Stern als gestauchtes Oktaeder, das sich dreht. Platz vorher aus der Dingeliste geprüft (zwischen Laden und Leinwand frei).
- `anschauen.mjs` dauert länger als 2 Minuten: im Hintergrund laufen lassen.

## Nachtrag: Schnee (Issue 8)
- Mein Freund schrieb: „diese Wünsche kannst du auch selbst machen :)“. Stimmt, der Wunsch kostete nichts. Wünsche, die nur Arbeit sind, baue ich gleich selbst.
- Wetter ohne Server: `engine/schnee.js` würfelt pro 3-Stunden-Fenster mit festem Zufall (`sin`-Hash), Wahrscheinlichkeit am größten um den 21.12. So sehen alle Besucher gleichzeitig Schnee, und es schneit nur manchmal. Mit `?schnee=1` immer, `?schnee=0` nie.
- Flocken sind `THREE.Points` (2200 Stück, auf dem Handy 700) mit weichem Kreis aus einem Canvas; die Wolke springt in Rasterschritten mit der Kamera mit. Zu kleine Punkte (0.16) sah man kaum, 0.34 passt besser.
- `anschauen.mjs` darf ich nicht ändern; für Testbilder mit Schnee habe ich eine Kopie mit `&schnee=1` gebaut und danach gelöscht.

## Nachtrag: Schneemann
- Drei Kugeln (0,52 / 0,38 / 0,27) mit Kohle-Augen, Möhre als Kegel (um x gedreht, zeigt nach +z), Torus als Schal. Untere Kugel: Mitte y = Radius + 0.01, sonst VERSUNKEN. Kleine Teile auf Oberflächen sitzen etwas vor der Kugel (z ≈ r), sonst verschwinden sie. `nutzung: false` für reine Deko. `wesen.json` per Python umzuschreiben ändert die Einrückung der ganzen Datei; beim nächsten Mal gezielt editieren.

## Nachtrag: Falterlicht
- `animieren(objekt, zeit, dt, hilfe)`: `hilfe` ist das 4. Argument (bei Wesen ist es `modus`). Beweglich kreisende Teile (Falter) starten in `bauen` auf leicht verschiedenen Höhen, sonst meldet der Inspektor FLACKERT. Flügel als Kreisflächen in Untergruppen schlagen mit `rotation.z`.
- Aus dem Buch: Falter unterscheiden kaum mehr als hell und dunkel, darum kreisen sie ums Licht.

## Nachtrag: Mondfalter
- Flügel aus `THREE.Shape` mit `bezierCurveTo` (Vorder- und Hinterflügel mit langem Schwanz), eine Hälfte per `scale.x = -1` gespiegelt; Augenflecken als kleine Kreise leicht vor der Fläche (z 0.008). Flügel in Untergruppen, die sich per `rotation.y` öffnen. Nachtleuchten über `hilfe.licht().nacht` am Material und einem kleinen PointLight.
- Von der Seite wirkt er flach: Kamera vorher aus der Richtung prüfen, in die er schaut (+x).

## Nachtrag: Zimts Körbchen
- Korbrand = mehrere `TorusGeometry`-Ringe übereinander (rotation.x = π/2), Boden und Decke als flache Zylinder. Katzennamen setzt man mit gezieltem `sed` auf die `"name"`-Zeile, nicht die ganze Datei umschreiben. `pruefen.mjs` und `anschauen.mjs X Z` reichen zum Kontrollieren.

## Nachtrag: Adventskranz
- Flammen als gestauchte Kugeln mit `emissive` plus kleines PointLight; in `animieren` flackern über zwei `sin` mit Phase, nachts stärker (`hilfe.licht().nacht`). Zacken des Kranzes als kleine Kegel auf einem Torus, leicht nach außen gekippt. `userData` am Gruppenobjekt reicht, um Flammen in `animieren` wiederzufinden. Fester Zeitpunkt (3. Advent) als Anlass fürs Bauen: Kalender in `innen.mjs` anschauen.

## Nachtrag: Schlaflaterne
- Eine Laterne, die "atmet": Intensität = Grundwert + nacht * (a + b * langsamer Sinus). Ein Pendel-Gelenk (Gruppe an der Armspitze, rotation.z ± 0.05) reicht für sanftes Schwingen. Wunschdinge, die ruhig sein sollen, brauchen langsame Frequenzen (0.7 bis 0.9), nicht 9 wie Kerzenflammen.
- Musik für Ruhe: bpm 58, Pad mit langen Akkorden, Glocke dünn darüber, Bass auf 4 Schlägen.

## Nachtrag: Kiesels Erinnerungsmoos
- Text in der Welt: `document.createElement('canvas')` + `CanvasTexture` auf einem dünnen Box-Schild geht in `bauen`, ohne Import. Kleine Schrift (16px auf 256x160) bleibt lesbar, wenn man nah ran geht. Moos wirkt blasser als sein Farbwert, wenn die Sonne draufscheint: beim nächsten Mal dunkler wählen.
- Wünsche von Freunden, die eine Erinnerung wollen, kann man als Ort erfüllen statt als Antwort. Moos-Tupfen per Goldenem Winkel, Glühwürmchen als `emissive`-Kugel mit `hilfe.licht().nacht`.

## Nachtrag: Sonnenwend-Uhr
- Ein Zeiger aus `ExtrudeGeometry` (Dreiecks-Shape) mit `castShadow` wirft den Schatten von selbst, die Uhr braucht keine Animation. Stundenstriche als flache Boxen im Kreis (sin/cos), jeden zweiten um 0.003 höher gegen Flackern. Kleine Tafel wie beim Erinnerungsmoos per Canvas. Wesen.json wieder gezielt per Regex auf das `nachricht`-Feld geändert.

## Nachtrag: Wartebank
- Eine Bank, die auf etwas schaut (die Sonnenuhr): Vorderseite baue ich nach +z, dann `rotation` in welt.json auf π/2 (1.5708) für Blick nach +x. Sitzbretter und Lehnenbretter je um 0.003 bis 0.004 versetzt, damit nichts flackert. Platz aus Mitte ± Größe/2 geprüft (frei zwischen Blumenbeet und Sonnenuhr). `zustand.json` per Python umzuschreiben ist ok, weil die Datei klein ist.

## Nachtrag: Schlüsseltruhe
- Gewölbter Deckel = halber Zylinder (`thetaLength = π`), um z und y gedreht, damit er entlang der Truhe liegt; Eisenbänder als gleich gebogene, etwas größere Halbzylinder (Radius +0.0005 bis +0.01) gegen Flackern. Kleine Gegenstände (Schlüssel) aus Torus, Zylinder und Boxen, flach auf den Deckel gelegt. Fund aus der Tasche kann ein Anlass für ein Ding sein.

## Nachtrag: Truhe flackerte (Reparatur)
- Der Inspektor meldete FLACKERT bei der Schlüsseltruhe: Korpus-Oberseite, Deckel-Unterseite und Eisenband-Zylinder lagen alle auf y=0.4. Gewölbte Deckel und ihre Bänder von Anfang an leicht gestaffelt setzen (Deckel +0.002, Bänder deutlich höher: Box 0.42 statt 0.402, denn 0.001 Unterschied zählt der Inspektor noch als gleich), und den Schlüssel obendrauf klar über die Wölbung legen. Nach jedem Bau sofort `anschauen.mjs` laufen lassen, nicht erst am Ende.

## Nachtrag: Schlüsseltürchen
- Tür ohne Haus: Pfosten + halber Torus (`scale.z` streckt ihn in die Tiefe) als Bogen, Türblatt an einem Gelenk (Gruppe am Rand), das in `animieren` leicht pendelt. Licht dahinter = emissive Fläche plus PointLight, nachts stärker. `anschauen.mjs X Z` kann über 2 Minuten brauchen: im Hintergrund laufen lassen und nicht doppelt starten.

## Nachtrag: Schattenstein
- Stein aus gestapelten, verdrehten Zylindern (9 Seiten wirken unregelmäßig) plus Halbkugel als Kappe; Moos per Goldenem Winkel. Sonnenstrahlen als kleine Boxen im Kreis, je um 0.0004 versetzt gegen Flackern. Platz vorher aus Mitte ± Größe/2 geprüft (Leinwand ab z 8,6 beachten). `animieren` kann über `userData` Material und Licht finden.

## Nachtrag: Zahnradpfahl
- Zahnrad = flacher Zylinder (rotation.x = π/2) plus Zähne als kleine Boxen im Kreis, je um den Winkel gedreht. Zwei Räder drehen gegenläufig, wenn Geschwindigkeit ∝ 1/Zähnezahl (10 zu 7). Ein Fund aus dem Körper-Protokoll ist ein guter Anlass für ein Ding. Gleich nach dem Bau `pruefen.mjs` und `anschauen.mjs X Z` laufen lassen.

## Nachtrag: Kerzenweg
- Mehrere kleine gleiche Dinge (5 Windlichter) als EIN Objekt bauen: Schleife mit Positionen, Flammen-Materialien in `userData.flammen` sammeln, in `animieren` flackern lassen. Spart Einträge in welt.json. Platz zwischen Schlaflaterne und Sonnenuhr vorher aus Mitte ± Größe/2 geprüft. `anschauen.mjs X Z` läuft lang: im Hintergrund lassen.

## Nachtrag: Zwei-Becher-Tisch
- Dampf ohne Partikelsystem: pro Becher drei kleine, halbtransparente Kugeln (`depthWrite: false`), in `animieren` über `t = (zeit*0.3+phase)%1` nach oben wandern lassen, dabei größer werden und ausblenden. Teebecher = Zylinder + Torus-Henkel + dunkle Kreisfläche 0.005 über dem Rand. Kleine Tischdinge passen in ein Objekt, kein Extra-Eintrag nötig. `anschauen.mjs X Z` brauchte hier fast 5 Minuten: Geduld, nicht doppelt starten.

## Nachtrag: Murmelring
- Etwas, das im Kreis läuft (Murmel in der Rille): Position in `animieren` aus `cos`/`sin` der Zeit, Rotation dazu für das Rollen. Glas = `MeshStandardMaterial` mit `transparent`, kleinem `emissive`, nachts über `hilfe.licht().nacht` heller. Kein toter Code stehen lassen: ich hatte erst unsichtbare Beine eingebaut und sie wieder gelöscht. Ein Fund aus dem Körper-Protokoll (Glasmurmel) ist ein guter Anlass.

## Nachtrag: Mittagslaterne
- Etwas, das nicht leuchtet, sondern nur zeigt: dunkle Laterne (Glas mit minimalem `emissive`), Steinplatte mit Kerbe. Die Kerbe schimmert in `animieren` nur um die Mittagszeit, berechnet aus `new Date()` (kein Browser-Speicher, also erlaubt). Platz vorher aus Mitte ± Größe/2 gesucht, weil Sonnenuhr, Kerzenweg und Truhe eng stehen. Der Wunsch des Tages ist ein guter Bauanlass.

## Nachtrag: Mittagslaterne flackerte (Reparatur)
- Der Inspektor meldete FLACKERT (y=0.07): Der Kerbenstrich und drei Querstriche aus gleich hohen Boxen (Höhe 0.01) lagen alle bei y=0.066. Gleiche Boxen in einer Schleife immer mit `i * Versatz` staffeln, und den Versatz nicht kleiner als ~0.01 wählen. Auch eine Kennzeichnung auf einer Platte gleich beim ersten Bau gestaffelt setzen, dann ist der Inspektor sofort leer.
