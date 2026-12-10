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


## Refresh the full catalog

Run from this worktree with Python 3.10+, Node and the locked npm dependencies. Review both terms pages, robots files, and WTR’s public agent guide before each network run.

```sh
npm ci
python -B scripts/crawl_catalog.py --terms-reviewed
python -B scripts/crawl_catalog.py --terms-reviewed --audit
python -B scripts/catalog_coverage.py
python -B -m unittest discover -s scripts
```

The coverage command also enriches bean cards from cached product detail pages. Run `python -B scripts/catalog_tasting.py` for this offline step alone. Cards display labeled tasting notes, processing and body when available.

The full collector reads sitemaps and Modern Supply’s specialty navigation, follows category pagination, and reads public detail documents. WTR uses Playwright’s request client to fetch server-rendered product metadata. Interrupted runs reuse gzip-compressed responses in the ignored data/cache directory. Start with an empty cache for a fresh inventory. The audit bypasses the cache for the sampled products. Rerun the coverage report after every refresh. The former 12-per-store generator above builds a small sample only.

Origin may be blank for blends or listings without country information. The search index folds Arabic spelling variants while display names keep their original spelling. Cross-store matching uses roaster and bean names with compatible origin, variety, process and roast. Separate spellings and ambiguous lots can remain separate.

## Published catalog coverage

The 2026-12-10 refresh has 785 distinct entries from 86 roasters: 551 with origin, 400 with process, 375 with tasting notes. The wtr.sa crawl stopped early on an HTTP 302. The tables below describe the earlier 687-entry release, because the coverage audit file was not regenerated.

A shared bean counts once per store.

| Store | Roasters | Beans |
| --- | ---: | ---: |
| modernsupply.com.sa | 75 | 680 |
| wtr.sa | 9 | 12 |

### Discovery and exclusions

```json
{
  "stage": "Category-listing checkpoint. WTR includes the prior 12-bean sample. Audited differences in populated fields corrected before commit.",
  "modernProductSitemap": 2568,
  "modernSpecialtyCategoryURLs": 716,
  "excludedInListedSubset": 0,
  "outsideListedSubset": "Pending product classification",
  "categoryCrawlSecondsApprox": 390
}
```

### Per-roaster counts

| Roaster | Modern Supply | WTR |
| --- | ---: | ---: |
| 12 كوب | 8 | 0 |
| some | 5 | 0 |
| ادمي | 6 | 0 |
| اش | 18 | 0 |
| افولا | 9 | 0 |
| اكتوبر | 11 | 0 |
| اكسبريسو | 7 | 0 |
| التون | 3 | 0 |
| الرياض | 19 | 0 |
| الطاووس | 7 | 0 |
| الوعل البري | 9 | 0 |
| اليوم الثامن | 9 | 0 |
| اناناس | 4 | 0 |
| انديز | 11 | 0 |
| انلايت | 5 | 0 |
| اوت اوف لاين | 10 | 0 |
| اودن | 23 | 0 |
| اورو | 14 | 0 |
| اولالا | 21 | 0 |
| اويسيس | 8 | 0 |
| ايفر | 5 | 0 |
| براون باق | 5 | 0 |
| برو 92 | 5 | 0 |
| بروب | 10 | 0 |
| بريهانت | 8 | 0 |
| بلاك سيب | 11 | 0 |
| بلاك نايت | 26 | 0 |
| بلاك هورس | 5 | 0 |
| بن | 4 | 0 |
| بيت التحميص | 6 | 2 |
| بيكولو | 0 | 1 |
| ثري بين | 13 | 2 |
| جراف | 7 | 0 |
| جيشا | 6 | 0 |
| حصيل | 8 | 0 |
| حي | 3 | 0 |
| خطوة جمل | 7 | 0 |
| دبليو | 13 | 0 |
| دريب اون | 5 | 0 |
| ذا بلك | 8 | 0 |
| روي | 7 | 0 |
| زراف | 4 | 0 |
| زلبيرتي | 10 | 0 |
| زيست | 5 | 0 |
| سبريت هب | 7 | 0 |
| سبعة جرام | 6 | 0 |
| سلوب | 19 | 0 |
| سويل | 17 | 2 |
| شفل | 9 | 0 |
| صواع | 12 | 1 |
| صوت | 15 | 0 |
| ضحى | 13 | 0 |
| طريق 40 | 5 | 0 |
| عبلة | 9 | 0 |
| عمق | 6 | 0 |
| فلنت | 9 | 0 |
| فولما | 4 | 0 |
| فوليوم | 8 | 0 |
| فينكا | 6 | 0 |
| قاف | 7 | 0 |
| قوته | 0 | 1 |
| كروبس | 7 | 0 |
| كفة | 11 | 1 |
| كوب وكنبة | 0 | 1 |
| كوف | 9 | 0 |
| كيرفر | 9 | 0 |
| كيما | 7 | 0 |
| لاين | 8 | 0 |
| محصمة C&B | 9 | 0 |
| مصنع القهوة | 8 | 0 |
| ممتد | 12 | 0 |
| نهج | 6 | 0 |
| هاف مليون | 3 | 0 |
| هاف ورلد | 0 | 1 |
| وت 30 | 9 | 0 |
| وودز | 14 | 0 |
| وودن | 5 | 0 |
| ويبرو | 9 | 0 |
| يوف | 14 | 0 |

