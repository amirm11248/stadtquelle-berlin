"""Exact lexicographic maximum coverage on the fixed set of playground projections."""

import csv
from math import ceil

from core import *
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_array

data = json.loads((OUT / "places.json").read_text())
sites, cells = data["sites"], data["cells"]


detail = json.loads((OUT / "residential.json").read_text())
population = {int(k): row for k, row in detail["cells"].items()}


def solve(area, radius=300):
    def here(d):
        return area == "Berlin" or d == area

    ids = [i for i, s in enumerate(sites) if here(s["district"])]
    new = {i for i in ids if sites[i]["walk"] is None or sites[i]["walk"] > radius}
    cover = {
        i: {j for j, d in sites[i]["reach"] if d <= radius and j in new} for i in ids
    }
    homes = {
        i: {
            j
            for j, dist in detail["links"][i]
            if dist <= radius
            and (population[j][2] is None or population[j][2] > radius)
            and here(population[j][0])
        }
        for i in ids
    }
    keys = sorted(set.union(*cover.values()))
    hkeys = sorted(set.union(*homes.values()))
    nx = len(ids)
    solutions = {}

    def setup(housing=False):
        nonlocal n, constraints, total, heat, fine, order, residents
        n = nx + len(keys) + (len(hkeys) if housing else 0)

        def weights(values, start=nx):
            v = np.zeros(n)
            v[start : start + len(values)] = values
            return v

        total = weights([1] * len(keys))
        heat = weights([int((sites[i]["pet"] or 0) >= 35) for i in keys])
        fine = weights([round(100 * max(0, (sites[i]["pet"] or 0) - 35)) for i in keys])
        order = weights([-1 - i for i in ids], 0)
        rows, cols, vals = [], [], []
        for lookup, nums, offset in [(cover, keys, 0)] + (
            [(homes, hkeys, len(keys))] if housing else []
        ):
            index = {k: offset + j for j, k in enumerate(nums)}
            for col, i in enumerate(ids):
                for j in lookup[i]:
                    rows.append(index[j])
                    cols.append(col)
                    vals.append(-1)
        if housing:
            residents = weights([population[i][1] for i in hkeys], nx + len(keys))
        for row in range(n - nx):
            rows.append(row)
            cols.append(nx + row)
            vals.append(1)
        mat = coo_array((vals, (rows, cols)), shape=(n - nx, n)).tocsc()
        constraints = [
            LinearConstraint(mat, ub=0),
            LinearConstraint(weights([1] * nx, 0), 5, 5),
        ]

    def best(objective, extra):
        r = milp(
            -objective,
            integrality=np.ones(n),
            bounds=Bounds(0, 1),
            constraints=constraints + extra,
            options={"mip_rel_gap": 0},
        )
        if not r.success or r.mip_gap > 0:
            raise ValueError((area, r.message))
        return round(-r.fun), [i for i, x in zip(ids, r.x[:nx]) if x > 0.5]

    def choose(key, objectives, extra):
        vals = []
        for obj in objectives:
            val, sel = best(obj, extra)
            extra.append(LinearConstraint(obj, val, val))
            vals.append(val)
        # Recompute the full union rather than using auxiliary variables.
        reached = set.union(*(cover[i] for i in sel))
        people = sum(population[j][1] for j in set.union(*(homes[i] for i in sel)))
        warm = sum((sites[i]["pet"] or 0) >= 35 for i in reached)
        missing = sum(sites[i]["pet"] is None for i in reached)
        solutions[key] = dict(
            ids=sorted(sel, key=lambda i: (-len(cover[i]), i)),
            total=len(reached),
            warm=warm,
            missing=missing,
            residents=people,
        )
        print(
            area,
            key,
            len(ids) - len(new),
            len(reached),
            warm,
            missing,
            people,
            sel,
            flush=True,
        )
        return len(reached)

    n = constraints = total = heat = fine = order = residents = None
    setup()
    maximum = choose("reach", [total, heat, fine, order], [])
    choose(
        "balance",
        [heat, total, fine, order],
        [LinearConstraint(total, lb=ceil(0.8 * maximum))],
    )
    choose("heat", [heat, total, fine, order], [])
    setup(True)
    choose("homes", [residents, total, order], [])
    return solutions


if __name__ == "__main__":
    plans = {
        d: solve(d) for d in ["Berlin"] + sorted(set(s["district"] for s in sites))
    }
    dump("plans.json", plans)
    with open("model/results.csv", "w") as stream:
        writer = csv.writer(stream)
        writer.writerow(
            [
                "Gebiet",
                "Ziel",
                "Zusätzlich",
                "Warm",
                "PET fehlt",
                "Einwohner",
                "Standort-IDs",
            ]
        )
        for area, scenarios in plans.items():
            for key, solution in scenarios.items():
                writer.writerow(
                    [
                        area,
                        key,
                        *[
                            solution[f]
                            for f in ("total", "warm", "missing", "residents")
                        ],
                        " ".join(map(str, solution["ids"])),
                    ]
                )
