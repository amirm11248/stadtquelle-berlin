"""Measure coverage of census centroids before considering a population mode."""

import csv
import hashlib
import subprocess
import zipfile

from core import *

archive = CACHE / "census.zip"
if not archive.exists():
    subprocess.run(
        [
            "curl",
            "-fsSL",
            "https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip",
            "-o",
            str(archive),
        ],
        check=True,
    )
print("Zensus ZIP SHA-256", hashlib.sha256(archive.read_bytes()).hexdigest())
import pandas as pd

with zipfile.ZipFile(archive) as z:
    frame = pd.read_csv(
        z.open("Zensus2022_Bevoelkerungszahl_100m-Gitter.csv"),
        sep=";",
        encoding="latin1",
    )
assert frame.iloc[:, 0].is_unique
props, districts = read("districts")
bounds = sh.total_bounds(districts)
left, bottom, right, top = Transformer.from_crs(
    25833, 3035, always_xy=True
).transform_bounds(*bounds)
f = frame[frame.x_mp_100m.between(left, right) & frame.y_mp_100m.between(bottom, top)]
points = sh.points(
    *Transformer.from_crs(3035, 25833, always_xy=True).transform(
        f.x_mp_100m, f.y_mp_100m
    )
)
ix, di = sh.STRtree(districts).query(points, predicate="intersects")
print(
    "Multiple districts:",
    len(ix) - len(set(ix)),
    "on boundary:",
    sum(sh.touches(points[ix], districts[di])),
)
assert len(ix) == len(set(ix))
pop = pd.to_numeric(f.iloc[ix].Einwohner, errors="coerce")
known = pop.notna().values & (pop.values >= 0)
print(
    "Unknown or suppressed:",
    f.iloc[ix[~known]].Einwohner.value_counts(dropna=False),
    "zero:",
    sum(pop == 0),
)
print("All", pop[known].sum())
di, ix, n = di[known], ix[known], pop.values[known]
_, edges = network()
_, _, _, gap = snap(points[ix], sh.STRtree(edges), edges)
with open("model/census-audit.csv", "w") as stream:
    writer = csv.writer(stream)
    writer.writerow(
        ["Gebiet", "Zellen", "Einwohner"]
        + [
            s + str(d)
            for d in (30, 50, 75)
            for s in ["Zellen_", "Personen_", "Prozent_"]
        ]
    )
    for i, name in [(-1, "Berlin")] + [(i, p["namgem"]) for i, p in enumerate(props)]:
        mask = di >= 0 if i == -1 else di == i
        row = [name, mask.sum(), n[mask].sum()]
        for cutoff in (30, 50, 75):
            included = mask & (gap <= cutoff)
            row.extend(
                [
                    included.sum(),
                    n[included].sum(),
                    round(100 * n[included].sum() / n[mask].sum(), 2),
                ]
            )
        writer.writerow(row)
        print(*row)
# Border sensitivity: 100 m squares potentially split by the city line.
city = sh.transform(
    sh.union_all(districts),
    Transformer.from_crs(25833, 3035, always_xy=True).transform,
    interleaved=False,
)
x, y = f.x_mp_100m.values, f.y_mp_100m.values
boxes = sh.box(x - 50, y - 50, x + 50, y + 50)
sh.prepare(city)
split = sh.intersects(city, boxes) & ~sh.covers(city, boxes)
inside = np.zeros(len(f), bool)
inside[ix] = True
for mask in [split & inside, split & ~inside]:
    print("Split cells and residents", mask.sum(), f.iloc[mask].Einwohner.sum())
mask = gap <= 50
np.savez(
    CACHE / "cells.npz",
    xy=sh.get_coordinates(points[ix[mask]]),
    pop=n[mask],
    district=np.array([props[d]["namgem"] for d in di[mask]]),
)
