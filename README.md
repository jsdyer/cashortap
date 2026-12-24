# Cash or Tap

[Open the interactive example](https://coolcode.ca/cashortap/#year=2025&mode=volume&method=Cash&view=compare&from=2009)

Guess how many purchases use cash. Switch from 100 checkouts to $100 spent and compare what Canadians carried in their wallets.

<!-- coolcode:guide -->
Compare 2009 and 2025 in Then & now. Cash covered 53.7% of purchases in 2009 and 17.9% in 2025, while average cash on hand rose from $72 to $141 in current dollars. Try the nine-year guessing game or enter a few payments in My checkouts to compare your own mix.
<!-- /coolcode:guide -->

## Sources and interpretation

[Bank of Canada](https://www.bankofcanada.ca/banknotes/bank-notes-research-reports/methods-of-payment-survey/) · 2009–2025 · checked 2026-12-24.

- [CSV](https://www.bankofcanada.ca/valet/observations/group/METHODS_OF_PAYMENT_SURVEY_VOLUME_SHARES/csv) · Start at OBSERVATIONS. Read MOP_PAYMENT_VOLUME_CASH for 2009 and 2025. The shares of purchases are 53.70% and 17.90%.

- [CSV](https://www.bankofcanada.ca/valet/observations/group/METHODS_OF_PAYMENT_SURVEY_VALUE_SHARES/csv) · Read MOP_PAYMENT_VALUE_CASH for 2009 and 2025. Shares of dollars are 22.70% and 9.60%.

- [HTML](https://www.bankofcanada.ca/banknotes/bank-notes-research-reports/methods-of-payment-survey/) · The 2025 row in the table on cash holdings and withdrawals shows $141 on hand on average.

The nine Valet observations per measure are joined by survey year to the bank’s supplementary wallet table. Its five measures are repeated for both rows of each year. Do not sum them. CTCC and CTDC are contactless credit and debit, with a final M for mobile. Missing categories stay empty.

The Bank of Canada’s Methods-of-Payment Survey includes a three-day diary. Volume counts purchases. Value counts dollars. The grid divides by the sum of the reported percentages and assigns remaining squares by largest fractional remainder. The labels preserve the published percentages. Cash on hand and bank machine withdrawals come from a separate table, which skips 2020.

## Playing and comparing

- Quick guess draws each of the nine surveys once. A guess within five percentage points of the published purchase share earns a point. Skip shows the answer without awarding a point. Select a method below the grid to follow it through all nine surveys.
- Then & now compares any two distinct survey years. The wallet panels always describe cash. The 2025 mobile tap splits affect comparisons across years. Missing values are shown as dashes.
- My checkouts compares the share of purchases made in cash with the published share for the selected year. Include a positive price for every purchase to compare the share of dollars too. A comma or decimal point is accepted. The five example purchases are fictional. The first new payment replaces the example. A few recent checkouts are a personal illustration only.
- Edit the sample and the game tolerance in `scripts/edition.json`. Sample rows use a description, cash flag and price in cents.

## Expand or customize

1. Add a preset to `scripts/edition.json`, for example `["Another view", "year=2017&mode=value&method=Debit"]`. The menu comes from that file. You can also copy the fragment from any valid view. All captured values remain selectable.
2. Run `python3 scripts/import_data.py` to rebuild the JSON and CSV from the dated archive. Add `--check` to compare without writing. Use `python3 scripts/import_data.py --fetch --check` for a voluntary publisher check. The regular build and tests work offline.
3. This is a fixed, reviewed edition. Fetch both Valet CSVs after each survey. Start at OBSERVATIONS and join by date. Render the points as survey years. The importer checks each entire CSV and the isolated wallet table before writing. The full-page hash documents the original capture only. Changes elsewhere on the Bank’s page do not affect the comparison. To publish a new edition, save new inputs under a new `archive/YYYY-MM-DD/` folder, keep the previous captures, confirm definitions and units, and review source URLs, hashes, expected fields, ranges, examples and checks before changing the edition date. Review the normalized output against independent source totals and update labels and dates in the page and guide. For the wallet series, keep just the caption and table HTML as wallet-table.html, verify its table_sha256 and review changes to the original page separately. Earlier editions remain reproducible from Git.
4. Run the checks and inspect the built site. Playwright is only needed for browser tests.

```sh
python3 scripts/import_data.py --check
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

5. Commit reviewed source, tests and data to main. A successful Pages workflow publishes `dist/` on pushes to main. Verify the public example and CSV, then reconcile the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including the catalogue, guide and edition review. This project has no scheduled collector.

## Privacy

The initial requests load public assets and shared CoolCode navigation and aggregate counting. The page computes the charts and game locally. The copied URL includes the selected view in its fragment. Guesses and purchases are held only in page memory, excluded from shared links and cleared by reloading or loading another preset. The personal comparison is hidden when printing. Following a source link opens the publisher’s site.

By Jeffrey Dyer