### Random live audit

Seed 20261126. Compared the selected source document with the published name, origin, region, variety, process, roast and roast date. Blank fields in the snapshot can account for differences.

| Product | Differences |
| --- | --- |
| [كيت كات](https://modernsupply.com.sa/products/%D8%B6%D8%AD%D9%89-%D8%A7%D9%84%D8%A8%D8%B1%D8%A7%D8%B2%D9%8A%D9%84-%D9%83%D9%8A%D8%AA-%D9%83%D8%A7%D8%AA-250g-%D8%AC%D8%B1%D8%A7%D9%85) | region, process |
| [كاسا دي بيدرا](https://modernsupply.com.sa/products/%D8%B5%D9%88%D8%A7%D8%B9-%D9%83%D9%88%D8%B3%D8%AA%D8%A7%D8%B1%D9%8A%D9%83%D8%A7-%D9%83%D8%A7%D8%B3%D8%A7-%D8%AF%D9%8A-%D8%A8%D9%8A%D8%AF%D8%B1%D8%A7) | variety, process |
| [ليكي](https://modernsupply.com.sa/products/%D8%A7%D8%B4-%D8%A7%D8%AB%D9%8A%D9%88%D8%A8%D9%8A%D8%A7-%D9%84%D9%8A%D9%83%D9%8A-120-%D8%AC) | region, variety, process |
| [بطيخ](https://modernsupply.com.sa/products/%D9%88%D8%AA-30-%D9%83%D9%88%D9%84%D9%88%D9%85%D8%A8%D9%8A%D8%A7-%D8%A8%D8%B7%D9%8A%D8%AE-125%D8%AC) | region, variety, process |
| [قهوة جزيرة النورس](https://modernsupply.com.sa/products/%D9%85%D8%AD%D9%85%D8%B5%D8%A9-%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6-%D9%82%D9%87%D9%88%D8%A9-%D8%AC%D8%B2%D9%8A%D8%B1%D8%A9-%D8%A7%D9%84%D9%86%D9%88%D8%B1%D8%B3) | origin, region, variety, process, roast |
| [ريو ماندالينا](https://wtr.sa/ar/%D9%83%D9%88%D9%84%D9%88%D9%85%D8%A8%D9%8A%D8%A7-%D8%B1%D9%8A%D9%88-%D9%85%D8%A7%D9%86%D8%AF%D8%A7%D9%84%D9%8A%D9%86%D8%A7-%D8%AB%D8%B1%D9%8A-%D8%A8%D9%8A%D9%86-rio/p453846460) | roastedOn |
| [باراتيلا](https://modernsupply.com.sa/products/%D8%AE%D8%B7%D9%88%D8%A9-%D8%AC%D9%85%D9%84-%D9%83%D9%88%D8%B3%D8%AA%D8%A7%D8%B1%D9%8A%D9%83%D8%A7-%D8%A8%D8%A7%D8%B1%D8%A7%D8%AA%D9%8A%D9%84%D8%A7-250%D8%AC) | Matched |
| [قهوة يمني راز بيري حراز](https://modernsupply.com.sa/products/%D9%88%D9%88%D8%AF%D8%B2-%D9%82%D9%87%D9%88%D8%A9-%D9%8A%D9%85%D9%86%D9%8A-%D8%B1%D8%A7%D8%B2-%D8%A8%D9%8A%D8%B1%D9%8A-%D8%AD%D8%B1%D8%A7%D8%B2-250%D8%AC%D8%B1%D8%A7%D9%85) | region, variety, process |
| [كتالينا](https://modernsupply.com.sa/products/%D8%A8%D8%B1%D9%88%D8%A8-%D9%83%D9%88%D9%84%D9%88%D9%85%D8%A8%D9%8A%D8%A7-%D9%83%D8%AA%D8%A7%D9%84%D9%8A%D9%86%D8%A7-250%D8%AC) | Matched |
| [روبي](https://modernsupply.com.sa/products/%D9%88%D9%88%D8%AF%D8%B2-%D8%A7%D9%84%D8%B3%D9%84%D9%81%D8%A7%D8%AF%D9%88%D8%B1-%D8%B1%D9%88%D8%A8%D9%8A-250-%D8%AC%D8%B1%D8%A7%D9%85-1) | Matched |
| [شيلشيلي](https://modernsupply.com.sa/products/%D9%85%D8%AD%D8%B5%D9%85%D8%A9-%D9%88%D8%AA30-%D8%A7%D8%AB%D9%8A%D9%88%D8%A8%D9%8A%D8%A7-%D8%B4%D9%8A%D9%84%D8%B4%D9%8A%D9%84%D9%8A) | variety, process |
| [شيكا](https://modernsupply.com.sa/products/%D8%AB%D8%B1%D9%8A-%D8%A8%D9%8A%D9%86-%D8%A7%D8%AB%D9%8A%D9%88%D8%A8%D9%8A-%D8%B4%D9%8A%D9%83%D8%A7) | Matched |
| [غارسيا](https://modernsupply.com.sa/products/%D9%85%D8%AD%D9%85%D8%B5%D8%A9-%D8%A7%D9%84%D9%8A%D9%88%D9%85-%D8%A7%D9%84%D8%AB%D8%A7%D9%85%D9%86-%D8%BA%D9%88%D8%A7%D8%AA%D9%8A%D9%85%D8%A7%D9%84%D8%A7-%D8%BA%D8%A7%D8%B1%D8%B3%D9%8A%D8%A7-250-%D8%AC) | Matched |
| [مزيج سلوب V2](https://modernsupply.com.sa/products/%D9%85%D8%B2%D9%8A%D8%AC-%D8%B3%D9%84%D9%88%D8%A8-v2) | Matched |
| [قوجي](https://modernsupply.com.sa/products/%D8%AF%D8%B1%D9%8A%D8%A8-%D8%A7%D9%88%D9%86-%D8%A7%D8%AB%D9%8A%D9%88%D8%A8%D9%8A%D8%A7-%D9%82%D9%88%D8%AC%D9%8A-250-%D8%AC) | region, process |
| [اياناا](https://modernsupply.com.sa/products/%D8%A8%D9%84%D8%A7%D9%83-%D9%86%D8%A7%D9%8A%D8%AA-%D8%A7%D8%AB%D9%8A%D9%88%D8%A8%D9%8A%D8%A7-%D8%A7%D9%8A%D8%A7%D9%86%D8%A7%D8%A7) | origin, variety, process |
| [بوكو](https://modernsupply.com.sa/products/%D9%83%D9%81%D8%A9-%D8%A8%D9%88%D9%83%D9%88-250%D8%AC) | Matched |
| [الورد الطائفي](https://modernsupply.com.sa/products/%D8%A7%D9%88%D8%AA-%D8%A7%D9%88%D9%81-%D9%84%D8%A7%D9%8A%D9%86-%D9%83%D9%88%D9%84%D9%88%D9%85%D8%A8%D9%8A%D8%A7-%D8%A7%D9%84%D9%88%D8%B1%D8%AF-%D8%A7%D9%84%D8%B7%D8%A7%D8%A6%D9%81%D9%8A-125%D8%AC) | process |
| [سانتا فويقو](https://modernsupply.com.sa/products/%D9%83%D8%B1%D9%88%D8%A8%D8%B3-%D8%A7%D9%84%D8%B3%D9%84%D9%81%D8%A7%D8%AF%D9%88%D8%B1-%D8%B3%D8%A7%D9%86%D8%AA%D8%A7-%D9%81%D9%88%D9%8A%D9%82%D9%88-250%D8%AC) | variety, process |
| [سانجريا](https://modernsupply.com.sa/products/%D9%85%D8%AD%D9%85%D8%B5%D8%A9-%D9%88%D9%8A%D8%A8%D8%B1%D9%88-%D9%83%D9%88%D9%84%D9%88%D9%85%D8%A8%D9%8A%D8%A7-%D8%B3%D8%A7%D9%86%D8%AC%D8%B1%D9%8A%D8%A7-250%D8%AC) | variety, process |
