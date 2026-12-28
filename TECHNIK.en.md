**[Deutsch](TECHNIK.md) | [English](TECHNIK.en.md)**

# StadtQuelle Berlin · Technical guide and reproduction

[Back to overview](README.en.md) · [Frozen inputs and checksums](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1)

The language and theme keys predate the project rename and are retained for compatibility.

On first use, StadtQuelle takes the first supported language in the browser’s preference list, falling back to English, and follows the device’s light or dark theme. **DE** and **EN** switch languages. The adjacent arrow and the sun or moon menu let you return to device settings. Only manual preferences are saved in `localStorage` under `kiezfix.language` and `kiezfix.theme`. Without storage access, preferences last until you leave the page. Shared plans include neither language nor theme.

## Local setup

Tested with Node.js 22.23 and npm 10. The checkout includes precomputed data and map geometry.

```sh
npm ci
npm test
npm run dev
```

The terminal displays the server address. Run `npm run build` and serve only `dist/` over HTTPS. Use `npm run preview` to preview the build. The command `npm run release` tests and builds the site and packages the contents of `dist/` as `StadtQuelle-Berlin-Web.zip`. Relative paths support deployment in a subdirectory. At startup and build time, `scripts/package.mjs` creates a source archive and licence notices from a fixed list. Keep the ZIP accessible at the address linked under **Data**.

After building, `npm run test:browser` starts a preview on a free port. Chrome tests cover both layouts, language and theme changes, the original 52 plans in German and English, CSV, sharing, keyboard access and both results tables without JavaScript. Alternatively, run `npx playwright install chromium` and then `BROWSER_CHANNEL=chromium npm run test:browser`.

## Using the app

[90-second walkthrough](docs/walkthrough.en.md)

1. **Overview** introduces two plans. At Hagenower Ring the fountain is 246 m away in a straight line and about 528 m by network. Open the map to inspect the route or select another example. Districts are ranked by the share of areas within a 300 m walk. Select a district to open its Reach plan. The CSV includes straight-line and walking counts and potential gains for each independent five-site plan.
2. On the **Map**, select **Choose your own sites** for points and a searchable list. Gains account for overlap. Switching to a proposal preserves your selection.
3. **Compare** groups areas by whether both plans or only one cover them. Switching from Berlin’s five-site Reach plan to Balance retains eleven, loses 15 and adds ten. Select a group, then an area.
4. Open a site to inspect modelled routes, alternatives and questions for fieldwork. Download a CSV or use **Share** to print a briefing sheet or save a PDF. In comparison mode this applies to the second plan.
5. Select the metrics to compare five distance thresholds. Berlin has eight equivalent Reach variants. The residential layer shows cells for the same sites. Changing goals replaces the proposal. Shared URL fragments encode area, selection, goal, comparison, filters, layers and map extent using the play areas’ PIT identifiers. A warning appears if the data version differs or sites have disappeared.

## Data snapshot and reproduction

The main inputs were retrieved on 18 December 2026. Analysis uses ETRS89 / UTM zone 33N (EPSG:25833). The map uses WGS84 longitude and latitude with simplified boundaries. Calculations use original geometry.

