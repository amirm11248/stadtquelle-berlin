# StadtQuelle Berlin

[Anwendung öffnen](https://amirm11248.github.io/stadtquelle-berlin/) · [Ergebnistabelle](https://amirm11248.github.io/stadtquelle-berlin/ergebnisse.html) · [Datenquellen](licenses/sources.txt)

Wo helfen fünf zusätzliche Trinkbrunnen? StadtQuelle zeigt dieselbe Planungsentscheidung auf einer interaktiven Karte und in einer per Tastatur bedienbaren Liste. Die Anwendung funktioniert ohne Anmeldung, Geolocation, Tracking, externe Kartenkacheln und API-Schlüssel. Die Oberfläche, die Ergebnistabellen und die CSV-Exporte gibt es auf Deutsch und Englisch.

Beim ersten Aufruf übernimmt StadtQuelle die erste unterstützte Sprache der Browserliste (sonst Englisch) und die helle oder dunkle Darstellung des Geräts. **DE** und **EN** wechseln die Sprache direkt. Der Pfeil daneben und das Sonnen- oder Mondsymbol bieten jeweils „Wie auf dem Gerät“ an. Der Browser speichert nur manuell gewählte Einstellungen unter `kiezfix.language` und `kiezfix.theme` in `localStorage`. Ohne Speicherzugriff gelten sie bis zum Verlassen der Seite. Geteilte Pläne enthalten keine Sprache oder Darstellung.

## Lokal starten

Mit Node.js 22.23 und npm 10 getestet. Die vorab berechneten Daten einschließlich der Kartengeometrie sind enthalten.

```sh
npm ci
npm test
npm run dev
```

Der lokale Server gibt seine Adresse im Terminal aus. Für eine Veröffentlichung mit `npm run build` die statische Ausgabe erzeugen und nur den Ordner `dist/` über HTTPS ausliefern. `npm run preview` startet eine Vorschau des Builds. `npm run release` testet und baut die Website und verpackt den Inhalt von `dist/` in `StadtQuelle-Berlin-Web.zip`. Die Anwendung verwendet relative Pfade und funktioniert auch in Unterordnern. Beim Start und Build erzeugt `scripts/package.mjs` ein Quellarchiv und Lizenzhinweise aus einer festen Dateiliste. Der Quellcode ist in der App unter „Daten“ verlinkt. An dieser Stelle muss die ZIP-Datei auch nach dem Hochladen abrufbar bleiben.

Nach dem Build startet `npm run test:browser` eine lokale Vorschau auf einem freien Port. Die Tests verwenden Google Chrome und prüfen beide Layouts, den Sprach- und Darstellungswechsel, die 52 Pläne auf Deutsch und Englisch, CSV, Teilen, Tastaturbedienung und die beiden Tabellen ohne JavaScript. Alternativ lässt sich nach `npx playwright install chromium` mit `BROWSER_CHANNEL=chromium npm run test:browser` das mit Playwright installierte Chromium verwenden.

## Ein Rundgang in 90 Sekunden

1. Die **Übersicht** erklärt die Aufgabe und zeigt zwei Pläne. **Weg auf der Karte zeigen** öffnet den Hagenower Ring. Der Brunnen ist 246 m Luftlinie, im Wegenetz rund 528 m entfernt. Weitere Beispiele lassen sich auswählen. Der Bezirksvergleich ordnet die Bezirke nach dem Anteil der untersuchten Flächen mit höchstens 300 m Fußweg. Ein Bezirksname öffnet den jeweiligen Reichweitenplan. Die CSV enthält die Zählwerte für Luftlinie und Fußweg sowie den möglichen Zuwachs je eigenständigem Fünferplan.
2. Unter **Karte** zeigt **Eigene Standorte wählen** Punkte und eine durchsuchbare Liste. Der Zuwachs berücksichtigt Überschneidungen. Die eigene Auswahl bleibt beim Wechsel zu einem Vorschlag erhalten.
3. **Vergleich** zeigt, welche Flächen in beiden Plänen vorkommen oder nur in einem Plan. Beim Vergleich der angezeigten Berliner Pläne „Reichweite“ und „Kompromiss“ bleiben elf, 15 fallen weg, zehn kommen hinzu. Wähle eine Gruppe, dann eine Fläche.
4. **Standort öffnen** zeigt modellierte Wege, Alternativen und Prüffragen. Das Download-Symbol exportiert eine CSV für die weitere Bearbeitung. Unter „Teilen“ lässt sich der gewählte Plan als Prüfblatt drucken oder als PDF sichern. Im Vergleich gilt das für den zweiten Plan.
5. Ein Klick auf die **Kennzahlen** zeigt den Vergleich von fünf Weggrenzen. Unter „Reichweite“ lassen sich für Berlin acht gleichwertige Varianten öffnen. „Ebenen“ blendet Wohnzellen für dieselben Punkte ein. Erst ein anderes Planungsziel ersetzt die Vorschläge. „Teilen“ speichert Gebiet, Auswahl, Ziel, Vergleich, Filter, Ebenen und Kartenausschnitt im URL-Fragment. Die Links verwenden die PIT-IDs der Spielflächen. Bei einem abweichenden Datenstand oder verschwundenen Standorten erscheint ein Hinweis.

## Datenstand und Nachrechnung

Die Ergebnisse beziehen sich auf den Abruf vom 18.12.2026. Die Software liefert alle Modellmengen direkt mit. Die Analyse arbeitet mit ETRS89 / UTM 33N (EPSG:25833), die Darstellung mit Länge und Breite in WGS84. Die Gebietsgrenzen in der Karte sind vereinfacht. Der Modelllauf verwendet die Originalgeometrien.

Wer die Modelle aus Originaldaten neu erzeugen möchte, benötigt Python 3.13, curl und die Pakete in `model/requirements.txt`. Ein neuer Abruf kann zu anderen Ergebnissen führen. Am besten in einer frischen Kopie arbeiten. Die Skripte ersetzen die jeweils erzeugten Daten im Projekt. Die Versionsdatei `model/sha256.txt` enthält die Prüfsummen der damaligen Originalantworten. Die WFS-Antworten enthalten auch Serverzeitstempel. Ein neuer Abruf ist selbst bei unveränderten Geometrien nicht bytegleich. Die großen Rohdaten sind kein Teil des Quellarchivs.

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r model/requirements.txt
python model/download.py
python model/census.py
python model/paths.py
python model/cellmap.py
python model/solve.py
python model/check.py
python model/validate.py
python model/audit.py
python model/map.py
python model/fieldwork.py
npm test
npm run build
```

`download.py` und `census.py` verwenden vorhandene Downloads in `.cache/` erneut. Bei einer Aktualisierung die alte Version samt Cache getrennt sichern. Die Tests, die ID-basierte Wegestichprobe und die Zahlen in den Erläuterungen sind bewusst an den Stand vom 18.12.2026 gebunden. Vor einem neuen Release Änderungen einschließlich neuer ID-Reihenfolge fachlich prüfen. Die absoluten Berliner Kontrollwerte kommen aus dem Masterkonzept. Die übrigen Modellwerte werden aus den vollständigen Treffermengen neu ausgezählt.

### Unabhängige Nachrechnung

`python model/audit.py` liest die WFS-Originalantworten und das Zensusarchiv direkt aus `.cache/`. Um eine zweite Kopie der Quelldaten zu verwenden, den Ordner als weiteres Argument übergeben. Die Prüfung baut einen eigenen Graphen mit parallelen Kanten auf, berechnet die Entfernungen ohne NetworkX, prüft Klimawerte und Zensuszuordnungen und vergleicht alle 260 Ergebnisse. Die Prüfung bestätigt die Kennzahlen für die gewählten Punkte. Der Nachweis der optimalen Auswahl erfolgt über den Optimierer und für die Berliner Reichweite zusätzlich durch die vollständige Suche in `model/validate.py`.

## Verfahren und Grenzen

* Der Geoportal-Layer Spielplätze enthält 1.886 Einträge. 1.795 tragen die Widmung „gewidmet“. Der Shapely-Innenpunkt (point_on_surface) von 1.648 liegt höchstens 50 m vom gefilterten Fußgängernetz entfernt. Teilflächen zählen separat. Jeder projizierte Innenpunkt ist genau ein möglicher Brunnenstandort. Der Suchraum umfasst keine beliebigen Straßenpunkte.
* Von 242 Brunnen haben acht vermerkte Einschränkungen. 15 weitere liegen zu weit vom Netz entfernt. Der Modellbestand von 219 ist ein Sommerszenario. Er sagt nichts über den heutigen Betriebszustand aus.
* Das Wegenetz enthält 208.250 von 209.194 Abschnitten. Filter sind öffentliche Nutzung, Richtung B und kein Enddatum. Ein ungerichteter Graph verknüpft die Verbindungspunkt-IDs. Bei parallelen Segmenten zwischen zwei Knoten bleibt die kürzere Verbindung. Projektionen teilen die Kanten in Laufrichtung. Dijkstra berücksichtigt beide geraden Anschlüsse, bei neuen Brunnen nur den Weg zur Nachfrage. Die Gehgrenze ist einschließlich 300 m. Die Suche für neue Kandidaten reicht bis 400 m, für bestehende Brunnen und Umwege bis 3 km. Fehlende Wege sind keine Aussage zur tatsächlichen Unzugänglichkeit.
* 341 Flächen liegen höchstens 300 m Luftlinie von einem Bestandsbrunnen entfernt, 201 im Modellweg. 139 der 140 Abweichungen haben eine darstellbare Route zum selben Brunnen. Für die Insel der Jugend fehlt im Suchbereich ein passender Weg. In den Bezirksrechnungen sind nur Nachfrage und Kandidaten auf den Bezirk der Herkunftsfläche beschränkt. Bei vier Kandidaten liegt der vorgeschlagene Prüfpunkt in einem anderen Bezirk als die Herkunftsfläche. Detailansicht und Export weisen das aus. Die Ergebnisse der zwölf Einzelbudgets sind nicht addierbar.
* „Warm“ meint PET ab 35 °C im Modell um 14 Uhr. Für 1.560 Innenpunkte ist ein Wert aus Siedlungs- oder Grün- und Freiflächen eindeutig. Die übrigen 88 zählen für die Reichweite. Ein fehlender Wert ist kein kühler Messwert.
* Die Einwohnerzahl je 100-m-Zelle kommt aus dem Zensus 2022 zum 15.05.2022. Die Quelldatei enthält Zellmitten in EPSG:3035. Jede veröffentlichte Zelle wurde über ihre Mitte genau einem Bezirk zugeordnet. 40.662 ausgewiesene Zellen enthalten insgesamt 3.595.261 Menschen. Im Ausschnitt waren keine expliziten Null-, Fehl- oder Sperrwerte enthalten. Nicht gelieferte Zellen werden nicht als bekannte Nullwerte interpretiert. Es gab keine doppelte Zuordnung und keine Mitte genau auf einer Grenze.
* Die [amtliche Bevölkerungszahl](https://www.statistik-berlin-brandenburg.de/news/2024/zensus-melderegister/) beträgt 3.598.006. Die Differenz von 2.745 (0,076 %) lässt sich nicht exakt zerlegen. 409 geschnittene Randzellen mit 11.607 Menschen zählen mit, 417 mit 7.914 liegen mit ihrer Mitte außerhalb. Die Datensatzbeschreibung nennt außerdem statistische Geheimhaltung per Cell-Key-Verfahren und den Ausschluss bestimmter im Ausland lebender Deutscher. Der 50-m-Anschluss erfasst 3.289.464 Menschen (91,49 %). Alle Bezirke überschreiten 80 %. Siehe `model/census-audit.csv` für die Sensitivität. Der Wohnmodus ist eine räumliche Näherung. Er prognostiziert keine Besucherzahlen.
* Das binäre Maximum-Coverage-Modell verwendet fünf Kandidaten. Eine Nachfrageeinheit kann höchstens einmal und nur bei Abdeckung durch einen ausgewählten Kandidaten zählen. Alle Mengen sind um den Bestand bereinigt. SciPy/HiGHS muss jede Stufe mit Status optimal und Lücke null abschließen. Für die nächste Stufe gilt das zuvor erreichte Ziel als Gleichheit. Reichweite optimiert erst Flächen, dann warme Flächen. Hitze kehrt die Reihenfolge um. Der Kompromiss verlangt mindestens 80 % des Flächenmaximums, aufgerundet, und optimiert dann Wärme und Gesamtzahl. Bei weiterem Gleichstand entscheiden die Summe der PET-Anteile über 35 °C und die kleinere ID-Summe. Wohnen optimiert die Einwohnerzahl, dann Flächen und ID-Summe. Gleichstände bleiben möglich. Vor dem Vergleich der ID-Summe liegen bei der Berliner Reichweite acht Lösungen gleichauf. Sie erreichen Wohnzellen mit 7.031 bis 7.953 Menschen. Der ausgewählte Plan erreicht 7.896.
* Die zusätzliche Gegenprobe im Kennzahlendialog verbindet neu erreichte Flächen, wenn der Abstand der Innenpunkte höchstens 50 bzw. 100 m beträgt. Zusammenhangskomponenten einschließlich Ketten ergeben für die Berliner Reichweite 24 bzw. 16 Gruppen aus 26 Flächen. Das ist eine Sensitivitätsanalyse, keine Bestimmung von Anlagenidentitäten.
* Alle Kennzahlen stammen aus der Vereinigung der Treffer der gewählten Standorte. Die Reihenfolge der Liste bestimmt den angezeigten inkrementellen Zuwachs. Der Ortsdialog zeigt zusätzlich den Wegfall beim Entfernen. Ersatzpunkte liegen mindestens 100 m entfernt (Kugelabstand), lassen vier Orte fest und erhalten beide relevanten Summen. Die grafisch entzerrten Nummern sind Orientierungshilfen. Exakte Positionen stehen im CSV.
* `model/check.py` testet 200, 280, 300, 320 und 400 m. Die Alternative zur festen Auswahl optimiert jeweils neu. Für jede Weggrenze zählen nur Flächen und Wohnzellen, die kein Bestandsbrunnen innerhalb derselben Grenze erreicht. Der Vorschlag wird für alle vier Ziele neu optimiert. Die Diagramme vergleichen Flächen und Einwohner für dieselben Punkte und die jeweilige neue Auswahl. `model/validate.py` prüft die Treffermengen der 260 Szenarien und zählt die Berliner Reichweite-Varianten vor dem letzten Gleichstand vollständig aus. Als Gegenprobe bringt die Einzelrangfolge 12 neue Flächen, schrittweises Neuzählen 26. 1.000 unabhängige Python-Ziehungen (Startwerte 0 bis 999) ergeben den Median 7 und das mittlere Intervall 6 bis 8. Die Spannweite dieses Laufs ist 1 bis 16.
* Die Kandidaten sind Vorschläge zur Prüfung. Reale Eingänge, Sperren, Barrierefreiheit, öffentliches Baurecht, Leitungen, Entwässerung und Betrieb sind nicht bestätigt. `model/fieldwork.py` erzeugt in `model/wegepruefung.csv` 20 offene Fälle für die Vor-Ort-Kontrolle. Begehungen und Nutzertests stehen aus. `model/fieldwork.py` überschreibt keine vorhandenen Listen. Die Dateien für eigene Beobachtungen bleiben außerhalb des Quellarchivs.

## Dateien

- `public/data/places.json` enthält alle Standorte mit ihren Treffern, Wohnzellen, Bestandsbrunnen und Beispielwegen. `paths.json` enthält die Wege zwischen Kandidaten und Flächen. `squares.json` liefert die Zellumrisse. `residential.json` enthält für alle relevanten Zellen die Wege zum Bestand und zu den Kandidaten bis 400 m.
- `plans.json`, `radii.json` und `model/results.csv` enthalten die exakten Modelllösungen. `variants.json` enthält die acht gleichwertigen Berliner Lösungen für die Flächenreichweite. `model/table.py` erzeugt `public/ergebnisse.html` und `public/results.html` für den Zugriff ohne JavaScript.
- `model/map.py` generiert die lokalen Geometriekacheln. `src/cartography.ts` zeichnet die Punktmatrix und Straßen. Die Punkte in der Grundkarte stellen Landnutzung dar und sind keine Bevölkerungsdichte. Kartennamen sind manuell platzierte Orientierungstexte.
- `src/model.ts` berechnet die eigene Wahl, den Vergleich und den Export. `tests/model.test.ts` prüft alle 13 Gebiete sowie Sonderfälle.

## Herkunft und Nachnutzung

ChatGPT und OpenAI Codex unterstützten Recherche, Konzept, Modellierung, Datenaufbereitung, Implementierung, Gestaltung, Texte und Tests. Die Berechnung läuft ohne KI.

Alle Datenquellen stehen in [licenses/sources.txt](licenses/sources.txt), einschließlich der Aufbereitung. Eigener Code unter MIT, eigene Texte und Gestaltung unter CC BY 4.0. Fremdmaterial behält die jeweiligen Lizenzen. Die vollständigen Hinweise stehen in `public/hinweise.txt`.

## Reichweite in einer anderen Stadt berechnen

Das kleine Werkzeug `model/coverage.py` arbeitet unabhängig von Berlin. Mit NumPy und SciPy aus `model/requirements.txt` reicht eine CSV mit vorab berechneten Fußwegen. Ein Beispiel für ein Budget von zwei Standorten lässt sich im Projektverzeichnis ausführen.

```sh
python model/coverage.py model/example.csv --budget 2 --radius 300
python model/test_coverage.py
```

Jede Zeile enthält einen möglichen Standort (`site`), eine Nachfragefläche (`area`), den Weg zwischen beiden (`walk_m`) und den kürzesten Weg der Fläche zu einem Bestandsbrunnen (`existing_m`). Die IDs sind frei wählbar. Strecken in Metern mit Dezimalpunkt angeben. Ein leeres Bestandsfeld bedeutet, dass es keinen Bestandsbrunnen innerhalb des untersuchten Radius gibt. Unbekannte oder ungeprüfte Bestandswege vorher klären. Alle erreichbaren Paare bis zur größten untersuchten Weggrenze müssen enthalten sein.

Das Ergebnis im Beispiel umfasst Park, Playground und School. Plaza hat bereits Zugang. Die Optimierung zählt jede zusätzliche Fläche einmal und wählt bei Gleichstand die kleinere Zahl an Standorten. Das Werkzeug rechnet allein die Reichweite nach. Die Berliner Wärme- und Wohnziele und die weiteren Kriterien für Gleichstände stehen in `model/solve.py`. Der Test vergleicht die Maxima der 13 Gebiete für fünf Weggrenzen.

## Luftbildprüfung und Prüfblatt

Die Übersicht zeigt das Orthophoto DOP20RGBI 2025 mit einer separat gezeichneten Route im selben Koordinatensystem. `python model/orthophoto.py` lädt sieben Prüfausschnitte in den Cache und erzeugt das Titelbild und die Routenkoordinaten neu. Die Bildprüfung vom 26.12.2026 umfasste zwei Beispiele für Umwege und die fünf Reichweitenstandorte. Sie verändert die Berechnung nicht. Gebäude entlang der Luftlinie sind erkennbar, alternative Zugänge und Sperren bleiben vor Ort zu prüfen. Am Hagenower Ring verdienen insbesondere die nördlichen Wege eine Kontrolle.

Die [deutsche](https://amirm11248.github.io/stadtquelle-berlin/pruefblatt.pdf) und [englische](https://amirm11248.github.io/stadtquelle-berlin/briefing.pdf) Druckfassung enthalten die fünf Standorte sowie eine nach Unsicherheit geordnete Ortsprüfung. Nach Änderungen mit `npm run build`, `node scripts/briefings.mjs` und `npm run release` neu erzeugen. Das Skript rendert lokal mit der öffentlichen Basisadresse für anklickbare Links. Für ein anderes Projekt die Adresse in `scripts/briefings.mjs` anpassen.
