"""Portable maximum coverage for precomputed walking distances. No Berlin data required."""

import argparse
import csv
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_matrix


def optimize(rows, budget, radius):
    if budget < 1 or not math.isfinite(radius) or radius <= 0:
        raise ValueError("Use a positive site budget and walking radius")
    candidates, existing = {}, {}
    for row in rows:
        site, area = row["site"].strip(), row["area"].strip()
        length = float(row["walk_m"])
        old = float(row["existing_m"]) if row["existing_m"].strip() else None
        if (
            not site
            or not area
            or any(
                d < 0 or not math.isfinite(d) for d in (length, old) if d is not None
            )
        ):
            raise ValueError(f"Invalid record: {row}")
        if existing.setdefault(area, old) != old:
            raise ValueError(f"Inconsistent baseline for {area}")
        hits = candidates.setdefault(site, set())
        if length <= radius and (old is None or old > radius):
            hits.add(area)
    if not candidates:
        raise ValueError("No sites")
    areas = sorted(set().union(*candidates.values()))
    if not areas:
        return {"sites": [], "additional": 0, "areas": []}
    index = {area: i + 1 for i, area in enumerate(areas)}
    n, m = len(candidates), len(areas)
    # Row zero caps spending. Every credited area needs a selected site.
    r, c, v = [], [], []
    for i, hits in enumerate(candidates.values()):
        r.append(0)
        c.append(i)
        v.append(1)
        for area in hits:
            r.append(index[area])
            c.append(i)
            v.append(-1)
    for j in range(m):
        r.append(j + 1)
        c.append(n + j)
        v.append(1)
    matrix = coo_matrix((v, (r, c)), shape=(m + 1, n + m))
    result = milp(
        np.r_[np.ones(n), -np.ones(m) * (n + 1)],
        integrality=1,
        bounds=Bounds(0, 1),
        constraints=LinearConstraint(matrix, ub=np.r_[budget, np.zeros(m)]),
        options={"mip_rel_gap": 0},
    )
    if not result.success or result.mip_gap != 0:
        raise RuntimeError(result.message)
    chosen = [k for k, x in zip(candidates, result.x[:n]) if x > 0.5]
    hit = sorted(set().union(*(candidates[k] for k in chosen)))
    return {"sites": chosen, "additional": len(hit), "areas": hit}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--budget", type=int, default=5)
    parser.add_argument("--radius", type=float, default=300)
    args = parser.parse_args()
    with args.csv.open(encoding="utf-8-sig", newline="") as src:
        print(
            json.dumps(
                optimize(csv.DictReader(src), args.budget, args.radius),
                ensure_ascii=False,
            )
        )
