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

# Competition extension. Rebuild status by intersecting the full point array
# with each planning polygon. No use of the optimiser or its coverage code.
if not (public / "budgets.json").exists():
    sys.exit(0)
import csv, gzip, hashlib
from collections import Counter

for row in Path("model/sha256.txt").read_text().splitlines():
    digest, name = row.split()
    path = cache / Path(name).name if name.startswith(".cache/") else Path(name)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, name
zones = json.loads(gzip.decompress(Path("model/frozen/mss.json.gz").read_bytes()))[
    "features"
]
matches = defaultdict(list)
for z in zones:
    polygon = geom(z)
    for j in np.flatnonzero(sh.intersects(polygon, points[play_ids])):
        matches[j].append(props(z) if polygon.contains(points[play_ids[j]]) else None)
classes = []
for j, (zone, status, reason) in enumerate(
    json.loads((public / "context.json").read_text())
):
    match = matches[j][0] if len(matches[j]) == 1 else None
    code = (
        {"hoch": 1, "mittel": 2, "niedrig": 3, "sehr niedrig": 4}.get(match["si_v"])
        if match
        else None
    )
    assert (zone, status) == (match and match["plr_id"], code)
    classes.append(code)
    i = play_ids[j]
    snap = lines[edges[i]].interpolate(along[i])
    assert [round(v, 6) for v in to_geo(snap.x, snap.y)] == sites[j]["tap"]
    assert [round(v, 6) for v in to_geo(points[i].x, points[i].y)] == sites[j]["point"]
    assert (
        " / ".join(
            sorted(
                props(f)["namgem"]
                for f, poly in zip(districts, polygons)
                if poly.intersects(snap)
            )
        )
        or "ungeklärt"
    ) == sites[j]["tapDistrict"]


def write(name, data):
    Path("reports/" + name + ".json").write_text(
        json.dumps(
            data,
            ensure_ascii=False,
            allow_nan=False,
            indent=2,
            default=lambda n: n.item(),
        )
    )


def distribution(v):
    return dict(
        median=float(np.median(v)),
        P90=float(np.quantile(v, 0.9)),
        maximum=float(max(v)),
        within={x: int(sum(v <= x)) for x in [30, 50, 75]},
    )


components = []
remaining = set(graph)
while remaining:
    todo = [remaining.pop()]
    size = 0
    while todo:
        node = todo.pop()
        size += 1
        for _, n in graph[node]:
            if n in remaining:
                remaining.remove(n)
                todo.append(n)
    components.append(size)
regions = {}
for d in scores:
    selected = [
        j
        for j, i in enumerate(play_ids)
        if d in ("Berlin", props(play[i])["bezirkname"])
    ]
    regions[d] = dict(
        eligible=len(selected),
        excluded=sum(d in ("Berlin", props(f)["bezirkname"]) for f in play)
        - len(selected),
        existing=sum(baseline.get(play_ids[j], np.inf) <= 300 for j in selected),
        noRouteWithinSearch=sum(play_ids[j] not in baseline for j in selected),
        air=sum(sites[j]["air"] <= 300 for j in selected),
        missingPET=sum(sites[j]["pet"] is None for j in selected),
        MSS=dict(Counter(str(classes[j]) for j in selected)),
    )
low = sorted(
    [d for d in regions if d != "Berlin"],
    key=lambda d: regions[d]["existing"] / regions[d]["eligible"],
)[:3]
q = dict(
    regions=regions,
    raw=len(rows("play")),
    dedicated=len(play),
    nonDedicated=len(rows("play")) - len(play),
    missingPIT=sum(not props(f)["pitid"] for f in play),
    duplicatePIT=len(play) - len(set(props(f)["pitid"] for f in play)),
    water=len(taps),
    restricted=len(rows("water")) - len(water),
    waterOutside=len(water) - len(taps),
    segments=len(lines),
    excludedSegments=json.loads(Path("reports/manifest.json").read_text())["wfs"][
        "network"
    ]["matched"]
    - len(lines),
    km=sum(sh.length(lines)) / 1000,
    components=len(components),
    largestNodes=max(components),
    crossDistrict=sum(s["district"] != s["tapDistrict"] for s in sites),
    playGap=distribution(gaps[: len(play)]),
    waterGap=distribution(gaps[len(play) : first_home]),
    cellGap=distribution(gaps[first_home:]),
    population=int(sum(people)),
    linked=int(sum(people[homes - first_home])),
    unclassifiedZones=sum(props(z)["si_n"] == -9999 for z in zones),
    low=low,
)
write("data-quality", q)
b = json.loads((public / "budgets.json").read_text())
assert b["low"] == low and b["version"] == published["version"]


