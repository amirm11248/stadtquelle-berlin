**[Deutsch](release.md) | [English](release.en.md)** · [Übersicht](../README.md)

# StadtQuelle Berlin · v2.0.0

[Anwendung](https://amirm11248.github.io/stadtquelle-berlin/) · [Veröffentlichung und Downloads](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0) · [Prüfung nach dem Deployment](https://github.com/amirm11248/stadtquelle-berlin/releases/download/v2.0.0/post-deployment-verification.md)

Diese stabile Version ergänzt die [Lizenzhinweise](../public/hinweise.txt) für Sliding Tabs und enthält die zweisprachige Dokumentation. Gegenüber [v2.0.0-rc.1](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) bleiben Modell, Eingangsdaten und Ergebnisse unverändert (9b3bd071d6ef, Schema 2). Im Rohdatenarchiv wurde nur `licenses/sources.txt` aktualisiert.

Die zweisprachige Karte und Liste unterstützen 1, 3, 5, 10 und 20 Standorte in Berlin oder einem Bezirk. Zur Auswahl stehen Reichweite, Kompromiss, Hitze, Wohnen, Gerechtigkeit und Mit Abstand. Eigene Pläne lassen sich vergleichen, teilen und als CSV exportieren.

Bei 219 Bestandsbrunnen erreichen 201 von 1.648 Spielflächen die 300-m-Grenze im Sommermodell. Fünf neue Standorte erhöhen die Zahl im Reichweitenplan auf 227. Gerechtigkeit erreicht 21 zusätzliche Flächen, davon elf in Gebieten mit niedrigem oder sehr niedrigem Status. Mit Abstand erreicht 25 zusätzliche Flächen schon bis 280 m. Die größere Kandidatenmenge C1 bleibt experimentell.

Die Ergebnisse gelten für Modellwege und Flächeneinträge. Betriebsstatus, tatsächliche Nutzung, Grundstücke, Leitungen und Genehmigungen sind offen.

## Downloads prüfen

- Für den Webbetrieb den Inhalt von `StadtQuelle-Berlin-Web.zip` über HTTPS ausliefern.
- Für die unabhängige Prüfung die Quellen am Tag auschecken und `stadtquelle-inputs.tar.gz` im frischen Checkout entpacken. [Python-Umgebung, Prüfung und Replay](../README.md#lokal-starten-und-ergebnisse-prüfen)
- `public-hashes.json` enthält die Prüfsummen der veröffentlichten Dateien. `post-deployment-verification.md` dokumentiert die Kontrolle von 346 Dateien und beiden Archiven.

Vergleiche die Ausgabe von `shasum -a 256 StadtQuelle-Berlin-Web.zip stadtquelle-inputs.tar.gz` mit den SHA-256-Werten auf der Release-Seite. Verwende beide Archive aus derselben Version.
