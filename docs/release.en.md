**[Deutsch](release.md) | [English](release.en.md)** · [Overview](../README.en.md)

# StadtQuelle Berlin · v2.0.0

[App](https://amirm11248.github.io/stadtquelle-berlin/) · [Release and downloads](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0) · [Post-deployment verification](https://github.com/amirm11248/stadtquelle-berlin/releases/download/v2.0.0/post-deployment-verification.md)

This stable release adds the Sliding Tabs [licence notice](../public/hinweise.txt) and bilingual documentation. The model, input data and results are unchanged from [v2.0.0-rc.1](https://github.com/amirm11248/stadtquelle-berlin/releases/tag/v2.0.0-rc.1) (9b3bd071d6ef, schema 2). Only `licenses/sources.txt` changed inside the frozen input archive.

The bilingual map and list support budgets of 1, 3, 5, 10 and 20 sites across Berlin or in a single district. Choose Reach, Balance, Heat, Residents, Equity or Margin. You can compare custom plans, share them and export them as CSV.

With 219 existing fountains, 201 of 1,648 play areas meet the summer model’s 300 m threshold. Five additional sites raise the total to 227 under Reach. Equity adds 21 areas, eleven in neighbourhoods with low or very low social status. Margin adds 25 areas within 280 m. The expanded C1 candidate set remains experimental.

Results refer to modelled walks and play area records. Operating status, actual use, land rights, utilities and permits remain unverified.

## Verify the downloads

- Serve the contents of `StadtQuelle-Berlin-Web.zip` over HTTPS.
- For independent verification, check out the tagged source and extract `stadtquelle-inputs.tar.gz` in the fresh checkout. [Python setup, checks and replay](../README.en.md#run-locally-and-verify-results)
- `public-hashes.json` lists checksums for the published files. `post-deployment-verification.md` records the checks of 346 files and both archives.

Compare the output of `shasum -a 256 StadtQuelle-Berlin-Web.zip stadtquelle-inputs.tar.gz` with the SHA-256 values on the release page. Use both archives from the same release.
