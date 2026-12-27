"""Model connection segments, walking routes and reachable sets. No joins at geometric crossings."""

from collections import defaultdict

import hashlib
import networkx as nx
import scipy.spatial as spatial
from core import *
from shapely.ops import substring


def climate(pts):
    matches = defaultdict(list)
    for layer in ["parks", "residential"]:
        props, polys = read(layer)
        for i, j in zip(*sh.STRtree(polys).query(pts, predicate="intersects")):
            matches[i].append(props[j]["pet14h"])
        print(layer, len(matches), flush=True)
    return [matches[i][0] if len(matches[i]) == 1 else None for i in range(len(pts))]


def run():
    pp, areas = read("play", lambda p: p["widmung"] == "gewidmet")
    fp, w = read("water", lambda p: not p["einschraenkungen"])
    road, lines = network()
    tree = sh.STRtree(lines)
    print("Network", len(road), flush=True)
    p = sh.point_on_surface(areas)
    with np.load(CACHE / "cells.npz") as archive:
        cells = dict(archive)
    allpoints = np.concatenate([p, w, sh.points(cells["xy"])])
    idx, along, snapped, gaps = snap(allpoints, tree, lines)
    ok = np.flatnonzero(gaps <= 50)
    n = int(sum(ok < len(p)))
    pt = allpoints[ok]
    m = len(ok) - len(cells["xy"])
    props = [(pp + fp)[i] for i in ok[:m]]
    lineid, along, snapped, gaps = idx[ok], along[ok], snapped[ok], gaps[ok]
    print("Areas, water", n, m - n, flush=True)
    pet = climate(pt[:n])
    print("missing", pet.count(None), flush=True)
    cuts = defaultdict(list)
    for i, (l, d) in enumerate(zip(lineid, along)):
        cuts[l].append((d, i))
    graph = nx.Graph()

    def edge(a, b, k, start, end):
        dist = end - start
        if not graph.has_edge(a, b) or graph[a][b]["weight"] > dist:
            graph.add_edge(a, b, weight=dist, k=k, src=a, start=start, end=end)

    for k, r in enumerate(road):
        a, b = r["von_vp"], r["bis_vp"]
        start = 0
        for d, i in sorted(cuts[k]):
            edge(a, i, k, start, d)
            a, start = i, d
        edge(a, b, k, start, lines[k].length)

    def route(nodes):
        points = []
        for a, b in zip(nodes, nodes[1:]):
            e = graph[a][b]
            geom = substring(lines[e["k"]], e["start"], e["end"])
            points.extend(list(geom.coords)[:: 1 if a == e["src"] else -1])
        return (
            [coords(sh.Point(xy)) for xy in sh.LineString(points).simplify(0.8).coords]
            if len(points) > 1
            else []
        )

    # Virtual source connects to the actual fountains via their off-network segments.
    for i in range(n, m):
        graph.add_edge(-1, i, weight=gaps[i])
    distances, routes = nx.single_source_dijkstra(graph, -1, cutoff=3000)
    graph.remove_node(-1)
    air = spatial.cKDTree(sh.get_coordinates(pt[n:m])).query(sh.get_coordinates(pt[:n]))
    print(
        "Air",
        sum(air[0] <= 300),
        "walk",
        sum(distances.get(i, float("inf")) + gaps[i] <= 300 for i in range(n)),
        flush=True,
    )
    import sys

    if "--expand" in sys.argv:
        from expand import experiment

        return experiment(
            road, lines, tree, pt, snapped, gaps, n, m, cuts, graph, distances, cells
        )
    fountains = []
    for i in range(n, m):
        pr = props[i]
        fountains.append(
            dict(
                id=pr["nummer"],
                name=pr["standort"],
                point=coords(pt[i]),
                tap=coords(snapped[i]),
                kind=pr["trinkbrunnenart"],
                district=pr["bezirk"],
            )
        )
    district_props, district_shapes = read("districts")
    by_point = defaultdict(list)
    for i, j in zip(
        *sh.STRtree(district_shapes).query(snapped[:n], predicate="intersects")
    ):
        by_point[i].append(district_props[j]["namgem"])
    assert len({pr["pitid"] for pr in props[:n]}) == n
    grid = []
    # Keep both distances. Changing radius changes the existing supply as well.
    cell_info = {}
    links = []
    totals = defaultdict(int)
    existing = defaultdict(int)
    for i in range(m, len(pt)):
        district = str(cells["district"][i - m])
        value = int(cells["pop"][i - m])
        totals[district] += value
        if distances.get(i, 1e9) + gaps[i] <= 300:
            existing[district] += value
            grid.append(None)
        else:
            grid.append((district, value, coords(pt[i])))
    used = {}
    result = []
    examples = []
    paths = []
    for i, pr in enumerate(props[:n]):
        reach = []
        homes = []
        links.append([])
        cost, walks = nx.single_source_dijkstra(graph, i, cutoff=400)
        paths.append({})
        for j, d in cost.items():
            if isinstance(j, int) and j >= m:
                old = distances.get(j, 1e9) + gaps[j]
                new = d + gaps[j]
                if new <= 400 and old > 200 and new < old:
                    k = j - m
                    cell_info[k] = [
                        str(cells["district"][k]),
                        int(cells["pop"][k]),
                        float(old) if old <= 400 else None,
                    ]
                    links[i].append([k, float(new)])
                    if new <= 300 < old:
                        homes.append(used.setdefault(k, len(used)))
            if isinstance(j, int) and j < n and d + gaps[j] <= 400:
                if d + gaps[j] <= 300 and j != i:
                    paths[i][j] = route(walks[j])
                reach.append([j, round(float(d + gaps[j]), 4)])
        record = dict(
            homes=sorted(homes),
            id=i,
            key=pr["pitid"],
            district=pr["bezirkname"],
            tapDistrict=" / ".join(sorted(by_point[i])) or "ungeklärt",
            name=pr["namenr"].strip(),
            area=pr["ortstlname"],
            pet=pet[i],
            point=coords(pt[i]),
            tap=coords(snapped[i]),
            gap=round(float(gaps[i]), 2),
            air=round(float(air[0][i]), 4),
            airTap=int(air[1][i]),
            walk=None
            if i not in distances
            else round(float(distances[i] + gaps[i]), 4),
            reach=sorted(reach, key=lambda r: r[1]),
        )
        if i in routes:
            record["walkTap"] = routes[i][1] - n
        if record["air"] <= 300 and i in routes and record["walk"] > 300:
            dest = n + record["airTap"]
            try:
                length, nodes = nx.single_source_dijkstra(
                    graph, i, target=dest, cutoff=3000
                )
                examples.append(
                    dict(
                        id=i,
                        path=route(nodes),
                        length=float(length + gaps[i] + gaps[dest]),
                    )
                )
                if pr["bezirkname"] == "Lichtenberg":
                    print(
                        i,
                        pr["namenr"],
                        record["air"],
                        record["walk"],
                        examples[-1]["length"],
                        fountains[dest - n]["name"],
                    )
            except nx.NetworkXNoPath:
                pass
        result.append(record)
    dump("residential.json", {"cells": cell_info, "links": links})
    dump("paths.json", paths)
    if Path("reports").is_dir():
        Path("reports/existing-paths.json").write_text(
            json.dumps(
                {
                    str(i): route(routes[i][1:])
                    for i in range(n)
                    if i in routes and distances[i] <= 1100
                }
            )
        )
    fingerprint = hashlib.sha256()
    for payload in [result, fountains, grid, cell_info, links]:
        fingerprint.update(json.dumps(payload, ensure_ascii=False).encode())
    version = fingerprint.hexdigest()[:12]
    dump(
        "places.json",
        dict(
            version=version,
            cells=[grid[k] for k in used],
            population=totals,
            existing=existing,
            sites=result,
            water=fountains,
            examples=examples,
        ),
    )


if __name__ == "__main__":
    run()