def score(sub, d, margin=20):
    pool = {}
    for u in sub:
        for i, r in walks[u].items():
            if r <= 300 < baseline.get(i, np.inf):
                pool[i] = min(pool.get(i, 301), r)
    js = [
        lookup[i]
        for i in pool
        if i in lookup and d in ("Berlin", props(play[i])["bezirkname"])
    ]
    return dict(
        total=len(js),
        warm=sum((sites[j]["pet"] or 0) >= 35 for j in js),
        missing=sum(sites[j]["pet"] is None for j in js),
        Q=sum(pool[play_ids[j]] <= 300 - margin for j in js),
        E=sum(classes[j] in [3, 4] for j in js),
        U=sum(sites[j]["district"] in low for j in js),
        unknown=sum(classes[j] is None for j in js),
        residents=int(
            sum(
                people[i - first_home]
                for i in pool
                if i in home_district and d in ("Berlin", home_district[i])
            )
        ),
        fine=sum(round(100 * max(0, (sites[j]["pet"] or 0) - 35)) for j in js),
    )


verified = []
seenKeys = set()
cert = json.loads(Path("reports/certificates.json").read_text())
for row in csv.DictReader(open("reports/scenarios.csv")):
    d, k, g = row["scope"], int(row["K"]), row["goal"]
    key = f"{d}/{k}/{g}"
    assert key not in seenKeys
    seenKeys.add(key)
    ids = list(map(int, row["ids"].split()))
    assert len(set(ids)) == len(ids) == int(row["used"]) <= k and all(
        d in ("Berlin", sites[j]["district"]) for j in ids
    )

    values = score(ids, d, int(row["margin"]))
    assert all(int(row[f]) == v for f, v in values.items()), (key, values)
    for name, val, bound, gap, status, _ in cert[key]:
        assert (
            status == 0
            and gap <= 1e-10
            and abs(bound - val) < 1e-5
            and val == dict(**values, slots=-len(ids), order=-sum(ids) - len(ids))[name]
        )
    family = b["plans"][str(k)][d]
    if g in family:
        assert family[g] == dict(ids=ids, **values)
        if k == 5 and g in scores[d]["300"]:
            assert ids == scores[d]["300"][g]["ids"]
    if g.startswith(("balance", "equity", "robust", "access")):
        pct = {"equity70": 70, "equity90": 90}.get(g, 80)
        assert (
            values["total"]
            >= int(row["floor"])
            == (family["reach"]["total"] * pct + 99) // 100
        )
    losses = []
    for i in ids:
        rest = score([j for j in ids if j != i], d, int(row["margin"]))
        losses.append(
            [
                i,
                values["total"] - rest["total"],
                values["residents"] - rest["residents"],
            ]
        )
    verified.append([key, losses])
for d in scores:
    totals = [b["plans"][str(k)][d]["reach"]["total"] for k in (1, 3, 5, 10, 20)]
    assert totals == sorted(totals)
    for k in (1, 3, 5, 10, 20):
        for g in ("reach", "heat", "balance", "homes", "equity", "robust"):
            assert f"{d}/{k}/{g}" in seenKeys
write("verified", dict(legacy=count, verified=verified))
print("Checked", len(verified), "policy and budget scores")
cases = []
for num, why, j, name, x, y, desc, *_ in json.loads(
    Path("reports/sample.json").read_text()
):
    s = sites[j]
    i = play_ids[j]
    candidate = int(desc.split()[1]) if desc.startswith("Vorschlag") else None
    if candidate is None:
        actual = baseline[i]
        value = s["walk"]
        assert abs(distances([(i, gaps[i])], 3100)[taps[s["walkTap"]]] - actual) < 1e-7
    else:
        actual = walks[candidate][i]
        value = dict(sites[candidate]["reach"])[j]
    assert abs(actual - value) <= 0.000051
    cases.append(
        dict(
            case=num,
            rule=why,
            id=j,
            key=s["key"],
            candidate=candidate,
            name=name,
            nearestAir=published["water"][s["airTap"]]["id"],
            nearestWalk=published["water"][s["walkTap"]]["id"]
            if "walkTap" in s
            else None,
            air=s["air"],
            model=value,
            independent=float(actual),
            difference=float(actual - value),
            calculation="calculation_consistent",
            snapshot=published["version"],
            installation="unknown",
        )
    )
