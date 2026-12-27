# Data quality by district

The 18 December 2026 inputs contain 1,886 play and activity records. The model excludes 91 outside the dedicated-use category and 147 beyond the 50 m attachment cutoff. It uses 219 fountains after excluding 8 with noted restrictions and 15 beyond the cutoff. The public listing describes seasonal operation. The model has no dated operating observations.

Scope | Modelled | Dedicated beyond 50 m | Existing within 300 m | No route in search | Missing PET | MSS low or very low | Unknown MSS
--- | ---: | ---: | ---: | ---: | ---: | ---: | ---:
Berlin | 1,648 | 147 | 201 (12.2%) | 119 | 88 | 287 | 0
Charlottenburg-Wilmersdorf | 112 | 7 | 14 (12.5%) | 2 | 9 | 4 | 0
Friedrichshain-Kreuzberg | 155 | 10 | 36 (23.2%) | 0 | 8 | 29 | 0
Lichtenberg | 151 | 8 | 30 (19.9%) | 0 | 4 | 30 | 0
Marzahn-Hellersdorf | 140 | 10 | 1 (0.7%) | 9 | 2 | 46 | 0
Mitte | 208 | 36 | 37 (17.8%) | 0 | 26 | 55 | 0
Neukölln | 113 | 7 | 15 (13.3%) | 29 | 4 | 25 | 0
Pankow | 192 | 16 | 22 (11.5%) | 18 | 7 | 19 | 0
Reinickendorf | 77 | 10 | 6 (7.8%) | 8 | 6 | 28 | 0
Spandau | 99 | 12 | 14 (14.1%) | 15 | 11 | 37 | 0
Steglitz-Zehlendorf | 122 | 6 | 6 (4.9%) | 2 | 1 | 0 | 0
Tempelhof-Schöneberg | 137 | 15 | 15 (10.9%) | 18 | 7 | 10 | 0
Treptow-Köpenick | 142 | 10 | 5 (3.5%) | 18 | 3 | 4 | 0

Routes use 208,250 segments totalling 11,688.5 km across 35 graph components. The filters omit 944 segments. 4 candidate projections fall across a district boundary. Scope follows the originating area and the site list records the location district.

The census grid contains 3,595,261 residents in the Berlin subset. Cells representing 3,289,464 residents attach within 50 m. The 7 unclassified MSS zones retain their source status. The independent join found a class for every modelled area in this particular snapshot.

Attachment distances include out-of-cutoff features. The three count columns are cumulative.

Features | Median (m) | P90 (m) | Max (m) | ≤30 m | ≤50 m | ≤75 m
--- | ---: | ---: | ---: | ---: | ---: | ---:
Dedicated play areas | 18.4 | 47.2 | 235.8 | 1,365 | 1,648 | 1,746
Fountains eligible by restriction | 3.7 | 23.1 | 819.6 | 212 | 219 | 225
Census cells | 17.5 | 53.0 | 2067.1 | 28,265 | 35,970 | 39,147

The matched feature counts, geometry validity, CRS, service requests and file digests are recorded in [the input manifest](manifest.json). For full output see [the audit ledger](data-quality.json) and [the data feedback](../submission/datenfeedback.de.md).
