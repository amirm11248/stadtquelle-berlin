"""Sparse lexicographic optimisation. Only candidate variables need integrality:
for fixed sites every covered indicator can rise to 1 without cost."""

import csv, json, time
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_array

out = Path("public/data")


def read(key):
    return json.loads((out / (key + ".json")).read_text())


m = read("places")
sites = m["sites"]
context = read("context")
legacy = read("plans")
districts = list(legacy)[1:]


def local(d, s):
    return d == "Berlin" or s["district"] == d


def fresh(j):
    return sites[j]["walk"] is None or sites[j]["walk"] > 300


def baseline(d):
    ids = [i for i, s in enumerate(sites) if local(d, s)]
    return [sum(not fresh(i) for i in ids), len(ids)]


bases = {d: baseline(d) for d in legacy}
low = sorted(districts, key=lambda d: bases[d][0] / bases[d][1])[:3]


def problem(d, margin=20):
    ids = [i for i, s in enumerate(sites) if local(d, s)]
    a = {
        i: {
            j: r
            for j, r in sites[i]["reach"]
            if local(d, sites[j]) and fresh(j) and r <= 300
        }
        for i in ids
    }
    h = {
        i: {j for j in sites[i]["homes"] if d in ("Berlin", m["cells"][j][0])}
        for i in ids
    }
    return a, h


def union(ids, a, h, margin=20, pop=None):
    dist = {}
    for i in ids:
        for j, r in a[i].items():
            dist[j] = min(r, dist.get(j, 301))
    cells = {j for i in ids for j in h[i]}
    return dict(
        total=len(dist),
        warm=sum((sites[j]["pet"] or 0) >= 35 for j in dist),
        missing=sum(sites[j]["pet"] is None for j in dist),
        residents=sum(m["cells"][j][1] if pop is None else int(pop[j]) for j in cells),
        E=sum(context[j][1] in (3, 4) for j in dist),
        unknown=sum(context[j][1] is None for j in dist),
        U=sum(sites[j]["district"] in low for j in dist),
        Q=sum(r <= 300 - margin for r in dist.values()),
        fine=sum(round(100 * max(0, (sites[j]["pet"] or 0) - 35)) for j in dist),
    )


def optimize(a, h, k, fields, floor=0, margin=20, exact=False, pop=None):
    if k < 0 or (exact and k > len(a)):
        raise ValueError("Invalid budget")
    if not a:
        if floor:
            raise ValueError("Empty scope cannot meet floor")
        return [], union([], a, h, margin, pop), []
    # Combine demands having identical supporting sites. Singletons are linear in x.
    ids = list(a)
    n = len(ids)
    support = defaultdict(list)
    for col, i in enumerate(ids):
        for j, r in a[i].items():
            support["area", j].append(col)
            if "Q" in fields and r <= 300 - margin:
                support["Q", j].append(col)
        if "residents" in fields:
            for j in h[i]:
                support["residents", j].append(col)
    rows = {}
    weights = defaultdict(Counter)
    for (kind, j), cols in support.items():
        idx = cols[0] if len(cols) == 1 else n + rows.setdefault(tuple(cols), len(rows))
        if kind == "area":
            pet = sites[j]["pet"] or 0
            for key, val in dict(
                total=1,
                warm=int(pet >= 35),
                fine=round(100 * max(0, pet - 35)),
                U=int(sites[j]["district"] in low),
                E=int(context[j][1] in (3, 4)),
            ).items():
                weights[key][idx] += val
        else:
            weights[kind][idx] += (
                1 if kind == "Q" else (m["cells"][j][1] if pop is None else int(pop[j]))
            )
    size = n + len(rows)

    def vector(key):
        v = np.zeros(size)
        for i, w in weights[key].items():
            v[i] = w
        return v

    used = np.zeros(size)
    used[:n] = 1
    cons = [
        LinearConstraint(used, k if exact else 0, k),
        LinearConstraint(vector("total"), lb=floor),
    ]
    if rows:
        rr = []
        cc = []
        vv = []
        for cols, j in rows.items():
            rr.extend([j] * (len(cols) + 1))
            cc.extend((*cols, n + j))
            vv.extend([-1] * len(cols) + [1])
        cons.append(
            LinearConstraint(
                coo_array((vv, (rr, cc)), shape=(len(rows), size)).tocsc(), ub=0
            )
        )
    stages = []
    order = np.zeros(size)
    order[:n] = [-1 - i for i in ids]
    for key in fields + ([] if exact else ["slots"]) + ["order"]:
        obj = order if key == "order" else -used if key == "slots" else vector(key)
        start = time.monotonic()
        r = milp(
            -obj,
            integrality=used,
            bounds=Bounds(0, 1),
            constraints=cons,
            options={"mip_rel_gap": 0, "time_limit": 120},
        )
        if (
            not r.success
            or r.mip_gap > 1e-10
            or abs(r.mip_dual_bound - round(r.fun)) > 1e-5
            or abs(r.fun - round(r.fun)) > 1e-5
        ):
            raise RuntimeError((key, r.message, r.mip_gap))
        val = round(-r.fun)
        stages.append(
            [
                key,
                val,
                -r.mip_dual_bound,
                r.mip_gap,
                r.status,
                round(time.monotonic() - start, 4),
            ]
        )
        cons.append(LinearConstraint(obj, val, val))
    selected = [i for i, x in zip(ids, r.x) if x > 0.5]
    score = union(selected, a, h, margin, pop)
    assert score["total"] >= floor and all(
        score[key] == stage[1] for key, stage in zip(fields, stages)
    )
    return sorted(selected, key=lambda i: (-len(a[i]), i)), score, stages


