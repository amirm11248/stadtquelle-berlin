"""Cross-check every published result and enumerate Berlin reach ties before ID ordering."""

from core import OUT, dump, json

places = json.loads((OUT / "places.json").read_text())
s = places["sites"]
plans = json.loads((OUT / "plans.json").read_text())
radii = json.loads((OUT / "radii.json").read_text())
grid = json.loads((OUT / "residential.json").read_text())
cells = {int(i): v for i, v in grid["cells"].items()}
assert len(set(x["key"] for x in s)) == len(s)
for district, runs in radii.items():

    def local(value):
        return district == "Berlin" or value == district

    assert runs["300"] == plans[district]
    for radius, scenarios in runs.items():
        r = int(radius)
        for goal, result in scenarios.items():
            ids = result["ids"]
            assert len(set(ids)) == 5 and all(local(s[j]["district"]) for j in ids)
            areas = {
                j
                for i in ids
                for j, d in s[i]["reach"]
                if d <= r
                and local(s[j]["district"])
                and (s[j]["walk"] is None or s[j]["walk"] > r)
            }
            homes = {
                j
                for i in ids
                for j, d in grid["links"][i]
                if d <= r
                and local(cells[j][0])
                and (cells[j][2] is None or cells[j][2] > r)
            }
            assert (
                len(areas),
                sum((s[j]["pet"] or 0) >= 35 for j in areas),
                sum(s[j]["pet"] is None for j in areas),
                sum(cells[j][1] for j in homes),
            ) == tuple(result[k] for k in ["total", "warm", "missing", "residents"]), (
                district,
                r,
                goal,
            )
            if r == 300:
                unique = {
                    j
                    for i in ids
                    for j in s[i]["homes"]
                    if local(places["cells"][j][0])
                }
                assert sum(places["cells"][j][1] for j in unique) == result["residents"]

plan = plans["Berlin"]["reach"]
gains = [
    {
        j
        for j, d in x["reach"]
        if d <= 300 and (s[j]["walk"] is None or s[j]["walk"] > 300)
    }
    for x in s
]
ranking = sorted(range(len(s)), key=lambda i: -len(gains[i]))


def score(areas):
    return (
        len(areas),
        sum((s[j]["pet"] or 0) >= 35 for j in areas),
        sum(round(100 * max(0, (s[j]["pet"] or 0) - 35)) for j in areas),
    )


best = score(set().union(*(gains[i] for i in plan["ids"])))
variants = []


def search(start, chosen, hit):
    slots = 5 - len(chosen)
    if not slots:
        assert score(hit) <= best
        if score(hit) == best:
            residents = sum(
                places["cells"][j][1]
                for j in {j for i in chosen for j in s[i]["homes"]}
            )
            variants.append(dict(ids=chosen, residents=residents))
        return
    for pos in range(start, len(ranking) - slots + 1):
        # Even with no overlap the next k sets cannot reach the reference.
        if len(hit) + sum(len(gains[i]) for i in ranking[pos : pos + slots]) < best[0]:
            break
        j = ranking[pos]
        search(pos + 1, chosen + [j], hit | gains[j])


search(0, [], set())
assert any(set(x["ids"]) == set(plan["ids"]) for x in variants)
dump("variants.json", sorted(variants, key=lambda x: (-x["residents"], sum(x["ids"]))))
print(
    "Checked",
    sum(len(goals) for region in radii.values() for goals in region.values()),
    "scenarios.",
    len(variants),
    "reach ties.",
)
