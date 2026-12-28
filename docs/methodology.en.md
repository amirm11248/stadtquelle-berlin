**[Deutsch](../submission/methodik.de.md) | [English](methodology.en.md)** · [Overview](../README.en.md)

# Which sites should Berlin investigate?

Each officially designated play area is represented by an interior point. Its nearest point on the pedestrian network becomes a candidate if the connection is no longer than 50 m. The [Python scripts](../model/) use Shapely and NetworkX to construct the network in EPSG:25833. Shortest paths include the connections to the network. SciPy and HiGHS select sites. Each newly covered area and census cell counts once. A second graph checks the results. TypeScript, React, Vite and local map data support the interactive comparison.

The summer model uses published records retrieved on 18 December 2026. A facility can have several records. The 219 included fountains have no recorded restriction in the model. Their current operating status is unverified. The 300 m limit is a comparison threshold. A cell centre cannot identify a household or predict a visit.

## Network and coverage

Only publicly used, two-way segments without an end date qualify. Edges connect at shared network nodes and at points projected onto each edge. A crossing on the map alone creates no connection. Routes include the walk from the interior point or cell centre to the network. A proposed fountain is already on the path. Existing fountains count across district boundaries. Candidates are assigned to the district of the original play area, with the actual location shown separately. District budgets are independent.

The five-site preset requires exactly five sites. The other presets allow up to 1, 3, 10 or 20. The model excludes demand already served within 300 m. If the search finds no route to an existing fountain within 3 km, the model treats that demand as unserved. Gains count the union of newly covered areas or cells. Because of overlap, removing a site can cost less coverage than it contributed when added.

Margin counts new walks of at most 280 m among areas outside the existing 300 m coverage. Other distance tests change both thresholds.

## How the goals differ

The integer programme fixes each optimum before solving the next stage.

- **Reach** maximises newly covered play areas, then hot areas. **Heat** reverses that order. **Balance** maximises hot areas subject to at least 80% of maximum reach for the same geography and budget, rounded up. For these three goals, a further tie-break uses the sum of positive PET exceedances in hundredths of a degree. PET is the physiological equivalent temperature at 14:00 in the climate model. The project assumes a 35 °C threshold. Missing values remain unknown.
- **Residents** maximises the population of newly covered cells from the 15 May 2022 census, then play areas. Cells representing 3,289,464 of the 3,595,261 residents in the Berlin extract connect to the network.
- **Equity** and **Margin** use the same 80% floor as Balance. Equity maximises newly covered areas in MSS classes 3 or 4 (December 2024). Citywide ties favour coverage in the three districts with the lowest baseline coverage shares (Marzahn-Hellersdorf, Treptow-Köpenick and Steglitz-Zehlendorf), then reach and heat. District runs skip the district tie-break. Neighbourhood characteristics cannot describe individuals.
- **Margin** maximises the number of new areas within 280 m, then reach and heat. The 20 m allowance carries no statistical probability of error.

Where the number of sites can vary, fewer sites are preferred at the end, followed by a smaller sum of site IDs. Ties may remain.

## Limits and reuse

Optimality applies to the 1,648 projected points in C0. With five fountains, greedy selection also reaches 26 new areas. The expanded search is experimental. The aerial review of 20 routes cannot establish access, operating conditions, permits or utility connections from visible kerbs or shadows. There were no site visits.

[App](https://amirm11248.github.io/stadtquelle-berlin/) · [Code](../src/) · [Releases](https://github.com/amirm11248/stadtquelle-berlin/releases) · [Briefing sheet](https://amirm11248.github.io/stadtquelle-berlin/briefing.pdf)

Extract the frozen inputs in the project root, install the [Python dependencies](../TECHNIK.en.md#data-snapshot-and-reproduction) and run `python model/replay.py replay .runs/reproduction` with a new output directory. The independent audit checks the results. Solver logs document optimality within the model.

ChatGPT and Codex assisted with research, concept development, design, writing, programming, data preparation and testing, including aerial review. No AI selects sites at runtime. The entrant remains responsible for claims, rights and publication. Software is licensed under MIT, original content under CC BY 4.0. Third-party terms apply to other material.
