# StadtQuelle Berlin competition release candidate

**Local release candidate. Publication and submission deferred at the owner's request.**

- Branch `competition-improvements`. Tested source `1fd7ff91f31bcae6eda0b2bb99f1091d2407f8a8`. The tagged candidate adds regenerated print assets and review evidence to that source.
- Baseline source `787c360caf7b6f4ec485fc9b2561c5887777b99c`. Public Pages baseline `83ed9876ad006b338bfc6bb48c20e23eea19d85e`. See [baseline fixture and installation results](baseline/).
- Plan schema 2 with model snapshot `9b3bd071d6ef`. Original geometry and demand inputs 18 December 2026. MSS 2025 status reference December 2024. Separate December 2026 retrieval dates are recorded for MSS and imagery.
- The workspace arrived without Git metadata. The baseline was matched against the upstream tracked files before creating the feature branch. Existing untracked materials stayed outside the commits.

## Findings under equal conditions

Berlin, 1,648 eligible play and activity records, 219 modelled existing fountains, nominal 300 m walks. 341 records meet the direct-distance threshold and 201 meet the modelled walk threshold. The two sets differ by 140 records. The same fountain and playground at Hagenower Ring are 246 m direct and 528 m via the graph. The original maximum-reach plan increases modelled coverage from 201 to 227 records, from 12.2% to 13.8%.

| Five sites | Newly reached at 300 m | Hot | PET unknown | MSS low or very low | Three lowest-coverage districts | Within 280 m | Residents in newly reached cells |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reach, preserved | 26 | 6 | 3 | 5 | 0 | 21 | 7,896 |
| Balance, preserved | 21 | 11 | 0 | 5 | 0 | 18 | 4,866 |
| Heat, preserved | 15 | 15 | 0 | 0 | 0 | 14 | 5,353 |
| Residents, preserved | 8 | 4 | 0 | 1 | 0 | 8 | 22,495 |
| Equity | 21 | 7 | 0 | 11 | 10 | 18 | 7,473 |
| Margin | 25 | 6 | 3 | 5 | 4 | 25 | 8,143 |
| Undercoverage experiment | 22 | 6 | 0 | 0 | 16 | 21 | 8,115 |

- Berlin Reach at 1, 3, 5, 10 and 20 sites yields 6, 16, 26, 46 and 82 additional records. [All 20 curve points](curve.json) are separately solved. The five-site preset retains the original exactly-five constraint. The other presets use a maximum.
- Equity at 70%, 80% and 90% reach floors gives 14, 11 and 8 priority records respectively, out of 20, 21 and 24 newly reached. The undercoverage trial counts geography alone. The three districts are Marzahn-Hellersdorf, Treptow-Köpenick and Steglitz-Zehlendorf. MSS describes neighbourhoods. Every eligible record joined to a known official class on this snapshot, while seven source zones are unclassified.
- Margin fixes the existing-stock service threshold at 300 m. At margins of 10, 20, 30 and 50 m the individually optimised plans retain 25, 25, 25 and 24 new records within their narrower limits. The tested Margin plan trades one nominal record for four more within 280 m. The 20 m choice is a policy margin with no statistical interpretation.
- The same five-site Reach score is obtained by the pinned greedy method. Solver stage values, bounds and statuses are available in [certificates](certificates.json). The independent audit recomputes feasible unions and checks reported certificates. It does not independently solve every optimisation problem.

| Candidate universe | Locations | Reach plan total | Heat plan hot records | Equity plan priority records | Margin plan at 280 m | Resident plan gain |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| C0 projections | 1,648 | 26 | 15 | 11 | 25 | 22,495 |
| C1 50 m sample and endpoints | 191,728 | 29 | 17 | 24 | 27 | 28,642 |
| C1 25 m sample and endpoints | 321,215 | 30 | 17 | 24 | 27 | 28,922 |

C1 uses at most five points. The Reach plans all use five. Each model's Equity and Margin floor is 80% of its own Reach optimum, rounded up. Scores reflect the tested network and candidate positions. The 25 m experiment clears the numerical threshold for considering a change. Image-review findings leave several proposed pavement locations ambiguous around intersections and shadows. C0 stays the public default pending better site evidence. The C1 results include projected coordinates, objective values and solver evidence. No installation sites were screened out based on inferred restrictions. [50 m data](C1-50.json) · [25 m data](C1-25.json) · [Independent union membership](expanded-checks.json) · [Desktop review](desktop-audit.md)

## Release verification