assert cases[0]["nearestAir"] == cases[0]["nearestWalk"]
write("cases", cases)

# Independent C1 check: start at both endpoints plus every projection
# on that segment. No need to split the primary graph or reuse its weights.
expanded_checks = {}
for step in [50, 25]:
    source = Path(f"reports/C1-{step}.json")
    if not source.exists():
        continue
    for goal, plan in json.loads(source.read_text())["plans"].items():
        pool = {}
        for key, x, y, *extra in plan["sites"]:
            if not extra:
                ds = walks[
                    next(j for j, s in enumerate(sites) if key == "C0/" + s["key"])
                ]
            else:
                edge, at, *_ = extra
                point = lines[edge].interpolate(at)
                assert point.distance(sh.Point(x, y)) < 0.001
                first, last = ends[edge]
                graph["point/-1"] = [(at, first), (lines[edge].length - at, last)] + [
                    (abs(at - t), "point/" + str(i)) for t, i in cuts[edge]
                ]
                ds = distances([(-1, 0)], 300)
            for i, r in ds.items():
                if i >= 0 and r <= 300 < baseline.get(i, np.inf):
                    pool[i] = min(pool.get(i, 301), r)
        js = [lookup[i] for i in pool if i in lookup]
        stats = dict(
            total=len(js),
            warm=sum((sites[j]["pet"] or 0) >= 35 for j in js),
            missing=sum(sites[j]["pet"] is None for j in js),
            Q=sum(pool[play_ids[j]] <= 280 for j in js),
            E=sum(classes[j] in [3, 4] for j in js),
            U=sum(sites[j]["district"] in low for j in js),
            unknown=sum(classes[j] is None for j in js),
            residents=int(
                sum(people[i - first_home] for i in pool if i in home_district)
            ),
            fine=sum(round(100 * max(0, (sites[j]["pet"] or 0) - 35)) for j in js),
        )
        assert stats == plan["score"], (goal, stats)
        expanded_checks[f"{step}/{goal}"] = js
write("expanded-checks", expanded_checks)
print("Checked", len(expanded_checks), "expanded plans")

curve = json.loads(Path("reports/curve.json").read_text())
numbers = json.loads((public / "curve.json").read_text())
assert len(numbers) == 20 and numbers == sorted(numbers)
for k, v in curve.items():
    assert len(set(v["ids"])) == len(v["ids"]) <= int(k)
    assert score(v["ids"], "Berlin") == v["score"]
    assert v["stages"][0][1] == numbers[int(k) - 1] == v["score"]["total"]
    if k in b["plans"]:
        assert v["score"]["total"] == b["plans"][k]["Berlin"]["reach"]["total"]
heuristics = json.loads(Path("reports/greedy.json").read_text())
for key, v in heuristics.items():
    d, k, g = key.split("/")
    assert len(set(v["ids"])) == int(k) and score(v["ids"], d) == v["score"]
    if v["passes80"] or g in ("total", "residents", "warm"):
        ref = b["plans"][k][d][
            dict(total="reach", residents="homes", warm="heat", E="equity", Q="robust")[
                g
            ]
        ]
        assert v["score"][g] <= ref[g]
variants = json.loads((public / "variants.json").read_text())
for v in variants:
    stats = score(v["ids"], "Berlin")
    assert stats["residents"] == v["residents"] and all(
        stats[g] == b["plans"]["5"]["Berlin"]["reach"][g]
        for g in ("total", "warm", "fine")
    )
print(
    "Checked",
    len(curve),
    "curve points,",
    len(heuristics),
    "greedy scores and",
    len(variants),
    "variants",
)