Use Python 3.13, curl and the pinned dependencies. Work in a fresh checkout of the tag because generation scripts replace outputs. Download the frozen archive from the release above. The source archive omits large raw inputs. New downloads may differ even with identical geometry because WFS responses contain server timestamps. Original checksums are listed in `model/sha256.txt`.

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r model/requirements.txt
tar -xzf stadtquelle-inputs.tar.gz
python model/replay.py replay .runs/reproduction
npm ci
npx playwright install webkit
npm run test:release
```

Replay verifies SHA-256 hashes and creates a separate working copy. Missing or changed inputs stop the run. Use `python model/replay.py freeze .runs/export` to package pinned inputs. A separate `python model/replay.py refresh .runs/new` downloads fresh WFS and census inputs and writes `changes.json` without replacing release data. Review geometry, ordering, imagery and text before adopting updates. Reproduction requires no refresh.

## Planning scenarios · Schema 2

The four original goals and all radii remain available for five fountains. The menu adds 1, 3, 10 and 20 sites, Equity and Margin. The 300 m matrix in `budgets.json` stores the selected points. The `context.json` file links interior points to MSS 2025 planning areas (retrieved 27 December 2026). Five is an exact count. Other budgets are upper bounds. Other distances use the full residential matrix. A second, reoptimised line is available only for the four original five-site goals. Each point on the reach curve is optimised separately, so a larger plan need not include the smaller plan’s sites.

[Methodology](docs/methodology.en.md) · [Data](docs/sources.en.md) · [Audit log](reports/desktop-audit.json) · [All plans](public/plans.html) · [Experiments](reports/scenarios.csv)

The solver in `model/scenarios.py` groups demand with identical coverage. For a single covering variable its coefficient enters directly. Otherwise the sum of covering variables bounds a continuous variable between 0 and 1. Count objectives are non-negative and previous optima remain fixed. Scores are recomputed from the union of selected IDs. [Certificates](reports/certificates.json) report objective, integer value, upper bound, relative gap, HiGHS status and elapsed seconds. The bound must certify the same integer optimum. Raw numerical gaps are retained. The independent audit also recomputes losses when sites are removed.

C1 samples usable edges within 400 m of unserved interior points. The 25 m run extends the 50 m run. Both include endpoints and retain C0. Coordinates are deduplicated on a millimetre grid. Local IDs combine edge ID and millimetres from the start. Each proposal connects through the two adjacent subdivision points. Identical coverage sets are interchangeable under upper bounds. For Residents, a site can be discarded only when its individual contribution plus the four largest individual contributions still falls below a known feasible solution. This establishes neither permission nor sufficient pavement space. C1 is experimental. The following sections describe the original five-site model.

### Independent checks

Run `python model/audit.py` to read original WFS responses and census data from `.cache/`, or pass another input directory as an argument. An independent graph retains parallel edges and calculates distances without NetworkX. The audit checks climate values, cell assignments and all 260 original scenarios. It verifies the selected sites’ scores. The optimiser certifies optimality, with an additional exhaustive check for Berlin Reach in `model/validate.py`.

## Methods and limitations

- Of 1,886 play area records, 1,795 are officially designated. For 1,648, the Shapely interior point (`point_on_surface`) lies within 50 m of the filtered network. Each projection is one candidate. Separate records can belong to a single facility.
- Of 242 fountains, eight have recorded restrictions and 15 more lie too far from the network. The remaining 219 define a summer scenario with no live status checks.
- The network retains 208,250 of 209,194 segments with public use, direction B and no end date. An undirected graph joins connection IDs and keeps the shorter parallel segment. Projections split edges along their length. Dijkstra’s algorithm includes straight connectors at both ends, except that new fountains already sit on the network. The 300 m cutoff is inclusive. Searches extend to 400 m for candidates and 3 km for existing fountains and detours. Missing routes cannot establish actual inaccessibility.
- Of 341 areas within a 300 m radius, 201 qualify by walking distance. For 139 of the 140 discrepancies a route to the same fountain can be drawn. No suitable route was found within the search limit for Insel der Jugend. District runs restrict demand and candidates by origin. Four projected sites cross district boundaries, as flagged in details and exports. The twelve district gains cannot be added together.
- Hot means PET of at least 35 °C at 14:00. Built-up and open-space layers provide an unambiguous value at 1,560 interior points. The other 88 remain eligible for reach. Missing values cannot be classified as cool.
- The 15 May 2022 census supplies 100 m cell centres in EPSG:3035. Each published centre in the extract belongs to one district. The 40,662 cells contain 3,595,261 residents. No explicit zero, missing or suppressed values, duplicate assignments or centres exactly on boundaries occurred. Unpublished cells are not assumed to be empty.
- The [official population](https://www.statistik-berlin-brandenburg.de/news/2024/zensus-melderegister/) is 3,598,006. The difference of 2,745 (0.076%) cannot be attributed precisely. Of intersected boundary cells, 409 containing 11,607 people have centres inside Berlin and 417 containing 7,914 have centres outside. The source also describes cell-key disclosure control and exclusions of certain German citizens abroad. The 50 m connection rule covers cells representing 3,289,464 people (91.49%), above 80% in every district. See [census sensitivity](model/census-audit.csv). These are spatial estimates, not visitor forecasts.
- The binary maximum coverage model selects five sites. Each previously unserved unit counts once at most and requires a selected covering site. SciPy/HiGHS must return an optimal status and zero gap for each original stage. Each optimum becomes an equality for the next stage. Reach prioritises areas then hot areas, Heat reverses this, and Balance maximises hot areas then total areas subject to a rounded-up 80% reach floor. Further ties use total PET excess above 35 °C, then the lower ID sum. Residents prioritises population, areas and then ID sum. Ties can remain. Before the final ID tie-break, eight Berlin Reach solutions cover cells representing 7,031 to 7,953 residents. The selected plan covers 7,896.
- Linking newly covered interior points within 50 or 100 m yields 24 or 16 connected groups respectively from 26 areas, including chains. This tests sensitivity and cannot identify individual facilities.
- Totals use set unions. List order determines incremental gains. Site details also show the loss on removal. Substitutes are at least 100 m away by great-circle distance, keep four sites fixed and preserve both relevant totals. Displaced map labels aid readability. Use the CSV for coordinates.
- The script `model/check.py` tests 200, 280, 300, 320 and 400 m, comparing fixed sites with new optima for all four original goals. Each threshold applies to existing and proposed service. Charts show areas and residents. The validation script checks all 260 coverage sets and enumerates Berlin Reach ties. Individual ranking gains 12 areas and greedy recounting gains 26. Across 1,000 random draws (seeds 0–999), the median was 7, the central interval 6–8 and the range 1–16.
- Entrances, closures, accessibility, planning law, utilities, drainage and operation require field checks. Site visits and user testing remain outstanding. The script `model/fieldwork.py` creates 20 open cases in `model/wegepruefung.csv` without overwriting existing lists. Personal observations stay outside the source archive.

## Files

- In `public/data/`, `places.json` holds sites, coverage, residential cells, existing fountains and example routes. The files `paths.json`, `squares.json` and `residential.json` contain candidate-to-area routes, cell outlines and residential distances to existing and proposed fountains up to 400 m.
- The original solutions are in `plans.json`, `radii.json` and `model/results.csv`. The eight Berlin variants are in `variants.json`. The script `model/table.py` generates `public/ergebnisse.html` and `public/results.html` for use without JavaScript.
- The script `model/map.py` generates local geometry tiles. The dots drawn by `src/cartography.ts` indicate land use, not population density. Map labels are manually positioned.
- Custom selections, comparisons and exports use `src/model.ts`. Tests in `tests/model.test.ts` cover all 13 geographies and edge cases.

## Credits and reuse

ChatGPT and OpenAI Codex assisted with research, concept development, modelling, data preparation, implementation, design, writing and testing. Calculations run without AI. Original code is MIT-licensed and original text and design are CC BY 4.0. See [sources](licenses/sources.txt) and [full notices](public/hinweise.txt) for third-party terms.

## Calculate reach for another city

With NumPy and SciPy from `model/requirements.txt`, the standalone tool accepts a CSV of precomputed walking distances.

```sh
python model/coverage.py model/example.csv --budget 2 --radius 300
python model/test_coverage.py
```

Each row gives a candidate (`site`), demand area (`area`), distance between them (`walk_m`) and shortest walk to an existing fountain (`existing_m`). Use arbitrary IDs and metres with a decimal point. A blank existing distance means no existing fountain is within the radius. Resolve unknown routes first. Include all reachable pairs up to the largest threshold tested.

The example covers Park, Playground and School. Plaza already has access. Each new area counts once and ties favour fewer sites. This tool only optimises reach. See `model/solve.py` for Berlin’s heat and residential objectives and further tie-breaks. The test compares maxima for 13 geographies at five thresholds.

## Aerial review and briefing sheet

The overview overlays the route separately on the 2025 DOP20RGBI orthophoto in the same coordinate system. Run `python model/orthophoto.py` to cache seven extracts and regenerate the image and route coordinates. The 26 December 2026 review covered two detours and five Reach sites. It does not alter model results. Buildings are visible along the straight line. Check alternative entrances and closures on site, particularly the northern paths at Hagenower Ring.

The [English](https://amirm11248.github.io/stadtquelle-berlin/briefing.pdf) and [German](https://amirm11248.github.io/stadtquelle-berlin/pruefblatt.pdf) sheets list five sites and prioritise field checks by uncertainty. Regenerate after edits with `npm run build`, `node scripts/briefings.mjs` and `npm run release`. The script renders locally with the public base URL for clickable links. Adjust that URL for other deployments.
