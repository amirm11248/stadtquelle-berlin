"""Generate bilingual results with a complete page in each language even without JS."""

from html import escape
from pathlib import Path

from core import OUT, json

names = {
    "reach": ("Reichweite", "Reach"),
    "balance": ("Kompromiss", "Balance"),
    "heat": ("Hitze", "Heat"),
    "homes": ("Wohnen", "Residents"),
}

DARK = ":root.dark{color-scheme:dark;--surface:#171f30;--ink:#eef3fb;--text:#c0ccdf;--line:#34455b;--blue:#92b9ff;--stripe:#222e42}"

STYLE = """
:root{color-scheme:light;--surface:#ffffff;--ink:#121a2b;--text:#465164;--line:#d6dbe4;--blue:#1746e5;--stripe:#f1f3f7}
__DARK__
body{font:1rem/1.55 system-ui,sans-serif;max-width:54rem;padding:0 5vw 3rem;margin:auto;color:var(--ink);background:var(--surface)}
header,footer{padding:1.2rem 0;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}
header b{font-size:1.35rem;letter-spacing:-.05em}
header a{margin-left:auto}
.controls{display:flex;align-items:center;flex-wrap:wrap;gap:.45rem;margin-left:auto}
select,button{background:var(--stripe);color:var(--ink);font:500 .9rem system-ui;min-height:2.5rem;padding:0 .6rem;border:1px solid var(--line);border-radius:.5rem;cursor:pointer}
button[aria-pressed=true]{color:white;background:#1746e5;border-color:#1746e5}
select{max-width:100%}
footer{border-top:1px solid var(--line);border-bottom:0;display:block;font-size:.88rem;margin-top:3rem}
a{color:var(--blue);text-underline-offset:.2em}
h1,h2{letter-spacing:-.04em;line-height:1.1}h1{font-size:clamp(2rem,6vw,3rem)}
h1,h2{font-family:inherit;letter-spacing:-.045em}h2{margin:2.5rem 0 .4rem}p{color:var(--text);max-width:75ch}section{break-inside:avoid}
nav{display:flex;flex-wrap:wrap;gap:.45rem 1rem;margin:1.6rem 0}
table{width:100%;font-variant-numeric:tabular-nums;border-collapse:collapse;line-height:1.35}
td,th{padding:.75rem .45rem;text-align:right;border-bottom:1px solid var(--line)}
thead{background:var(--stripe);color:var(--text)}th:first-child{text-align:left}
tbody td:first-of-type{font-weight:bold;color:var(--blue)}
@media(max-width:700px){.controls{width:100%;margin-left:0;justify-content:flex-start}select{font-size:.84rem}button,select{padding:0 .45rem}label{font-size:.875rem}}
@media(max-width:540px){table{font-size:clamp(.72rem,3.3vw,.91rem)}td,th{padding:.7rem .16rem}body{padding:0 3vw}}
@media print{header a,nav,footer a,.controls{display:none}body{padding:0}:root.dark{color-scheme:light!important;--surface:white;--ink:black;--text:black;--blue:black;--line:#aaa;--stripe:#eee}}
""".replace("__DARK__", DARK)


