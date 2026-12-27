"""Generate aligned desktop review panels, retaining unmodified WMS JPEGs."""

from pathlib import Path
import json, csv, subprocess, hashlib, html
from pyproj import Transformer

R = Path("reports")
D = R / "aerial"
D.mkdir(exist_ok=True)


def load(p):
    return json.loads(Path(p).read_text())


m = load("public/data/places.json")
s = m["sites"]
routes = load("public/data/paths.json")
existing = load(R / "existing-paths.json")
cases = load(R / "cases.json")
project = Transformer.from_crs(4326, 25833, always_xy=True).transform
panels = []


def panel(key, path, title):
    pts = [project(*p) for p in path]
    xs, ys = zip(*pts)
    x, y = round((min(xs) + max(xs)) / 2), round((min(ys) + max(ys)) / 2)
    d = max(60, int(max(max(xs) - min(xs), max(ys) - min(ys)) * 0.56) + 18)
    bounds = [x - d, y - d, x + d, y + d]
    url = (
        "https://gdi.berlin.de/services/wms/dop_2025_fruehjahr?service=WMS&request=GetMap&version=1.1.1&layers=dop_2025&styles=&format=image/jpeg&srs=EPSG:25833&bbox="
        + ",".join(map(str, bounds))
        + "&width=600&height=600"
    )
    f = D / (key + ".jpg")
    if not f.exists():
        subprocess.run(["curl", "-fsSL", "--retry", "2", url, "-o", str(f)], check=True)
    assert f.read_bytes().startswith(b"\xff\xd8")
    xy = [
        (round((a - x + d) * 300 / d, 2), round((y + d - b) * 300 / d, 2))
        for a, b in pts
    ]
    line = " ".join(f"{a},{b}" for a, b in xy)
    dots = "".join(
        f'<circle cx="{a}" cy="{b}" r="7" stroke="white" fill="#124bff"/>'
        for a, b in (xy[0], xy[-1])
    )
    panels.append(
        f'<section id="{key}"><a href="{url}">{key} · {html.escape(title)} · {2 * d} m</a><svg viewBox="0 0 600 600"><image href="{f.name}" width="600" height="600"/><polyline points="{line}" fill="none" stroke="white" stroke-width="6"/><polyline points="{line}" fill="none" stroke="#154cff" stroke-width="3"/>{dots}</svg></section>'
    )
    return dict(
        url=url,
        bbox=bounds,
        sha256=hashlib.sha256(f.read_bytes()).hexdigest(),
        panel="aerial/index.html#" + key,
    )


for c in cases:
    i = c["id"]
    j = c["candidate"]
    path = (
        [
            s[i]["point"],
            *reversed(existing[str(i)]),
            m["water"][s[i]["walkTap"]]["point"],
        ]
        if j is None
        else [s[i]["point"], *reversed(routes[j].get(str(i), [])), s[j]["tap"]]
    )
    c.update(panel("r" + str(c["case"]), path, c["name"]))
    c.update(
        visual="not_reviewed",
        observation=None,
        reviewDate=None,
        decision="open",
        source="Geoportal Berlin DOP20RGBI 2025, EPSG:25833",
    )
plans = load("public/data/budgets.json")["plans"]["5"]["Berlin"]
extra = {}
for i in sorted({i for g in ["reach", "equity", "robust"] for i in plans[g]["ids"]}):
    extra[i] = panel("p" + str(i), [s[i]["tap"]], s[i]["name"])
for step in [50, 25]:
    for i, (ident, x, y, *_) in enumerate(
        load(R / f"C1-{step}.json")["plans"]["reach"]["sites"]
    ):
        key = f"x{step}-{i}"
        extra[key] = panel(
            key,
            [Transformer.from_crs(25833, 4326, always_xy=True).transform(x, y)],
            ident.split("/")[-1],
        )
(R / "site-windows.json").write_text(json.dumps(extra))
(D / "index.html").write_text(
    "<!doctype html><meta charset=utf-8><title>StadtQuelle · DOP 2025</title><style>body{font:14px system-ui}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:5px}a{display:block;min-height:40px}svg{width:100%}section:target{outline:3px solid blue}</style>Geoportal Berlin · DOP20RGBI 2025 · DL-DE-Zero 2.0 · EPSG:25833 · Norden oben / north up · Bildbreite / width (m) · Blau / blue = Modellweg oder Prüfpunkt / model route or proposal<main>"
    + "".join(panels)
    + "</main>"
)
if (R / "observations.json").exists():
    for c, obs in zip(cases, load(R / "observations.json"), strict=True):
        assert obs[0] == c["case"] and obs[1] == c["sha256"]
        c.update(visual=obs[2], observation=obs[3], reviewDate=obs[4])
(R / "desktop-audit.json").write_text(json.dumps(cases, ensure_ascii=False, indent=2))
with (R / "desktop-audit.csv").open("w") as f:
    w = csv.DictWriter(f, fieldnames=cases[0])
    w.writeheader()
    w.writerows(cases)
