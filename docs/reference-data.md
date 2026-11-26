# Refresh the reference beans

`public/reference-beans.json` is a small snapshot of public coffee product facts. Coffee Log precaches this file with the PWA and uses it for bean suggestions. Collection happens separately via `scripts/build_reference.py`.

## Review the store policies

Check both stores' current terms and robots rules before each refresh. The generator checks both robots files itself and stops if a requested path is disallowed, a policy file is unavailable, or a site denies or rate-limits access.

- Modern Supply's terms describe purchases, returns, and warranty. Its robots file permits public category and product URLs for the generator's user agent. [Terms](https://modernsupply.com.sa/pages/terms-and-conditions) · [Robots policy](https://modernsupply.com.sa/robots.txt)
- WTR's terms describe returns and exchanges. Its robots file permits public sitemap and product URLs for the generator's user agent. Its agent guide describes user-agent identification and respecting limits. [Terms](https://wtr.sa/ar/الشروط-والأحكام-والخصوصية/page-611074741) · [Robots policy](https://wtr.sa/robots.txt) · [Agent guide](https://wtr.sa/agents.md)

The policies above were reviewed on 2026-11-21. If a store changes its terms to prohibit collection, stop the refresh and retain the previous snapshot.

## Run

Use Python 3.10 or later from the repository root. After reviewing the policies above, run the generator and tests.

```sh
python -B scripts/build_reference.py --terms-reviewed
python -B -m unittest discover -s scripts
```

The generator requests at most one URL per second across both stores, including redirects and robots files. It sends `CoffeeLogReference/1.0 (offline factual coffee catalog builder)` as its User-Agent. The default sample is up to 12 entries per store. Use `--limit-per-store` to change the sample size.

Modern Supply discovery uses the public listings for Riyadh, Andes, and Ash under specialty coffee. WTR discovery uses its Arabic sitemap and product pages with a country of origin in the slug. The script reads labeled origin, variety, process, roast level, and roast date when it can identify them. Each record has a roaster, bean name, origin, and product URL. Recipe fields require a method-specific recipe heading and explicit numerical measurements with units. Optional fields are omitted when the source is ambiguous.

Review the JSON diff before committing, then run `npm run test` and `npm run build` to ship the updated snapshot.

## Use in the app

Type into the roaster, bean name, or origin field and select a suggestion to prefill available facts. All of those fields are editable. Use the date from your own bag for freshness. Best Recipe uses your own rated brews, with the newest first for tied ratings. A listing's published numeric recipe, when available for the linked bean, appears with the product source.

## Catalog policy review, 2026-11-26

Both published robots policies permit this named collector on public catalog pages. The linked terms concern purchases and returns. WTR’s agent guide requests identification and respect for rate limits. The Modern Supply index lists product and category maps. WTR publishes two Arabic child maps. Stop a store on a block or rate limit.
