"""Generate German entry materials from audited outputs."""

from pathlib import Path
import json, csv

R = Path("reports")
S = Path("submission")
S.mkdir(exist_ok=True)


def load(p):
    return json.loads(Path(p).read_text())


def save(p, text):
    p.write_text(text.strip() + "\n")


def fmt(n):
    return f"{n:,}".replace(",", ".")


app = "https://amirm11248.github.io/stadtquelle-berlin/"
repo = "https://github.com/amirm11248/stadtquelle-berlin"
official = "https://www.berlin.de/moderne-verwaltung/e-government/"
manifest = load(R / "manifest.json")
catalogue = load(R / "catalogue.json")
q = load(R / "data-quality.json")
regions = q["regions"]
ber = regions["Berlin"]
m = load("public/data/places.json")
b = load("public/data/budgets.json")
p = b["plans"]["5"]["Berlin"]
r = p["reach"]
e = p["equity"]
rob = p["robust"]
verified = load(R / "verified.json")
assert (
    len(verified["verified"])
    == len(list(csv.DictReader(open(R / "scenarios.csv"))))
    == 396
)
cases = load(R / "desktop-audit.json")
ex = cases[0]
assert ex["nearestAir"] == ex["nearestWalk"]
air = ber["air"]
walk = ber["existing"]
n = ber["eligible"]
intro = f"""Wo sollte Berlin neue Trinkbrunnen prüfen? Am Hagenower Ring liegt derselbe Brunnen {round(ex["air"])} Meter Luftlinie und im Wegenetz {round(ex["model"])} Meter entfernt. StadtQuelle Berlin verbindet offene Daten über Trinkbrunnen, öffentliche Spiel- und Bewegungsflächen, Fußwege, Hitzebelastung, Sozialräume und Bevölkerung. Von {fmt(n)} untersuchten Flächen liegen {air} höchstens 300 Meter Luftlinie von einem Brunnen entfernt. Über das Wegenetz sind es {walk}.

Bezirke und Interessierte können auf Karte und Liste prüfen, was eine andere Verteilung bewirkt. Fünf neue Brunnen erreichen im Sommermodell bis zu {r["total"]} weitere Flächen an den untersuchten Punkten. Mit Vorrang für Quartiere mit niedrigem oder sehr niedrigem Status sind es {e["total"]}. Davon liegen {e["E"]} statt {r["E"]} in diesen Quartieren. Die Liste zeigt für jeden Vorschlag, was ohne ihn wegfiele. Routen, Prüfblätter und offener Code machen die Auswahl nachvollziehbar. Eingänge, Betrieb und Baubarkeit bleiben ungeklärt."""
assert len(intro) + 1 <= 1500
save(S / "kurzbeschreibung.de.txt", intro)
quality = f"Von {fmt(q['dedicated'])} gewidmeten Spiel- und Bewegungsflächen liegen {ber['excluded']} Innenpunkte weiter als 50 m vom verwendeten Netz entfernt. Bei den Trinkbrunnen entfallen {q['restricted']} wegen eingetragener Einschränkungen und weitere {q['waterOutside']} wegen des Abstands. Das sind Modellfilter. Für {ber['missingPET']} einbezogene Flächen ist kein eindeutiger PET-Wert zugeordnet."
missing = f"Die verwendete Spielplatzschicht liefert keine bestätigten Eingangspunkte. Ob Kennzeichen mehrere Teile einer Anlage zuverlässig zusammenführen, ist offen. Die {q['components']} Netzkomponenten und {ber['noRouteWithinSearch']} Flächen ohne Bestandsweg im Suchfenster verdienen eine Prüfung. Daraus folgt keine reale Sperre."
wish = "Hilfreich wären dauerhaft versionierte Abrufe, Eingangspunkte mit Barrierefreiheit, dokumentierte Anlagen-IDs, verknüpfte Wege und maschinenlesbare je Brunnen datierte Betriebszeiten, Störungen und Winterpausen. Die MSS-Ausnahmen sind im Datensatz gut erkennbar."
save(
    S / "datenfeedback.de.md",
    f"# Datenfeedback\n\n## Qualität\n\n{quality}\n\n## Fehlende Angaben\n\n{missing}\n\n## Wünsche\n\n{wish}",
)
method = f"Für jede gewidmete Fläche nutze ich einen Innenpunkt und den nächsten Punkt auf dem Fußwegenetz als möglichen Prüfpunkt. Die Berechnung verwendet EPSG:25833, maximal 50 m Anschluss und kürzeste Wege einschließlich der Anschlussstrecken. Python, Shapely und NetworkX bilden das Netz. SciPy und HiGHS wählen Standorte. Jede neu erreichte Fläche und jede Zensuszelle zählt einmal. Ein zweiter Graph prüft die Ergebnisse. TypeScript, React, Vite und lokale Kartendaten ermöglichen den Vergleich. Skripte unter {repo}/tree/main/model"
ai = "ChatGPT und Codex unterstützten Recherche, Konzept, Gestaltung, Text, Programmierung, Datenaufbereitung und Tests einschließlich der Luftbildsichtung. Zur Laufzeit trifft keine KI die Standortwahl."
save(
    S / "methodik.de.md",
    f"""# Welche Standorte sollte Berlin prüfen?

{method}

Das Sommermodell vom 18.12.2026 zählt veröffentlichte Flächeneinträge. Mehrere Einträge können zu einer Anlage gehören. Die {q["water"]} Brunnen ohne eingetragene Einschränkung im Modell haben keinen bestätigten Live-Status. Die 300 m sind ein Vergleichswert. Ein Haushalt oder ein Besuch lässt sich aus einem Zellmittelpunkt nicht ableiten.

## Technischer Anhang

Im Fußgängernetz zählen beidseitige, öffentlich genutzte Elemente ohne Enddatum. Verbindungen entstehen an gemeinsamen Netzknoten und den Projektionen auf die jeweilige Kante. Kreuzungen im Kartenbild allein erzeugen keine Verbindung. Die zusätzliche Strecke vom Innenpunkt bzw. Zellenzentrum zum Netz zählt mit. Der vorgeschlagene Brunnen liegt bereits am Weg. Der Bestand zählt auch über Bezirksgrenzen. Das Ursprungsgebiet bestimmt die Zuordnung der Kandidaten, die tatsächliche Lage steht daneben. Die Bezirksbudgets sind voneinander unabhängig.

Für höchstens 1, 3, 10 oder 20 und für genau 5 Punkte bleiben bereits bis 300 m versorgte Ziele außen vor. Fehlende Bestandswege im auf 3 km begrenzten Netzlauf zählen im Modell als unversorgt. Die Vereinigung aller erreichten Ziele bestimmt den Zuwachs. Der Verlust bei Entfernung eines Punktes kann kleiner sein als sein Beitrag beim schrittweisen Hinzufügen. Nur für die Bestandssituation außerhalb 300 m zählt die Robustheitsprüfung neue Wege bis 280 m. Die anderen Radiusläufe ändern beide Grenzen.

Die ganzzahlige Optimierung fixiert jede Stufe vor der nächsten. Reichweite zählt neue Flächen vor heißen Flächen, Hitze in umgekehrter Folge. Kompromiss maximiert Hitze bei mindestens 80 % der maximalen Reichweite desselben Gebiets und Budgets, aufgerundet. Bei diesen drei Zielen folgen die positiven PET-Überschreitungen in Hundertstelgrad. PET ist die physiologisch äquivalente Temperatur im Klimamodell um 14 Uhr. Die Schwelle von 35 °C ist eine Projektannahme. Fehlende Werte bleiben unbekannt. Wohnen zählt zuerst Einwohner neu erreichter Zellen des Zensus vom 15.05.2022, dann Flächen. Insgesamt sind {fmt(q["linked"])} von {fmt(q["population"])} Personen im Berliner Zellausschnitt ans Netz angebunden.

Gerechtigkeit und Mit Abstand verwenden dieselbe 80-%-Grenze. Erstere maximiert neue Flächen mit MSS-Status 3 oder 4 (Dezember 2024). Bei Gleichstand zählen berlinweit die drei Bezirke mit geringstem Ausgangsanteil ({", ".join(q["low"])}), dann Reichweite und Hitze. Im Bezirk entfällt der Bezirksschritt. Quartiersmerkmale sagen nichts über einzelne Menschen aus. Mit Abstand maximiert zuerst die Zahl der Wege bis 280 m, dann Reichweite und Hitze. Die 20 m sind eine Annahme ohne statistische Fehlerwahrscheinlichkeit. Am Ende entscheiden bei variabler Zahl weniger Punkte und anschließend die kleinere ID-Summe. Weitere Gleichstände sind möglich.

Die Optima gelten für C0 mit {fmt(n)} Projektionen. Für fünf Brunnen erreicht die schrittweise Auswahl ebenfalls {r["total"]} Flächen. Die breitere Suche bleibt ein Experiment. Sichtbare Straßenränder und Schatten reichen zur Beurteilung einer Installation nicht aus. Die Luftbildprüfung der {len(cases)} Routen ersetzt keine Prüfung von Zugängen, Betrieb, Genehmigung oder Leitungen. Es gab keine Ortsbegehung.

## Nachnutzung

[Anwendung]({app}) · [Code]({repo}) · [Versionen]({repo}/releases) · [Prüfblatt]({app}pruefblatt.pdf). Den eingefrorenen Datenanhang im Projektverzeichnis entpacken und nach Installation der Python-Abhängigkeiten mit `python model/replay.py replay .runs/reproduction` in ein neues Verzeichnis rechnen. Die unabhängige Prüfung kontrolliert die Ergebnisse, die Optimierungsprotokolle die Modelloptima.

{ai} Für Aussagen, Rechte und die Freigabe trägt die einreichende Person die Verantwortung. Software MIT, eigene Inhalte CC BY 4.0. Fremdmaterial nach den jeweiligen Quellen.""",
)
roles = [
    "Bestand, Einschränkungen und Netzanschluss",
    "Widmung, Innenpunkte und Vorschläge",
    "Netzknoten, Kanten und Wege",
    "PET 14 Uhr, Grün- und Siedlungsflächen",
    "Bezirkszuordnung",
    "Kartenhintergrund",
    "Kartenhintergrund",
    "DOP20RGBI 2025 mit separater Wegeebene",
    "Statusindex 12/2024 auf Planungsebene, Klassen 1 bis 4",
]
census = f"Zensus 2022 © Statistische Ämter des Bundes und der Länder, 2024. DL-DE/BY-2.0. 100-m-Raster vom 15.05.2022, Abruf 18.12.2026. Ausschnitt Berlin nach Zellmitte, EPSG:3035 nach EPSG:25833, Netzanschluss und Summen. {manifest['census']['url']}"
source = "# Quellen und Bearbeitung\n\nGeoportal Berlin · [DL-DE-Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Katalogangaben am 27.12.2026 geprüft. Die Abrufdaten sind keine Zusicherung der Aktualität.\n\n"
for i, item in enumerate(catalogue):
    title = item["title"].split(" - [")[0]
    date = "18.12.2026" if i < 7 else "26. und 27.12.2026" if i == 7 else "27.12.2026"
    source += (
        f"- [{title}]({item['url']}) · {item['provider']} · {date} · {roles[i]}.\n"
    )
