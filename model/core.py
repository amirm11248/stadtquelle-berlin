"""Common geometry routines. Coordinates are ETRS89 / UTM zone 33N throughout the analysis."""

import json
from pathlib import Path

import numpy as np
import shapely as sh
from pyproj import Transformer
from shapely.geometry import shape

CACHE = Path(".cache")
OUT = Path("public/data")
OUT.mkdir(parents=True, exist_ok=True)
geo = Transformer.from_crs(25833, 4326, always_xy=True).transform


def coords(p):
    return [round(v, 6) for v in geo(p.x, p.y)]


def read(name, accept=lambda p: True):
    data = json.loads((CACHE / (name + ".json")).read_bytes())
    assert data["numberMatched"] == len(data["features"])
    assert data["crs"]["properties"]["name"].endswith("25833")
    rows = [
        (r["properties"], r["geometry"])
        for r in data["features"]
        if accept(r["properties"])
    ]
    props, geom = zip(*rows)
    if name == "network":
        shapes = [sh.LineString(g["coordinates"]) for g in geom]
    else:
        shapes = [shape(g) for g in geom]
    return props, np.array(shapes)


def network():
    return read(
        "network",
        lambda p: p["oe_nutzung"] == "yes" and p["vricht"] == "B" and not p["gilt_bis"],
    )


def snap(geom, tree, edges):
    index = tree.nearest(geom)
    distances = sh.line_locate_point(edges[index], geom)
    points = sh.line_interpolate_point(edges[index], distances)
    gaps = sh.distance(points, geom)
    return index, distances, points, gaps


def dump(name, d):
    (OUT / name).write_text(
        json.dumps(d, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    )
