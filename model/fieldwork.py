"""Generate 20 distinct routes for subsequent human verification. No observation is inferred."""

import csv
import json
import random
from pathlib import Path

snapshot = json.loads(Path("public/data/places.json").read_text())
s, w = snapshot["sites"], snapshot["water"]
plans = json.loads(Path("public/data/plans.json").read_text())["Berlin"]
rows = []
used = set()


def pick(j, note, via=None):
    assert j not in used
    used.add(j)
    site = s[j]
    if via is None:
        fountain = w[site["walkTap"]]
        desc = "Bestand " + str(fountain["id"]) + " · " + fountain["name"]
        dist = site["walk"]
        target = fountain["point"]
    else:
        desc = "Vorschlag " + str(via) + " · " + s[via]["name"]
        dist = dict(s[via]["reach"])[j]
        target = s[via]["tap"]
    rows.append(
        [
            len(rows) + 1,
            note,
            j,
            site["name"],
            *site["point"],
            desc,
            *target,
            round(dist, 1),
            "offen",
            "",
            "",
            "",
            "",
            "",
            "",
        ]
    )


pick(1464, "Umweg am Hagenower Ring")
pick(1430, "Umweg am Upstallweg")
for j, d in s[1636]["reach"]:
    if 280 <= d <= 300:
        pick(j, "Knappe Weggrenze an der Sewanstraße", 1636)
assert len(rows) == 5
pool = [
    i
    for i, a in enumerate(s)
    if i not in used
    and a["district"] == "Lichtenberg"
    and a["walk"]
    and a["walk"] <= 650
]
for j in random.Random(20261218).sample(pool, 5):
    pick(j, "Zufall Lichtenberg, Startwert 20261218")
for id in plans["balance"]["ids"]:
    j = next(
        k
        for k, d in reversed(s[id]["reach"])
        if d <= 300 and k not in used and (s[k]["walk"] is None or s[k]["walk"] > 300)
    )
    pick(j, "Kompromiss · längster verfügbarer neuer Weg", id)
for j in (994, 1121):
    pick(j, "Brunnen im Nachbarbezirk")
for note in ["Sommerbetrieb abklären", "Kontrollweg 1", "Kontrollweg 2"]:
    pick(
        next(
            i
            for i, a in enumerate(s)
            if i not in used and a["walk"] and 100 <= a["walk"] < 250
        ),
        note,
    )
assert len(rows) == 20
import sys

if "--desktop" in sys.argv:
    Path("reports/sample.json").write_text(
        json.dumps([r[:10] for r in rows], ensure_ascii=False)
    )
    raise SystemExit
destination = Path("model/wegepruefung.csv")
if destination.exists():
    destination = destination.with_name("wegepruefung-" + snapshot["version"] + ".csv")
if destination.exists():
    print("Vorhandene Prüflisten bleiben erhalten.", destination)
    raise SystemExit(0)
with destination.open("x", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f, delimiter=";")
    writer.writerow(
        [
            "Fall",
            "Auswahlgrund",
            "Flächen-ID",
            "Start",
            "Länge (°)",
            "Breite (°)",
            "Ziel",
            "Länge (°)",
            "Breite (°)",
            "Modellweg (m)",
            "Status",
            "Datum",
            "Karte oder Begehung",
            "Zugang",
            "Sperren",
            "Quelle",
            "Entscheidung",
        ]
    )
    writer.writerows(rows)