save(
    S / "datenquellen.de.md",
    source
    + "\n"
    + census
    + f"\n\n[Parameter und Prüfsummen]({app}evidence/manifest.json) · [Lizenzen]({app}hinweise.txt) · [Modelltabellen]({app}evidence/scenarios.csv.gz) · [Quellarchiv]({app}stadtquelle-source.zip)",
)
save(
    S / "jury-walkthrough.de.md",
    f"""# StadtQuelle in 90 Sekunden

**0–15 Sekunden** · [Übersicht]({app}) öffnen. Am Hagenower Ring wechseln wir zwischen Luftlinie und Weg zum selben Brunnen. Aus {round(ex["air"])} werden {round(ex["model"])} Meter. Berlinweit erfüllen {air} von {fmt(n)} Flächen das Luftlinienkriterium, zu Fuß nur {walk}.

**15–35 Sekunden** · [Reichweite]({app}#ziel=reach) öffnen. Fünf neue Brunnen erhöhen die Zahl auf {walk + r["total"]}. Bei zehn wären es {walk + b["plans"]["10"]["Berlin"]["reach"]["total"]}. Der Zugewinn ist begrenzt. Wer profitiert bei gleicher Anzahl?

**35–55 Sekunden** · [Vergleich]({app}#ansicht=compare&von=reach&zu=equity) aufrufen. Gerechtigkeit erreicht {r["total"] - e["total"]} Flächen weniger, aber {e["E"] - r["E"]} mehr in Quartieren mit niedrigem oder sehr niedrigem Status. Über einzelne Besucher wissen wir nichts.

**55–75 Sekunden** · [Sewanstraße]({app}#ziel=reach&ort={m["sites"][1636]["key"]}) öffnen. Drei Wege liegen knapp unter der Grenze. Mit Abstand hält {rob["Q"]} von {rob["total"]} neuen Flächen innerhalb von 280 m. Baurecht und Eingänge bleiben offen.

**75–90 Sekunden** · [Alle Budgets ohne JavaScript]({app}plaene.html) zeigen. Für die Verwaltung enthält das Prüfblatt Koordinaten und Verluste je Standort. Über Daten sind Quellen und Rechenweg verfügbar.""",
)
save(
    S / "FORM_CHECKLIST.md",
    f"""# Private Abschlussprüfung

- [ ] [Bedingungen]({official}open-data-wettbewerb-1730431.php), [Formular]({official}neu__einreichungsformular_open-data-ideenwettbewerb_berlin_1_.docx?ts=1796393953) und [FAQ]({official}faq-_-open-data-ideenwettbewerb-berlin-2026-27.pdf?ts=1796393952) nochmals prüfen.
- [ ] Entstehung ab 01.10.2026, frühere Komponenten, Rechte, Teilnahmeberechtigung, höchstens zwei Einreichungen, Mindestalter 16 und ggf. schriftliche Einwilligung prüfen.
- [ ] Veröffentlichung freigeben. Versionsvorschlag `v2.0.0-rc.1` auf {repo} prüfen und den tatsächlich eingereichten Stand markieren. {app} sowie PDF, Quellarchiv, Quellen und Datenanhang ohne Anmeldung testen. Die neuen Links gelten erst nach Freigabe.
- [ ] Anwendung / Software, Deutsch mit englischer Oberfläche, {len(intro)} Zeichen ohne abschließenden Zeilenumbruch. Methodik, KI-Angabe, Datenfeedback, MIT und CC BY 4.0 prüfen.
- [ ] Privat ergänzen: Einreichungsart ___, amtlicher Name ___, ggf. Gruppe ___, E-Mail ___, öffentlicher Name ___ und freiwillig Telefon ___. Alle Erklärungen selbst prüfen und ankreuzen. Individuell ist ein Pseudonym allein laut FAQ unzureichend.
- [ ] Ausgefülltes Word- oder PDF-Formular mit öffentlichen Links bis 15.01.2027, 23:59 Uhr Berliner Zeit an opendata@senatskanzlei.berlin.de senden. Betreff „Ideenwettbewerb – StadtQuelle Berlin“. Am 14.01. senden und Eingangsbestätigung prüfen. Keine ZIP- oder GZ-Anhänge. Persönliche Angaben aus Git und Webverzeichnis heraushalten.""",
)
print("Description", len(intro), "characters")
