**[Deutsch](README.md) | [English](README.en.md)**

# StadtQuelle Berlin

**Where would additional drinking fountains help Berlin most?** Five new fountains could put **26 more play areas** within a 300 m walk of a fountain. Prioritising neighbourhoods with low social status would lead to a different choice of sites.

**[Open StadtQuelle](https://amirm11248.github.io/stadtquelle-berlin/)** · **[90-second walkthrough](docs/walkthrough.en.md)** · [Results without JavaScript](https://amirm11248.github.io/stadtquelle-berlin/plans.html)

*Select **EN** in the app for maps, tables and exports in English.*

![Overview of Hagenower Ring with an aerial photograph showing the straight line and the modelled walking route](docs/screenshots/home-1440.en.webp)

## Why walking distance matters

At **Hagenower Ring**, the play area and the fountain are 246 m apart in a straight line. The shortest modelled route goes around residential buildings and measures 528 m. A circle on the map would count this area as served.

- **Existing coverage** · The summer model includes 219 fountains. Of the 1,648 play areas studied, 341 are within a 300 m radius of a fountain. Only 201 are within that distance on foot.
- **Additional coverage** · The original five-site Reach plan raises the total from 201 to 227 (12.2% to 13.8%). Several play areas can belong to the same facility.
- **Budget** · With 1, 3, 5, 10 or 20 sites, the respective Reach plans cover 6, 16, 26, 46 or 82 additional areas across Berlin. Each budget is optimised separately.

## Plan your own sites

On the **Map**, select all of Berlin or one district, set the budget and open a proposal. Select **Choose your own sites** to swap locations. Overlapping coverage counts only once.

![Berlin Reach plan with five numbered sites and a list showing each site's incremental gain](docs/screenshots/map-1440.en.webp)

<img align="right" width="160" src="docs/screenshots/map-390.en.webp" alt="Mobile map in dark mode with five proposed sites and planning goal controls">

### Which areas gain coverage?

Open **Compare** and set both Berlin plans to five fountains. Change the second plan from **Reach** to **Equity**. Both plans newly cover eleven areas, the first alone covers 15 and the second alone covers ten.

Use the keyboard-accessible list to inspect routes and alternatives. Share a link to the current map view or take the CSV and briefing sheet on a site visit.

[All eight views (German)](submission/screenshots/) · [Five-site briefing sheet (PDF)](https://amirm11248.github.io/stadtquelle-berlin/briefing.pdf)

<br clear="right">

![Comparison of two five-site plans showing areas covered by both plans and those lost or gained when switching](docs/screenshots/compare-1440.en.webp)

## Six goals for five sites

Each row represents a separate Berlin plan. The first four figures refer to newly covered play areas. The final column counts people in newly covered residential cells. It does not predict who will use a fountain.

| Goal | Within 300 m | Hot | MSS 3–4 | Within 280 m | Residents |
|---|---:|---:|---:|---:|---:|
| Reach | 26 | 6 | 5 | 21 | 7,896 |
| Balance | 21 | 11 | 5 | 18 | 4,866 |
| Heat | 15 | 15 | 0 | 14 | 5,353 |
| Residents | 8 | 4 | 1 | 8 | 22,495 |
| Equity | 21 | 7 | 11 | 18 | 7,473 |
| Margin | 25 | 6 | 5 | 25 | 8,143 |

**Reach** maximises the number of newly covered play areas. **Residents** prioritises the population of newly covered census cells.

**Heat** prioritises areas where the modelled physiological equivalent temperature (PET) reaches at least 35 °C at 14:00. **Balance** maximises this count while retaining at least 80% of maximum reach. The same minimum applies to the next two goals.

**Equity** reaches eleven areas instead of five in neighbourhoods classified as having low or very low status by Berlin’s social development monitoring programme (MSS). The index describes neighbourhoods and cannot be used to draw conclusions about individuals.

**Margin** gives up one area overall but brings four more within 280 m. The threshold for existing fountains stays at 300 m. The 20 m margin is a planning assumption. [Release and downloads](docs/release.en.md) · [Comparison and sensitivity analyses](https://github.com/amirm11248/stadtquelle-berlin/blob/v2.0.0-rc.1/reports/competition-release.md) · [All budgets (JSON)](public/data/budgets.json)

## How sites are selected

For each officially designated play area, the model looks for a connection to the public walking network within 50 m of an interior point. That connection is a potential fountain site. For play areas and census cell centres, the shortest route includes the connecting distance. The optimiser selects the combination with the greatest joint benefit for the chosen goal. Areas and cells already served are excluded from the gain.

[Methodology](docs/methodology.en.md) · [Network, optimisation and cross-checks](TECHNIK.en.md) · [Solver certificates](reports/certificates.json)

## Berlin data

The model combines drinking fountains, public play areas and the pedestrian network from Geoportal Berlin (retrieved 18 December 2026) with the 2022 climate analysis, the 2022 census and MSS 2025 (status as of December 2024). The aerial image comes from Berlin’s 2025 orthophotos.

[Data catalogue](docs/sources.en.md) · [Catalogue snapshot (JSON)](reports/catalogue.json) · [Data quality](reports/data-quality.md) · [Sources and licences](licenses/sources.txt)

## What has been verified and what remains open

An independently constructed graph checks the routes and results of the 260 original scenarios. The optimality certificates apply to the 1,648 candidate points (C0). The expanded search along streets (C1) remains a separate experiment.

For 88 areas, no unambiguous climate value is available. They still count towards reach. There is no live confirmation that existing fountains are operating. **The proposed sites have no construction approval.** Access, accessibility, utilities, operation and permits require on-site checks and consultation with the responsible authorities. [Aerial review](reports/desktop-audit.md)

## Run locally and verify results

**1. Run the app with the included data** · Tested with Node.js 22.23 and npm 10.

```sh
npm ci
npm test
npm run dev
```

After stopping the development server, run `npm run build` to generate the site in `dist/`. Then run `npm run test:browser` with Chrome. For Chromium, see the [setup guide](TECHNIK.en.md#local-setup).

**2. Check the published results** · To match the exact release, use a fresh checkout of [v2.0.0-rc.1](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) (model `9b3bd071d6ef`).

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r model/requirements.txt
python model/validate.py
python model/test_scenarios.py
python model/test_coverage.py
python model/coverage.py model/example.csv --budget 2 --radius 300
```

The last command calculates maximum coverage for a sample table independently of the Berlin model.

**3. Rebuild Berlin results from raw data** · The Git checkout does not include the full raw data cache. Download `stadtquelle-inputs.tar.gz` from the linked release, verify its published SHA-256 checksum and extract the archive in the project root.

```sh
tar -xzf stadtquelle-inputs.tar.gz
python model/audit.py
python model/replay.py replay .runs/reproduction
```

The independent audit reads the original inputs. The replay runs in a separate copy. A fresh data download may yield different results. [Full procedure](TECHNIK.en.md#data-snapshot-and-reproduction)

## Repository guide

[App](src/) · [Derived data](public/data/) · [Python model](model/) · [Tests](tests/) · [Audit reports](reports/) · [Competition materials](submission/)

## Licensing and AI assistance

Our code is licensed under [MIT](LICENSE) and our original text and design under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Please credit StadtQuelle Berlin and link to the app. Data and components retain their [respective terms](public/hinweise.txt).

ChatGPT and OpenAI Codex assisted with research, concept development, modelling, data preparation, implementation, design, writing and testing. The site selection algorithm runs without AI.
