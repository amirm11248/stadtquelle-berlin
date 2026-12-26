"""Compare the portable optimization with all 65 reach scenarios."""

import csv
import json
from pathlib import Path
from coverage import optimize

with Path("model/example.csv").open() as f:
    assert optimize(csv.DictReader(f), 2, 300)["areas"] == [
        "Park",
        "Playground",
        "School",
    ]
data = Path("public/data")
sites = json.loads((data / "places.json").read_text())["sites"]
for scope, runs in json.loads((data / "radii.json").read_text()).items():
    local = {s["id"] for s in sites if scope in ("Berlin", s["district"])}
    rows = [
        dict(
            site=str(i),
            area=str(j),
            walk_m=d,
            existing_m=str(sites[j]["walk"]) if sites[j]["walk"] is not None else "",
        )
        for i in local
        for j, d in sites[i]["reach"]
        if j in local
    ]
    for radius, plans in runs.items():
        assert (
            optimize(rows, 5, int(radius))["additional"] == plans["reach"]["total"]
        ), (scope, radius)
print("Example and 65 reach optima verified.")
