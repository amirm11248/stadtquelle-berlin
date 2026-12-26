"""Reconstruct the original INSPIRE square in EPSG:3035 before projecting its corners."""

import json

from core import OUT, Transformer, dump

cells = json.loads((OUT / "places.json").read_text())["cells"]
forward = Transformer.from_crs(4326, 3035, always_xy=True).transform
back = Transformer.from_crs(3035, 4326, always_xy=True).transform
squares = []
for district, pop, point in cells:
    a, b = forward(*point)
    x, y = round(a - 50), round(b - 50)
    assert x % 100 == 0 and y % 100 == 0
    squares.append(
        [
            [round(v, 6) for v in back(x + i, y + j)]
            for i, j in [(0, 0), (100, 0), (100, 100), (0, 100)]
        ]
    )
dump("squares.json", squares)
