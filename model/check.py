"""Reproducible robustness, baselines, source manifest and non-JS fallback."""

import hashlib
import json
import random
from pathlib import Path
from statistics import quantiles

from download import layers
from solve import CACHE, OUT, dump, sites, solve
from table import generate

plans = json.loads((OUT / "plans.json").read_text())
steps = [200, 280, 300, 320, 400]
runs = {}
for area, plan in plans.items():
    runs[area] = {d: plan if d == 300 else solve(area, d) for d in steps}
dump("radii.json", runs)


def reach(i, d=300):
    return {
        j
        for j, dist in sites[i]["reach"]
        if dist <= d and (sites[j]["walk"] is None or sites[j]["walk"] > d)
    }


def merged(ids, d=300):
    return set.union(*(reach(i, d) for i in ids))


def warm(places):
    return sum((sites[j]["pet"] or 0) >= 35 for j in places)


ids = range(len(sites))


def gain(i, hit=frozenset()):
    f = reach(i) - hit
    return -len(f), -warm(f), i


single = sorted(ids, key=gain)[:5]
greedy = []
for _ in range(5):
    greedy.append(
        min(
            (i for i in ids if i not in greedy),
            key=lambda j: gain(j, merged(greedy) if greedy else set()),
        )
    )
rand = [len(merged(random.Random(seed).sample(ids, 5))) for seed in range(1000)]
print(
    "Zufall",
    min(rand),
    quantiles(rand),
    max(rand),
    "Rang",
    single,
    len(merged(single)),
    "Schrittweise",
    greedy,
    len(merged(greedy)),
)
print("Weggrenze, feste Wahl, neu optimiert")
for d in steps:
    print(
        d,
        len(merged(plans["Berlin"]["reach"]["ids"], d)),
        runs["Berlin"][d]["reach"]["total"],
    )
files = [CACHE / (key + ".json") for key in layers] + [CACHE / "census.zip"]
Path("model/sha256.txt").write_text(
    "".join(
        hashlib.sha256(f.read_bytes()).hexdigest() + "  " + str(f) + "\n" for f in files
    )
)
generate(plans, sites)
