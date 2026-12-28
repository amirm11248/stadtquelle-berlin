**[Deutsch](release.md) | [English](release.en.md)** · [Overview](../README.en.md)

# StadtQuelle Berlin · v2.0.0-rc.1

[App](https://amirm11248.github.io/stadtquelle-berlin/) · [Release and downloads](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) · [Post-deployment verification](https://github.com/amirm11248/stadtquelle-berlin/releases/download/v2.0.0-rc.1/post-deployment-verification.md)

[Source commit b5e4b56](https://github.com/amirm11248/stadtquelle-berlin/tree/b5e4b5601d08d09daaf78938204805030213267f) corresponds to [Pages deployment ce7dfbe](https://github.com/amirm11248/stadtquelle-berlin/commit/ce7dfbe52e2c4fa4cb7d76e00926ef2234a448a9). The [local validation report](https://github.com/amirm11248/stadtquelle-berlin/blob/v2.0.0-rc.1/reports/competition-release.md) predates publication. Identify the release by its tag and model ID 9b3bd071d6ef (schema 2). The internal npm version 1.0.0 does not identify a separate public release.

The bilingual map and list support budgets of 1, 3, 5, 10 and 20 sites across Berlin or in a single district. Choose Reach, Balance, Heat, Residents, Equity or Margin. You can compare custom plans, share them and export them as CSV.

With 219 existing fountains, 201 of 1,648 play areas meet the summer model’s 300 m threshold. Five additional sites raise the total to 227 under Reach. Equity adds 21 areas, eleven in neighbourhoods with low or very low social status. Margin adds 25 areas within 280 m. The expanded C1 candidate set remains experimental.

Results refer to modelled walks and play area records. Operating status, actual use, land rights, utilities and permits remain unverified.

## Verify the downloads

- Serve the contents of `StadtQuelle-Berlin-Web.zip` over HTTPS.
- For independent verification, check out the tagged source and extract `stadtquelle-inputs.tar.gz` in the fresh checkout. [Python setup, checks and replay](../README.en.md#run-locally-and-verify-results)
- `public-hashes.json` lists checksums for the published files. `post-deployment-verification.md` records the checks of 346 files and both archives.

Run `shasum -a 256 StadtQuelle-Berlin-Web.zip stadtquelle-inputs.tar.gz` and compare the results in this order.

```text
3ce6261d553922ad59e7a1146b52196d0ab786743613550a01da703b62bf2774  StadtQuelle-Berlin-Web.zip
250a40ce71fbc1878b7f43ba692c660818dcb50ca22e849e2a5534a395e41b5c  stadtquelle-inputs.tar.gz
```
