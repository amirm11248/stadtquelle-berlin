"""Generate compact offline vector tiles as SVG paths grouped by land use."""

from collections import defaultdict

from core import *

(OUT / "tiles").mkdir(exist_ok=True)
merc = Transformer.from_crs(25833, 3857, always_xy=True).transform


def project(x, y):
    mx, my = merc(x, y)
    return (0.5 + mx / 40075016.68557849), (0.5 - my / 40075016.68557849)


def path(g, origin, scale, closed):
    a = sh.get_coordinates(g)
    v = np.rint((a - origin) * scale).astype(int)
    if len(v) < 2:
        return ""
    return "M" + " ".join("%d %d" % tuple(row) for row in v) + ("Z" if closed else "")


def tile(z, layers, labels):
    scale = 8192 * (2**z)
    size = 1 / (2**z)
    groups = {}
    tolerance = (0.32 if z == 10 else 0.18) / 256 * size
    for name, l in layers.items():
        g = sh.transform(np.asarray(l), project, interleaved=False)
        g = sh.simplify(g, tolerance, preserve_topology=False)
        groups[name] = (g, sh.STRtree(g))
    paths = []
    for x in range(int(0.534 * 2**z), int(0.541 * 2**z) + 1):
        for y in range(int(0.325 * 2**z), int(0.331 * 2**z) + 1):
            o = np.array([x, y]) * size
            lo = o - size * 0.06
            hi = o + size * 1.06
            bounds = sh.box(*lo, *hi)
            lines = {}
            for name, (g, tree) in groups.items():
                sub = g[tree.query(bounds)]
                if not len(sub):
                    continue
                sub = sh.get_parts(sh.clip_by_rect(sub, *lo, *hi))
                commands = []
                for p in sub:
                    if p.geom_type == "Polygon":
                        commands.append(path(p.exterior, o, scale, True))
                        for h in p.interiors:
                            commands.append(path(h, o, scale, True))
                    elif p.geom_type == "LineString":
                        commands.append(path(p, o, scale, False))
                lines[name] = "".join(commands)
            if lines:
                key = f"{z}-{x}-{y}"
                paths.append(key)
                if z == 13:
                    lines["names"] = labels.get((x, y), [])
                dump("tiles/" + key + ".json", lines)
    return paths


def prepare():
    props, land = read("land")
    layers = defaultdict(list)
    for r, g in zip(props, land):
        k = r["nutz"]
        cls = (
            "lake"
            if k == 110
            else "park"
            if k == 130
            else "forest"
            if k == 100
            else "green"
            if k >= 100 or k == 70
            else "rail"
            if k == 80
            else "industry"
            if k in (40, 60)
            else "city"
        )
        layers[cls].append(g)
    props, streets = read("streets")
    for p, g in zip(props, streets):
        layers["road" if p["strassenklasse1"] in ["III", "IV"] else "main"].append(g)
    props, districts = read("districts")
    layers["border"] = [g.boundary for g in districts]
    layers["berlin"] = [sh.union_all(districts)]
    geojson = {
        p["namgem"]: sh.geometry.mapping(
            sh.transform(g.simplify(14), geo, interleaved=False)
        )
        for p, g in zip(props, districts)
    }
    dump("districts.json", geojson)
    alltiles = tile(10, layers, {})
    print("Overview", len(alltiles), flush=True)
    labels = defaultdict(list)
    rp, roads = network()
    for r, l in zip(rp, roads):
        layers["foot"].append(l)
        if l.length > 66 and r["str_name"] and not r["str_name"].startswith("("):
            a, b = (
                l.interpolate(0.4, normalized=True),
                l.interpolate(0.6, normalized=True),
            )
            angle = np.degrees(np.arctan2(a.y - b.y, b.x - a.x))
            xy = l.interpolate(0.5, normalized=True)
            x, y = project(np.array([xy.x]), np.array([xy.y]))
            labels[(int(x[0] * 8192), int(y[0] * 8192))].append(
                [
                    r["str_name"],
                    *coords(xy),
                    round((angle + 90) % 180 - 90),
                    round(l.length),
                ]
            )
    alltiles += tile(13, layers, labels)
    print("All", len(alltiles))
    dump("tiles/index.json", alltiles)


if __name__ == "__main__":
    prepare()