| Gate | Status and evidence |
| --- | --- |
| Frozen baseline and source integrity | PASS. Input hashes checked. Exact pinned replay rebuilt all public JSON bytes or equivalent JSON values. [Replay](tests/replay.log) · [Input manifest](manifest.json) · [Data quality](data-quality.md) |
| Model and geometry | PASS. Independent rebuild verified 139 detours and 20,728 candidate-to-cell distances, all 260 original sensitivities, 396 policy and budget scores including six experiments, 10 expanded plans, 20 curve points, 325 greedy scores and eight variants. [Audit](tests/independent.log) |
| Tests and production build | PASS. 32 JS unit tests, 65 reach optima, four synthetic optimiser tests. Clean source-tree install and release-package check also passed. [Recorded commands](acceptance.json) |
| Flexibility, keyboard, layouts and latest exports | PASS in Chrome on the tested paths, including 320/360/390/768/1024/1440 px, DE/EN, both appearances, 20 markers/list entries, manual selection, mixed budget, swap, details, links, legacy route/map and CSV. Axe reported zero violations in the final six-width matrix. [Matrix](tests/matrix.log) · [Browser suite](tests/browser.log) · [Screenshots](../submission/screenshots/README.md) |
| Local asset and image delivery | PASS. Root and production-like subpath requests. WebKit 27.2 opened home and map. The original public Pages build passed logo and navigation checks while unauthenticated. The originally reported break was not reproducible during baseline capture. The logo path is now explicitly base-aware. [Assets](tests/assets.log) |
| Exports and source archive | PASS. 346 web and 422 packaged source entries. Local links checked. Both two-page default PDF briefs and all three pages of the twenty-site print view inspected. Table headers repeat on the page break. All five pages of the filled official form draft were inspected. [Package log](tests/package.log) |
| Link reachability | BLOCKED for nine daten.berlin.de catalogue links by the automated-browser and curl challenge. Catalogue and licence content was verified via web research and the direct WFS capability links responded. Official entry form and FAQ responded. [Curl checks](tests/sources.log) · [Browser attempts](tests/catalogue-browser.log) |
| Candidate Pages publication and CI | NOT RUN. The public URL currently serves the pre-existing version. Local tests ran on Mac. The GitHub Actions workflow is configured and awaits a remote run. Screen-reader use and formal WCAG conformance were not tested. |
| Submission | Prepared locally. Owner approval, eligibility and rights review, personal fields and declarations, publication, unauthenticated candidate URL verification and sending remain owner steps. [Checklist](../submission/FORM_CHECKLIST.md) |

Twenty desk-reviewed routes were independently checked. The aerial evidence supports eight plausible paths and is inconclusive for twelve. Construction, access, maintenance and operating status remain unverified. Interior points and census centroids are demand proxies. Counts do not measure footfall or two-dimensional facility coverage. Stock coverage represents seasonal supply under the network model.

### Performance

Chrome 159.0.8154.113 on Apple M1, Vite localhost preview. Three cold runs each at 40 ms simulated latency and 20 Mbps downstream. Median times at 1440 px were 785 → 796 ms to first marker and list entry, and 105 → 102 ms to switch to Heat. At 390 px they were 791 → 838 ms and 96 → 91 ms. Median resource count at the readiness event was 18 → 20 and transfer was 1,034,560 → 1,053,126 bytes. Two extra JSON resources carry budget and policy data. These are local comparisons, and Vite reports a chunk-size advisory. [Measured samples](performance.json)

## Artifact handover and rollback

| Artifact | Location | SHA-256 |
| --- | --- | --- |
| Deployable ZIP | `StadtQuelle-Berlin-Web.zip` | `3ce6261d553922ad59e7a1146b52196d0ab786743613550a01da703b62bf2774` |
| Public source ZIP inside deployable package | `dist/stadtquelle-source.zip` | `9b10a3fb6d15617ae0429b932a3ce616b57c42490f08e51805a07906040eb30e` |
| Separate permitted frozen data archive | `.runs/raw-v2/stadtquelle-inputs.tar.gz` | `250a40ce71fbc1878b7f43ba692c660818dcb50ca22e849e2a5534a395e41b5c` |
| Baseline backup | `.runs/StadtQuelle-Berlin-Web.zip` | `e2d3c68078a3f6778bb7308d410774db635f2e6e5831eabbf94a60a0fc952bef` |

Preview locally with `npm run preview`. For reproduction, extract the data archive at the source root, install `model/requirements.txt` in Python 3.13, then run `python model/replay.py replay .runs/reproduction`. Make sure the destination is new. Run combined checks with the environment's Python on PATH and `npm run test:release`. Avoid publishing hidden directories, private drafts or the raw archive through the web root.

On later approval, publish the tagged source and attach the frozen archive to a matching GitHub Release. Publish the exact web ZIP contents to the GitHub Pages publishing branch root with the existing `.nojekyll` marker. Compare deployed asset digests to the acceptance report and repeat unauthenticated Chrome checks on the live project subpath. If rollback is needed, restore the publishing branch tree from `83ed9876ad006b338bfc6bb48c20e23eea19d85e` in a new commit. The archived legacy ZIP is a second local backup.

The [competition terms, official form and FAQ](https://www.berlin.de/moderne-verwaltung/e-government/open-data-wettbewerb-1730431.php) and [prepared narrative and data feedback](../submission/) are ready for owner review.
