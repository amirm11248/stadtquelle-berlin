"""Synthetic incidence fixtures. No fixture enters published data."""

import unittest
from itertools import combinations
from unittest.mock import patch
from types import SimpleNamespace
import scenarios as sc


class Cases(unittest.TestCase):
    def setUp(self):
        self.a = {
            7: {0: 280, 1: 300},
            8: {1: 280.001, 2: 299.999},
            9: {0: 1, 2: 2},
            10: {0: 1, 2: 2},
        }
        self.h = {7: {0}, 8: {0, 1}, 9: {1}, 10: {1}}
        self.pop = [3, 8]

    def test_brute(self):
        for k in (0, 1, 2, 6):
            for fields in (
                ["total", "warm"],
                ["Q", "total"],
                ["E", "total"],
                ["residents", "total"],
            ):
                ids, s, _ = sc.optimize(self.a, self.h, k, fields, pop=self.pop)

                def value(ids):
                    score = sc.union(ids, self.a, self.h, pop=self.pop)
                    return tuple(score[f] for f in fields) + (-len(ids), -sum(ids))

                self.assertEqual(
                    value(ids),
                    max(
                        value(c) for n in range(k + 1) for c in combinations(self.a, n)
                    ),
                )
                self.assertLessEqual(s["Q"], s["total"])

    def test_tie(self):
        self.assertEqual(
            sc.optimize(self.a, self.h, 1, ["Q", "total"], pop=self.pop)[0], [9]
        )
        self.assertEqual(
            sc.union([7, 8], self.a, self.h, pop=self.pop)["residents"], 11
        )
        self.assertEqual(sc.union([7, 8], self.a, self.h, pop=self.pop)["Q"], 1)

    def test_invalid(self):
        with self.assertRaises(RuntimeError):
            sc.optimize(self.a, self.h, 1, ["Q"], floor=3)
        with self.assertRaises(ValueError):
            sc.optimize(self.a, self.h, -1, ["total"])
        self.assertEqual(sc.optimize({}, {}, 0, ["total"])[0], [])
        with patch.object(
            sc,
            "milp",
            return_value=SimpleNamespace(
                success=False, mip_gap=None, message="time limit"
            ),
        ):
            with self.assertRaises(RuntimeError):
                sc.optimize(self.a, self.h, 1, ["Q"])

    def test_between(self):
        base = {11: {0: 10}, 12: {1: 10}}
        homes = {11: set(), 12: set(), 13: set()}
        self.assertEqual(sc.optimize(base, homes, 1, ["total"])[1]["total"], 1)
        self.assertEqual(
            sc.optimize({**base, 13: {0: 170, 1: 170}}, homes, 1, ["total"])[0], [13]
        )


if __name__ == "__main__":
    unittest.main()
