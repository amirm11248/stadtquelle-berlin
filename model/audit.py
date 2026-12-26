"""Recalculate the published scores directly from cached WFS and census inputs.

This is a second implementation of the walking graph and distances. It does
not import the project's data preparation, routing or optimization functions.
It verifies the scores of the selected points, not proof of MILP optimality.
"""

import heapq
import json
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

import numpy as np
import pandas as pd
import shapely as sh
from pyproj import Transformer

cache = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".cache")
public = Path("public/data")
published = json.loads((public / "places.json").read_text())
scores = json.loads((public / "radii.json").read_text())
sites = published["sites"]


def rows(name):
    response = json.loads((cache / (name + ".json")).read_bytes())
    assert response["numberMatched"] == len(response["features"])
    return response["features"]


def props(row):
    return row["properties"]


def geom(row):
    return sh.geometry.shape(row["geometry"])


districts = rows("districts")
polygons = [geom(f) for f in districts]
play = [f for f in rows("play") if props(f)["widmung"] == "gewidmet"]
origins = [geom(f).representative_point() for f in play]
water = [geom(f) for f in rows("water") if not props(f)["einschraenkungen"]]
with zipfile.ZipFile(cache / "census.zip") as archive:
    source = pd.read_csv(
        archive.open("Zensus2022_Bevoelkerungszahl_100m-Gitter.csv"),
        sep=";",
        encoding="latin-1",
    )
x0, y0, x1, y1 = Transformer.from_crs(25833, 3035, always_xy=True).transform_bounds(
    *sh.total_bounds(polygons)
)
cut = source[
    source.x_mp_100m.between(x0 - 200, x1 + 200)
    & source.y_mp_100m.between(y0 - 200, y1 + 200)
]
centers = sh.points(
    *Transformer.from_crs(3035, 25833, always_xy=True).transform(
        cut.x_mp_100m, cut.y_mp_100m
    )
)
ix, region = sh.STRtree(polygons).query(centers, predicate="within")
assert len(ix) == len(set(ix))
people = cut.Einwohner.values[ix]
assert (people >= 0).all()
first_home = len(origins) + len(water)
points = np.concatenate([origins, water, centers[ix]])

# Retain parallel edges in adjacency lists. Split each line at its own projections.
lines = []
ends = []
for row in rows("network"):
    info = props(row)
    if info["oe_nutzung"] == "yes" and info["vricht"] == "B" and not info["gilt_bis"]:
        lines.append(sh.LineString(row["geometry"]["coordinates"]))
        ends.append((info["von_vp"], info["bis_vp"]))
lines = np.array(lines)
edges = sh.STRtree(lines).nearest(points)
gaps = sh.distance(lines[edges], points)
along = sh.line_locate_point(lines[edges], points)
usable = np.flatnonzero(gaps <= 50)
play_ids = usable[usable < len(origins)]
taps = usable[(usable >= len(origins)) & (usable < first_home)]
homes = usable[usable >= first_home]
assert len(play_ids) == len(sites)
assert len(taps) == len(published["water"])
cuts = defaultdict(list)
for i in usable:
    cuts[edges[i]].append((along[i], int(i)))
graph = defaultdict(list)


def connect(u, v, distance):
    graph[u].append((distance, v))
    graph[v].append((distance, u))


for k, (start, end) in enumerate(ends):
    at = 0
    for distance, i in sorted(cuts[k]):
        node = "point/" + str(i)
        connect(start, node, distance - at)
        start, at = node, distance
    connect(start, end, lines[k].length - at)


def distances(starts, limit):
    queue = [(d, "point/" + str(i)) for i, d in starts]
    heapq.heapify(queue)
    done = set()
    reached = {}
    while queue:
        cost, u = heapq.heappop(queue)
        if u in done:
            continue
        if cost > limit:
            break
        done.add(u)
        if u.startswith("point/"):
            index = int(u[6:])
            reached[index] = cost + gaps[index]
        for distance, v in graph[u]:
            if v not in done and cost + distance <= limit:
                heapq.heappush(queue, (cost + distance, v))
    return reached


baseline = distances([(j, gaps[j]) for j in taps], 3000)
climate = rows("parks") + rows("residential")
temperatures = defaultdict(list)
for j, k in zip(
    *sh.STRtree([geom(f) for f in climate]).query(
        points[play_ids], predicate="intersects"
    )
):
    temperatures[j].append(props(climate[k])["pet14h"])
home_district = {i: props(districts[region[i - first_home]])["namgem"] for i in homes}
for district in published["population"]:
    local = [i for i in homes if home_district[i] == district]
    assert (
        sum(people[i - first_home] for i in local) == published["population"][district]
    )
    assert (
        sum(people[i - first_home] for i in local if baseline.get(i, np.inf) <= 300)
        == published["existing"][district]
    )

