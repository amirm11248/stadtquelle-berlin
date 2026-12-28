**[Deutsch](release.md) | [English](release.en.md)** · [Übersicht](../README.md)

# StadtQuelle Berlin · v2.0.0-rc.1

[Anwendung](https://amirm11248.github.io/stadtquelle-berlin/) · [Veröffentlichung und Downloads](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) · [Prüfung nach dem Deployment](https://github.com/amirm11248/stadtquelle-berlin/releases/download/v2.0.0-rc.1/post-deployment-verification.md)

Der [Quellstand b5e4b56](https://github.com/amirm11248/stadtquelle-berlin/tree/b5e4b5601d08d09daaf78938204805030213267f) gehört zur [Pages-Ausgabe ce7dfbe](https://github.com/amirm11248/stadtquelle-berlin/commit/ce7dfbe52e2c4fa4cb7d76e00926ef2234a448a9). Der [lokale Prüfbericht](https://github.com/amirm11248/stadtquelle-berlin/blob/v2.0.0-rc.1/reports/competition-release.md) dokumentiert die Phase vor der Veröffentlichung. Maßgeblich sind Tag und Modellkennung 9b3bd071d6ef (Schema 2). Die interne npm-Version 1.0.0 bezeichnet kein eigenes öffentliches Release.

Die zweisprachige Karte und Liste unterstützen 1, 3, 5, 10 und 20 Standorte in Berlin oder einem Bezirk. Zur Auswahl stehen Reichweite, Kompromiss, Hitze, Wohnen, Gerechtigkeit und Mit Abstand. Eigene Pläne lassen sich vergleichen, teilen und als CSV exportieren.

Bei 219 Bestandsbrunnen erreichen 201 von 1.648 Spielflächen die 300-m-Grenze im Sommermodell. Fünf neue Standorte erhöhen die Zahl im Reichweitenplan auf 227. Gerechtigkeit erreicht 21 zusätzliche Flächen, davon elf in Gebieten mit niedrigem oder sehr niedrigem Status. Mit Abstand erreicht 25 zusätzliche Flächen schon bis 280 m. Die größere Kandidatenmenge C1 bleibt experimentell.

Die Ergebnisse gelten für Modellwege und Flächeneinträge. Betriebsstatus, tatsächliche Nutzung, Grundstücke, Leitungen und Genehmigungen sind offen.

## Downloads prüfen

- Für den Webbetrieb den Inhalt von `StadtQuelle-Berlin-Web.zip` über HTTPS ausliefern.
- Für die unabhängige Prüfung die Quellen am Tag auschecken und `stadtquelle-inputs.tar.gz` im frischen Checkout entpacken. [Python-Umgebung, Prüfung und Replay](../README.md#lokal-starten-und-ergebnisse-prüfen)
- `public-hashes.json` enthält die Prüfsummen der veröffentlichten Dateien. `post-deployment-verification.md` dokumentiert die Kontrolle von 346 Dateien und beiden Archiven.

Mit `shasum -a 256 StadtQuelle-Berlin-Web.zip stadtquelle-inputs.tar.gz` in dieser Reihenfolge vergleichen.

```text
3ce6261d553922ad59e7a1146b52196d0ab786743613550a01da703b62bf2774  StadtQuelle-Berlin-Web.zip
250a40ce71fbc1878b7f43ba692c660818dcb50ca22e849e2a5534a395e41b5c  stadtquelle-inputs.tar.gz
```
