"""Matched C1 experiment. Attach to both neighbouring split nodes on the same edge."""

from collections import defaultdict
from bisect import bisect_left
from heapq import heappop, heappush
from itertools import count
from time import monotonic
from core import *
from scenarios import optimize, sites, fresh


def experiment(
    road, lines, tree, pt, snapped, gaps, n, m, cuts, graph, distances, cells
):
    start = monotonic()
    adjacency = {
        u: [(v, e["weight"]) for v, e in links.items()]
        for u, links in graph.adj.items()
    }
    pop = cells["pop"]

    def coverage(starts):
        queue = []
        used = set()
        a = {}
        h = set()
        seq = count()
        for d, i in starts:
            heappush(queue, (d, next(seq), i))
        while queue:
            d, _, u = heappop(queue)
            if u in used or d > 300:
                continue
            used.add(u)
            if (
                isinstance(u, int)
                and d + gaps[u] <= 300
                and distances.get(u, np.inf) + gaps[u] > 300
            ):
                if u < n:
                    a[u] = float(d + gaps[u])
                if u >= m:
                    h.add(u - m)
            for v, w in adjacency[u]:
                if v not in used and d + w <= 300:
                    heappush(queue, (d + w, next(seq), v))
        return a, h

    A = {}
    H = {}
    loc = {}
    seen = set()

    def key(p):
        return (round(p.x, 3), round(p.y, 3))

    for i in range(n):
        A[i], H[i] = coverage([(0, i)])
        assert A[i].keys() == {j for j, r in sites[i]["reach"] if fresh(j) and r <= 300}
        loc[i] = ["C0/" + sites[i]["key"], *key(snapped[i])]
        seen.add(key(snapped[i]))
    demand = pt[[i for i in range(n) if fresh(i)]]
    nearby = sh.STRtree(demand)
    edgeids = np.unique(tree.query(demand, predicate="dwithin", distance=400)[1])
    for spacing in [50, 25]:
        for k in edgeids:
            f = road[k]
            line = lines[k]
            split = [(0, f["von_vp"]), *sorted(cuts[k]), (line.length, f["bis_vp"])]
            offsets = [x for x, _ in split]
            for x in [*np.arange(0, line.length, spacing), line.length]:
                p = line.interpolate(x)
                xy = key(p)
                if xy in seen or not len(
                    nearby.query(p, predicate="dwithin", distance=400)
                ):
                    continue
                seen.add(xy)
                b = max(1, bisect_left(offsets, x))
                l, u = split[b - 1], split[b]
                i = len(A)
                A[i], H[i] = coverage([(x - l[0], l[1]), (u[0] - x, u[1])])
                loc[i] = [
                    f"C1/{f['okstra_id']}/{round(x * 1000)}",
                    *xy,
                    int(k),
                    float(x),
                    f["str_name"],
                    f["el_art"],
                ]
        print(spacing, len(A), monotonic() - start, flush=True)
        results = dict(spacing=spacing, count=len(A), plans={})
        assert len(set(r[0] for r in loc.values())) == len(A)
        for goal, fields in dict(
            reach=["total", "warm", "fine"],
            heat=["warm", "total", "fine"],
            equity=["E", "U", "total", "warm"],
            robust=["Q", "total", "warm"],
            homes=["residents", "total"],
        ).items():
            # Equal indicator sets are interchangeable for these objectives. Retain
            # first ID. At most five slots: duplicates cannot add to a union.
            signatures = {}
            for i, a in A.items():
                sig = (
                    frozenset(a),
                    frozenset(j for j, r in a.items() if r <= 280)
                    if goal == "robust"
                    else None,
                    frozenset(H[i]) if goal == "homes" else None,
                )
                signatures.setdefault(sig, i)
            subset = {i: A[i] for i in signatures.values()}
            if goal == "homes":
                # If one site plus the four strongest individual sites (even with
                # double counting) misses a feasible greedy score, it cannot win.
                def people(ids):
                    return sum(int(pop[j]) for j in ids)

                covered = set()
                rank = {i: people(H[i]) for i in subset}
                for _ in range(5):
                    covered.update(H[max(subset, key=lambda i: people(H[i] - covered))])
                lower = people(covered) - sum(sorted(rank.values())[-4:])
                subset = {i: A[i] for i in subset if rank[i] >= lower}
            floor = (4 * maximum + 4) // 5 if goal in ("equity", "robust") else 0
            print(goal, len(subset), flush=True)
            ids, score, stages = optimize(subset, H, 5, fields, floor, pop=pop)
            if goal == "reach":
                maximum = score["total"]
                assert maximum >= 26
            print(score, flush=True)
            results["plans"][goal] = dict(
                sites=[loc[i] for i in ids], score=score, stages=stages
            )
            results["seconds"] = monotonic() - start
            Path(f"reports/C1-{spacing}.json").write_text(
                json.dumps(results, default=lambda n: n.item())
            )