lookup = {i: j for j, i in enumerate(play_ids)}
walks = []
# Reconstruct the census-cell identity independently of the two published index spaces.
residential = json.loads((public / "residential.json").read_text())
expanded = {int(k): v for k, v in residential["cells"].items()}
to_geo = Transformer.from_crs(25833, 4326, always_xy=True).transform
compact = {tuple(coords): k for k, (_, _, coords) in enumerate(published["cells"])}
assert len(compact) == len(published["cells"])
home_id = {i: k for k, i in enumerate(homes)}
seen = set()
used = set()
routes = {item["id"]: item for item in published["examples"]}
assert len(routes) == len(published["examples"])
checked_routes = 0
for j, i in enumerate(play_ids):
    site = sites[j]
    assert props(play[i])["pitid"] == site["key"]
    assert props(play[i])["bezirkname"] == site["district"]
    assert site["walk"] == (round(float(baseline[i]), 4) if i in baseline else None)
    assert site["pet"] == (temperatures[j][0] if len(temperatures[j]) == 1 else None)
    walk = {k: d for k, d in distances([(i, 0)], 400).items() if d <= 400}
    assert {
        lookup[k]: round(float(d), 4) for k, d in walk.items() if k in lookup
    } == dict(site["reach"]), j
    grid = sorted(
        (home_district[k], people[k - first_home])
        for k, d in walk.items()
        if k >= first_home and d <= 300 < baseline.get(k, np.inf)
    )
    assert grid == sorted(tuple(published["cells"][k][:2]) for k in site["homes"]), j
    # A missing baseline in the sparse table means no existing tap within 400 m.
    expected = {}
    compact_ids = set()
    for k, d in walk.items():
        old = baseline.get(k, np.inf)
        if k not in home_id or old <= 200 or d >= old:
            continue
        key = home_id[k]
        seen.add(key)
        expected[key] = d
        district, pop, existing = expanded[key]
        assert (district, pop) == (home_district[k], people[k - first_home])
        assert (existing is None and old > 400) or (
            existing is not None and abs(existing - old) < 1e-7
        )
        if d <= 300 < old:
            pos = tuple(round(v, 6) for v in to_geo(points[k].x, points[k].y))
            compact_ids.add(compact[pos])
    assert sorted(compact_ids) == sorted(site["homes"]), j
    used.update(compact_ids)
    raw = residential["links"][j]
    observed = dict(raw)
    assert len(raw) == len(observed) and observed.keys() == expected.keys(), j
    assert all(abs(d - observed[k]) < 1e-7 for k, d in expected.items()), j
    air = sh.distance(points[i], points[taps])
    assert abs(min(air) - site["air"]) < 0.000051 and air[site["airTap"]] == min(air)
    if min(air) <= 300 < baseline.get(i, np.inf):
        destination = taps[site["airTap"]]
        via = distances([(i, gaps[i])], 3100)
        if destination in via:
            assert abs(via[destination] - routes[j]["length"]) < 1e-7, j
            assert abs(via[taps[site["walkTap"]]] - baseline[i]) < 1e-7
            checked_routes += 1
    walks.append(walk)
assert checked_routes == len(routes)
assert seen == expanded.keys() and len(used) == len(compact)
print(
    f"Verified {checked_routes} detours, {len(used)} mapped cells and {sum(map(len, residential['links']))} candidate-to-cell distances."
)

count = 0
assert len(scores) == 13
for district, runs in scores.items():
    assert set(runs) == {"200", "280", "300", "320", "400"}
    for radius, plans in runs.items():
        limit = int(radius)
        assert set(plans) == {"reach", "balance", "heat", "homes"}
        for goal, result in plans.items():
            pool = {
                k
                for i in result["ids"]
                for k, d in walks[i].items()
                if d <= limit < baseline.get(k, np.inf)
            }
            new = [
                lookup[k]
                for k in pool
                if k in lookup and district in ("Berlin", props(play[k])["bezirkname"])
            ]
            n = sum(
                people[k - first_home]
                for k in pool
                if k in home_district and district in ("Berlin", home_district[k])
            )
            actual = (
                len(new),
                sum((sites[j]["pet"] or 0) >= 35 for j in new),
                sum(sites[j]["pet"] is None for j in new),
                int(n),
            )
            assert actual == tuple(
                result[key] for key in ["total", "warm", "missing", "residents"]
            ), (district, limit, goal, actual)
            count += 1
print(
    f"Verified {count} scenarios against {len(lines)} walking segments, {len(sites)} sites, {len(taps)} fountains and {len(homes)} census cells."
)
