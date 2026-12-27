"""Generate provenance and social context without touching source bytes."""

import gzip, hashlib, re, platform, subprocess
from collections import Counter
from download import layers
from core import *


def sha(b):
    return hashlib.sha256(b).hexdigest()


def verify():
    for row in Path("model/sha256.txt").read_text().splitlines():
        digest, name = row.split()
        if sha(Path(name).read_bytes()) != digest:
            raise ValueError(name)


def mss():
    return json.loads(gzip.decompress(Path("model/frozen/mss.json.gz").read_bytes()))[
        "features"
    ]


def report(name, d):
    Path("reports").mkdir(exist_ok=True)
    Path("reports/" + name + ".json").write_text(
        json.dumps(
            d, ensure_ascii=False, allow_nan=False, indent=2, default=lambda n: n.item()
        )
    )


def join():
    sites = json.loads((OUT / "places.json").read_text())["sites"]
    features = mss()
    zones = [shape(f["geometry"]) for f in features]
    assert (
        all(sh.is_valid(zones))
        and len({f["properties"]["plr_id"] for f in features}) == len(features) == 542
    )
    tree = sh.STRtree(zones)
    raw = {p["pitid"]: g for p, g in zip(*read("play"))}
    context = []
    for s in sites:
        pt = raw[s["key"]].representative_point()
        hits = tree.query(pt, predicate="intersects")
        if len(hits) != 1 or not pt.within(zones[hits[0]]):
            context.append([None, None, "boundary" if len(hits) else "outside"])
            continue
        p = features[hits[0]]["properties"]
        k = p["si_n"]
        assert (
            p["zeit"] == 202412
            and p["si_v"]
            == {
                1: "hoch",
                2: "mittel",
                3: "niedrig",
                4: "sehr niedrig",
                -9999: "Planungsraum ohne Zuordnung",
            }[k]
        )
        context.append([p["plr_id"], k if p["kom"] == "gültig" else None, p["kom"]])
    dump("context.json", context)
    print(Counter(r[1] for r in context))


def manifest():
    urls = re.findall(
        "https://daten.berlin.de/[^\\s]+", Path("licenses/sources.txt").read_text()
    )
    sources = {}
    for (name, layer), idx in zip(
        {**layers, "mss": "mss_2025:mss2025_indizes_542"}.items(),
        [1, 0, 2, 4, 3, 3, 5, 6, 8],
    ):
        b = (
            gzip.decompress(Path("model/frozen/mss.json.gz").read_bytes())
            if name == "mss"
            else (CACHE / (name + ".json")).read_bytes()
        )
        r = json.loads(b)
        f = r["features"]
        assert (
            r["numberMatched"]
            == r["numberReturned"]
            == len(f)
            == len({i["id"] for i in f})
        )
        assert r["crs"]["properties"]["name"].endswith("25833")
        digest = hashlib.sha256()
        for i in sorted(f, key=lambda i: i["id"]):
            digest.update(
                json.dumps(
                    i, sort_keys=True, allow_nan=False, separators=(",", ":")
                ).encode()
            )
        g = np.array([shape(i["geometry"]) for i in f])
        assert not sh.is_empty(g).any() and np.isfinite(sh.bounds(g)).all()
        sources[name] = dict(
            layer=layer,
            metadata=urls[idx],
            url=f"https://gdi.berlin.de/services/wfs/{layer.split(':')[0]}?service=WFS&version=2.0.0&request=GetFeature&typeNames={layer}&outputFormat=application/json&srsName=EPSG:25833",
            bounds=r["bbox"],
            invalid=int((~sh.is_valid(g)).sum()),
            matched=len(f),
            responseUTC=r["timeStamp"],
            sha256=sha(b),
            bytes=len(b),
            sortedFeaturesSHA256=digest.hexdigest(),
            fields=list(f[0]["properties"]),
        )
        print(name, len(f), sources[name]["invalid"], flush=True)
        del f, r, b, g
    report(
        "manifest",
        dict(
            schema=2,
            base="787c360caf7b6f4ec485fc9b2561c5887777b99c",
            snapshot="9b3bd071d6ef",
            provider="Geoportal Berlin",
            licence="https://www.govdata.de/dl-de/zero-2-0",
            crs="EPSG:25833",
            wfs=sources,
            credits="licenses/sources.txt",
            census=dict(
                date="2022-05-15",
                crs="EPSG:3035",
                bytes=(CACHE / "census.zip").stat().st_size,
                url="https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip",
                licence="https://www.govdata.de/dl-de/by-2-0",
                extraction="model/census.py",
            ),
            aerial=dict(metadata=urls[7], date="2025", recipe="model/orthophoto.py"),
            pins=Path("model/sha256.txt").read_text().splitlines(),
            python=platform.python_version(),
            requirements=Path("model/requirements.txt").read_text().splitlines(),
        ),
    )


if __name__ == "__main__":
    verify()
    join()
    manifest()
