"""Only certified counts are plotted. Greedy baselines are never called optima."""

from scenarios import problem, legacy, sites, union, optimize, read, out, json, Path

curve = {}
bench = {}
for d in legacy:
    a, h = problem(d)

    def greedy(goal):
        selected = []
        covered = set()
        for _ in range(20):

            def rank(i):
                if goal == "residents":
                    return sum(cells[j][1] for j in h[i] - covered), -i
                added = a[i].keys() - covered
                hot = sum((sites[j]["pet"] or 0) >= 35 for j in added)
                if goal == "Q":
                    return sum(a[i][j] <= 280 for j in added), -i
                if goal == "E":
                    return sum(context[j][1] in (3, 4) for j in added), -i
                return (
                    (hot, len(added), -i) if goal == "warm" else (len(added), hot, -i)
                )

            i = max((i for i in a if i not in selected), key=rank)
            selected.append(i)
            covered.update(
                h[i]
                if goal == "residents"
                else [j for j in a[i] if goal != "Q" or a[i][j] <= 280]
            )
        return selected

    cells = read("places")["cells"]
    context = read("context")
    runs = {g: greedy(g) for g in ["total", "E", "Q", "warm", "residents"]}
    for k in [1, 3, 5, 10, 20]:
        maximum = read("budgets")["plans"][str(k)][d]["reach"]["total"]
        for g, ids in runs.items():
            score = union(ids[:k], a, h)
            assert score["total"] <= maximum
            bench[f"{d}/{k}/{g}"] = dict(
                ids=ids[:k], score=score, passes80=5 * score["total"] >= 4 * maximum
            )
    if d == "Berlin":
        for k in range(1, 21):
            ids, score, stages = optimize(a, h, k, ["total"])
            curve[k] = dict(ids=ids, score=score, stages=stages)
            print(k, score["total"], flush=True)
Path("reports/curve.json").write_text(json.dumps(curve))
Path("reports/greedy.json").write_text(json.dumps(bench))
(out / "curve.json").write_text(
    json.dumps([row["score"]["total"] for row in curve.values()])
)
