**[Deutsch](README.md) | [English](README.en.md)**

# StadtQuelle Berlin

**Wo helfen zusätzliche Trinkbrunnen in Berlin am meisten?** Mit fünf neuen Brunnen lägen **26 weitere Spielflächen** höchstens 300 m Fußweg von einem Brunnen entfernt. Wer zuerst Quartiere mit niedrigem Sozialstatus versorgen möchte, würde andere Standorte wählen.

**[StadtQuelle öffnen](https://amirm11248.github.io/stadtquelle-berlin/)** · [Rundgang für die Jury](submission/jury-walkthrough.de.md) · [Ergebnisse ohne JavaScript](https://amirm11248.github.io/stadtquelle-berlin/plaene.html)

*Wähle in der App **DE** für Karten, Tabellen und Exporte auf Deutsch.*

![Übersicht am Hagenower Ring mit Luftbild, direkter Verbindung und tatsächlichem Verlauf des Modellwegs](docs/screenshots/home-1440.webp)

## Was der Fußweg verändert

Am **Hagenower Ring** liegen zwischen Spielfläche und Brunnen 246 m Luftlinie. Der kürzeste Weg im Modell führt um die Wohnhäuser herum und misst 528 m. Ein Kreis auf der Karte würde die Fläche als versorgt zählen.

- **Bestand** · Bei 219 Brunnen im Sommermodell liegen 341 von 1.648 untersuchten Spielflächen im 300-m-Kreis. Entlang des Fußwegenetzes sind es nur 201.
- **Zuwachs** · Der ursprüngliche Reichweitenplan mit fünf Standorten erhöht die Zahl von 201 auf 227 (12,2 % auf 13,8 %). Mehrere Teilflächen können zu derselben Anlage gehören.
- **Budget** · Mit 1, 3, 5, 10 oder 20 Standorten gewinnt Berlin im jeweiligen Reichweitenplan 6, 16, 26, 46 oder 82 Flächen hinzu. Jedes Budget wird separat optimiert.

## Selbst planen

Wähle auf der **Karte** ganz Berlin oder einen Bezirk, stelle das Budget ein und öffne einen Vorschlag. Über **Eigene Standorte wählen** kannst du Punkte austauschen. Überschneidungen zählen nur einmal.

![Berliner Reichweitenplan mit fünf nummerierten Standorten und dem jeweiligen Zuwachs in der Liste](docs/screenshots/berlin-reichweite-1440.webp)

<img align="right" width="160" src="docs/screenshots/map-390.webp" alt="Mobile Karte im Dunkelmodus mit fünf Vorschlägen und Auswahl des Planungsziels">

### Welche Flächen kommen hinzu?

Öffne **Vergleich** und wähle für Berlin zweimal fünf Brunnen. Wechsle im zweiten Plan von **Reichweite** zu **Gerechtigkeit**. Elf neue Flächen erreichen beide Pläne, 15 nur der erste und zehn nur der zweite.

Über die per Tastatur bedienbare Liste lassen sich Wege und Alternativen prüfen. Teile den Kartenausschnitt als Link oder nimm CSV und Prüfblatt zur Ortsbegehung mit.

[Alle acht Ansichten](submission/screenshots/) · [Prüfblatt für fünf Standorte (PDF)](https://amirm11248.github.io/stadtquelle-berlin/pruefblatt.pdf)

<br clear="right">

![Vergleich der beiden Fünferpläne mit gemeinsamen, wegfallenden und hinzukommenden Flächen](docs/screenshots/compare-1440.webp)

## Sechs Ziele bei fünf Standorten

Jede Zeile zeigt einen eigenen Berliner Plan. Die ersten vier Zahlen beziehen sich auf neu erreichte Spielflächen. Die letzte Spalte zählt Menschen in neu erreichten Wohnzellen. Sie sagt nicht voraus, wer einen Brunnen nutzen wird.

| Ziel | Bis 300 m | Warm | MSS 3–4 | Bis 280 m | Wohnbevölkerung |
|---|---:|---:|---:|---:|---:|
| Reichweite | 26 | 6 | 5 | 21 | 7.896 |
| Kompromiss | 21 | 11 | 5 | 18 | 4.866 |
| Hitze | 15 | 15 | 0 | 14 | 5.353 |
| Wohnen | 8 | 4 | 1 | 8 | 22.495 |
| Gerechtigkeit | 21 | 7 | 11 | 18 | 7.473 |
| Mit Abstand | 25 | 6 | 5 | 25 | 8.143 |

**Reichweite** maximiert die Zahl der neu erreichten Spielflächen. **Wohnen** priorisiert die Bevölkerung in neu erreichten Zensuszellen.

**Hitze** priorisiert Flächen mit einer modellierten physiologisch äquivalenten Temperatur (PET) ab 35 °C um 14 Uhr. Der **Kompromiss** maximiert diese Zahl bei mindestens 80 % der maximalen Reichweite. Dieselbe Mindestreichweite gilt für die folgenden zwei Ziele.

**Gerechtigkeit** erreicht elf statt fünf Flächen in Gebieten mit niedrigem oder sehr niedrigem Status im Monitoring Soziale Stadtentwicklung (MSS). Der Index beschreibt Quartiere und erlaubt keine Aussage über Einzelpersonen.

**Mit Abstand** verzichtet auf eine Fläche, erreicht dafür vier weitere innerhalb von 280 m. Für den Bestand gelten weiterhin 300 m. Die 20 m Reserve sind eine Planungsannahme. [Release und Downloads](docs/release.md) · [Vergleich und Sensitivitätsanalysen (EN)](https://github.com/amirm11248/stadtquelle-berlin/blob/v2.0.0-rc.1/reports/competition-release.md) · [Zahlen aller Budgets (JSON)](public/data/budgets.json)

## Wie die Standorte entstehen

Für jede gewidmete Spielfläche sucht das Modell vom Innenpunkt aus einen Anschluss ans öffentliche Fußwegenetz in höchstens 50 m Entfernung. Dort liegt ein möglicher Brunnen. Für Spielflächen und Mittelpunkte von Zensuszellen zählt der kürzeste Weg einschließlich Anschluss. Die Optimierung wählt die Kombination mit dem größten gemeinsamen Nutzen für das gewählte Ziel. Bereits versorgte Flächen und Zellen bleiben beim Zuwachs außen vor.

[Methodik](submission/methodik.de.md) · [Netz, Optimierung und Gegenproben](TECHNIK.md) · [Solver-Zertifikate](reports/certificates.json)

## Daten aus Berlin

Das Modell verbindet Trinkwasserbrunnen, öffentliche Spielflächen und Fußgängernetz aus dem Geoportal Berlin (Abruf 18.12.2026) mit der Klimaanalyse 2022, dem Zensus 2022 und dem MSS 2025 (Status Dezember 2024). Das Luftbild stammt aus den Berliner Orthophotos 2025.

[Datenkatalog](submission/datenquellen.de.md) · [Katalogstand (JSON)](reports/catalogue.json) · [Datenqualität (EN)](reports/data-quality.md) · [Quellen und Lizenzen](licenses/sources.txt)

## Was geprüft ist und was offen bleibt

Ein unabhängig aufgebauter Graph prüft die Wege und die Ergebnisse der 260 ursprünglichen Szenarien. Die Optimalitätsnachweise gelten für die 1.648 Prüfpunkte (C0). Die erweiterte Suche entlang von Straßen (C1) bleibt ein separates Experiment.

Bei 88 Flächen fehlt ein eindeutiger Klimawert. Sie zählen weiterhin zur Reichweite. Der Betrieb der Bestandsbrunnen ist nicht live bestätigt. **Die Vorschläge sind keine genehmigten Baustellen.** Zugänge, Barrierefreiheit, Leitungen, Betrieb und Genehmigungen müssen vor Ort und mit den zuständigen Stellen geklärt werden. [Luftbildprüfung](reports/desktop-audit.md)

## Lokal starten und Ergebnisse prüfen

**1. App mit enthaltenen Daten** · Getestet mit Node.js 22.23 und npm 10.

```sh
npm ci
npm test
npm run dev
```

Nach dem Stoppen des Entwicklungsservers erzeugt `npm run build` die Website in `dist/`. Anschließend mit Chrome `npm run test:browser` ausführen. Für Chromium siehe [Startanleitung](TECHNIK.md#lokal-starten).

**2. Veröffentlichte Ergebnisse prüfen** · Für den exakten Stand [v2.0.0-rc.1](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) in einer frischen Kopie dieses Tags arbeiten (Modell `9b3bd071d6ef`).

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r model/requirements.txt
python model/validate.py
python model/test_scenarios.py
python model/test_coverage.py
python model/coverage.py model/example.csv --budget 2 --radius 300
```

Der letzte Befehl berechnet die maximale Reichweite für eine Beispieltabelle unabhängig vom Berliner Modell.

**3. Berlin aus Rohdaten nachrechnen** · Der Git-Checkout enthält keinen vollständigen Rohdaten-Cache. Lade `stadtquelle-inputs.tar.gz` vom verlinkten Release, prüfe die dort angegebene SHA-256-Summe und entpacke das Archiv im Projektverzeichnis.

```sh
tar -xzf stadtquelle-inputs.tar.gz
python model/audit.py
python model/replay.py replay .runs/reproduction
```

Die unabhängige Prüfung liest die Originaldaten. Der erneute Modelllauf arbeitet in einer eigenen Kopie. Ein neuer Datenabruf kann abweichen. [Vollständiger Ablauf](TECHNIK.md#datenstand-und-nachrechnung)

## Orientierung im Repository

[App](src/) · [Abgeleitete Daten](public/data/) · [Python-Modell](model/) · [Tests](tests/) · [Prüfberichte](reports/) · [Wettbewerbsunterlagen](submission/)

## Rechte und KI-Unterstützung

Eigener Code steht unter [MIT](LICENSE), eigene Texte und Gestaltung unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bitte StadtQuelle Berlin nennen und die Anwendung verlinken. Für Daten und Komponenten gelten die [jeweiligen Hinweise](public/hinweise.txt).

ChatGPT und OpenAI Codex unterstützten Recherche, Konzept, Modellierung, Datenaufbereitung, Implementierung, Gestaltung, Texte und Tests. Die Standortberechnung läuft ohne KI.