def main():
    plans = {}
    certs = {}
    records = []
    for d in legacy:
        a, h = problem(d)
        for k in [1, 3, 5, 10, 20]:
            goals = dict(
                reach=["total", "warm", "fine"],
                balance=["warm", "total", "fine"],
                heat=["warm", "total", "fine"],
                homes=["residents", "total"],
                equity=["E"] + (["U"] if d == "Berlin" else []) + ["total", "warm"],
                robust=["Q", "total", "warm"],
            )
            if d == "Berlin" and k == 5:
                goals.update(
                    access=["U", "total", "warm"],
                    equity70=goals["equity"],
                    equity90=goals["equity"],
                    robust10=goals["robust"],
                    robust30=goals["robust"],
                    robust50=goals["robust"],
                )
            for g, fields in goals.items():
                ratio = 70 if g == "equity70" else 90 if g == "equity90" else 80
                floor = (
                    0
                    if g in ("reach", "heat", "homes")
                    else (ratio * maximum + 99) // 100
                )
                margin = int(g[6:]) if g.startswith("robust") and g[6:] else 20
                exact = k == 5
                ids, score, stages = optimize(a, h, k, fields, floor, margin, exact)
                if g == "reach":
                    maximum = score["total"]
                if exact and g in legacy[d]:
                    old = legacy[d][g]["ids"]
                    other = union(old, a, h)
                    assert [other[f] for f in fields] + [sum(old)] == [
                        score[f] for f in fields
                    ] + [sum(ids)]
                    ids, score = old, other
                key = f"{d}/{k}/{g}"
                certs[key] = stages
                if g in ("reach", "balance", "heat", "homes", "equity", "robust"):
                    plans.setdefault(k, {}).setdefault(d, {})[g] = dict(
                        ids=ids, **score
                    )
                records.append(
                    dict(
                        scope=d,
                        K=k,
                        goal=g,
                        used=len(ids),
                        floor=floor,
                        margin=margin,
                        **score,
                        ids=" ".join(map(str, ids)),
                        candidateIDs=" ".join("C0/" + sites[i]["key"] for i in ids),
                        snapshot=m["version"],
                        radius=300,
                        status="optimal",
                        slots="exact" if exact else "maximum",
                    )
                )
                print(key, score, flush=True)
    with open("reports/scenarios.csv", "w") as f:
        w = csv.DictWriter(f, fieldnames=records[0])
        w.writeheader()
        w.writerows(records)
    Path("reports/certificates.json").write_text(json.dumps(certs, allow_nan=False))
    (out / "budgets.json").write_text(
        json.dumps(
            dict(schema=2, version=m["version"], plans=plans, bases=bases, low=low),
            ensure_ascii=False,
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    main()