def report(plans, sites, en):
    def t(de, english):
        return english if en else de

    def number(value):
        return f"{value:,}".replace(",", t(".", ","))

    html = f"""<header>
<img src="./drop.svg" alt="" width="27" height="32"><b>StadtQuelle</b> Berlin
<a href="./">{t("Zur Karte", "Back to map")}</a>
<div class="controls">
<button lang="de" aria-label="DE – Deutsch" data-language="de">DE</button>
<button lang="en" aria-label="EN – English" data-language="en">EN</button>
<button data-language="auto" aria-label="Auto – {t("Sprache wie auf dem Gerät", "Use device language")}" title="{t("Sprache wie auf dem Gerät", "Use device language")}">Auto</button>
<label>{t("Design", "Theme")}
<select aria-label="{t("Darstellung", "Appearance")}">
<option value="auto">{t("Wie auf dem Gerät", "Use device setting")}</option>
<option value="light">{t("Hell", "Light")}</option>
<option value="dark">{t("Dunkel", "Dark")}</option>
</select></label></div>
<noscript><a href="{t("./results.html", "./ergebnisse.html")}" lang="{t("en", "de")}">{t("English", "Deutsch")}</a></noscript>
</header><main>"""
    if en:
        html += """<h1>Five fountains for Berlin</h1>
<p>How many more play areas and residents would be within a 300 m walk of a drinking fountain?
Each row shows the impact of five proposed fountains. Each district gets its own five sites,
so adding the districts together would count many more than five fountains.</p>
<p>Hot areas have a modelled heat exposure of at least 35 °C PET at 2 pm. PET is a measure of how hot it feels.
Some areas have no clear reading. The last column estimates how many more residents would be served,
using census grid cells. Routes and sites still need to be checked in person.</p>"""
    else:
        html += """<h1>Fünf Brunnen für Berlin</h1>
<p>Wie viele Spielflächen und Menschen erreichen erstmals einen Trinkbrunnen in höchstens 300 Metern Fußweg?
Jede Zeile zeigt die Wirkung von fünf neuen Brunnen. Jeder Bezirk bekommt seine eigenen fünf Vorschläge.
Die Bezirksergebnisse lassen sich deshalb nicht zum Berliner Ergebnis addieren.</p>
<p>„Warm“ sind neue Flächen mit mindestens 35 °C PET im Klimamodell um 14 Uhr. PET ist ein Maß für die gefühlte Temperatur.
Für einige Flächen fehlt ein eindeutiger Wert. Die letzte Spalte schätzt die zusätzliche Wohnbevölkerung anhand der Zensuszellen.
Wege und Standorte müssen vor Ort geprüft werden.</p>"""
    html += f'<nav aria-label="{t("Gebiete", "Areas")}">'
    for i, area in enumerate(plans):
        html += f'<a href="#gebiet-{i}">{escape(area)}</a>\n'
    html += "</nav>"
    for i, (area, solutions) in enumerate(plans.items()):
        local = [s for s in sites if area == "Berlin" or s["district"] == area]
        baseline = sum(s["walk"] is not None and s["walk"] <= 300 for s in local)
        current = t(
            f"Bisher in Reichweite sind {number(baseline)} von {number(len(local))} Spielflächen.",
            f"{number(baseline)} of {number(len(local))} play areas are already within reach.",
        )
        html += f"""
<section><h2 id="gebiet-{i}">{escape(area)}</h2>
<p>{current}</p>
<table aria-labelledby="gebiet-{i}"><thead><tr>
<th scope="col">{t("Ziel", "Goal")}</th>
<th scope="col">{t("Neue<br>Flächen", "New<br>areas")}</th>
<th scope="col">{t("Davon<br>warm", "Hot<br>areas")}</th>
<th scope="col">{t("PET<br>fehlt", "PET<br>missing")}</th>
<th scope="col">{t("Menschen<br>(ca.)", "Residents<br>(est.)")}</th></tr></thead><tbody>"""
        for goal, result in solutions.items():
            n = result["residents"]
            people = (n + 50) // 100 * 100 if n >= 100 else n
            html += (
                f'<tr><th scope="row">{t(*names[goal])}</th><td>{result["total"]}</td>'
                f"<td>{result['warm']}</td><td>{result['missing']}</td>"
                f"<td>{number(people)}</td></tr>\n"
            )
        html += "</tbody></table></section>"
    return (
        html
        + f"""</main>
<footer><a href="#oben">{t("Nach oben", "Back to top")}</a> ·
<a href="./hinweise.txt">{t("Quellen und Lizenzen", "Sources and licences")}</a> ·
<a href="./stadtquelle-source.zip" download>{t("Quellcode mit Rechenweg", "Source code and calculations")}</a>
<p>Geoportal Berlin · {t("Datenstand 18.12.2026", "Data as of 18 December 2026")} · Zensus 2022 © Statistische Ämter des Bundes und der Länder, 2024 · DL-DE/BY-2.0</p></footer>"""
    )


def generate(plans, sites):
    reports = {lang: report(plans, sites, lang == "en") for lang in ("de", "en")}
    for lang, other, filename, title in (
        ("de", "en", "ergebnisse.html", "Alle Ergebnisse"),
        ("en", "de", "results.html", "All results"),
    ):
        html = f"""<!doctype html>
<html lang="{lang}" data-results="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff">
<title>StadtQuelle Berlin · {title}</title>
<link rel="icon" href="./drop.svg">
<script src="./preferences.js"></script>
<style>{STYLE}</style>
<noscript><style>
.controls{{display:none}}
@media screen and (prefers-color-scheme:dark){{{DARK.replace(":root.dark", ":root")}}}
</style></noscript></head>
<body id="oben"><div id="report">{reports[lang]}</div>
<template id="alternate">{reports[other]}</template>
<script src="./results.js"></script></body></html>"""
        Path("public", filename).write_text(html, encoding="utf-8")


if __name__ == "__main__":
    generate(
        json.loads((OUT / "plans.json").read_text()),
        json.loads((OUT / "places.json").read_text())["sites"],
    )
