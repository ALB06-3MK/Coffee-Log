# Coffee domain rules

Put the numeric values, seeds, and stable flavor taxonomy in `src/config.ts`. Tests should exercise the behavior at its boundaries.

## Beans and freshness

- Capture name, origin, and roast level. Region, variety, process, body, roaster, flavor tags from the bag, the roaster's own tasting notes, and bag photo are optional. Prefill process, region and variety from the selected roaster listing when it states them; never guess missing facts.
- Quick freshness is user-selected. Fresh means under one month, medium means one to under two months, and old means two months or more.
- Precise freshness compares the local calendar day with the roast date. Count calendar days across month, year, and daylight-saving changes. Reject future dates on entry.

| Days since roast date | Precise label |
| --- | --- |
| 0–7 | Very fresh |
| 8–30 | Fresh |
| 31–60 | Medium |
| 61 onward | Old |

Day 60 belongs to Medium because that category explicitly includes 60. Quick mode is an estimate and does not track a date.

## Approximate peak windows

Filter days 4–28 and espresso days 8–35 are inclusive product defaults. Earlier days are resting and later days are fading. Show this only as general guidance from an exact roast date.

## Temperature

| Roast | Suggested range | Starting value |
| --- | --- | --- |
| Light | 93–96 °C | 95 °C |
| Medium | 90–93 °C | 92 °C |
| Dark | 85–90 °C | 88 °C |

Show the labeled range by the editable temperature field. For a fresh draft, use the rounded midpoint until the user changes the value. Carry saved temperatures into edit and repeat drafts. Suggested ranges never constrain a user's temperature choice.

## V60

| Mode | Dose | Hot water | Ice | Pours |
| --- | --- | --- | --- | --- |
| Hot | 20 g | 300 ml | 0 g | 4 |
| Iced | 20 g | 150 ml | 150 g | 3 |

- Pours hold positive whole milliliters of hot water. Allow 1–8. Redistribute evenly when hot water or pour count changes, giving any remainder to the earliest pours. Users can change individual pours as long as they sum to the hot-water amount.
- Compute the displayed ratio as 1 to (hot water ml + ice g) divided by dose g. For the iced ratio, count each gram of ice as roughly one milliliter of melted water. Display at most two decimal places. An incomplete or invalid dose has no live ratio.
- Record water temperature, grinder and grind setting, elapsed seconds, optional notes and rating, and the tasted flavor tags.

## Espresso

- Start at 18 g in and 36 g out. Yield follows the dose at 1:2 until the yield field is edited. Subsequent dose changes preserve manual yield, including when reopening or repeating a saved brew with manual yield.
- Compute the displayed ratio as 1 to yield g divided by dose g, with at most two decimal places.
- Record time in seconds, temperature, grinder, setting, and the same tasting fields as V60. Treat any time below 27 seconds or above 35 seconds as a soft warning. Both boundary values are in range.

## Grinders and tasting

- Start with no grinders. Users add their own, optionally picking a common name (such as HiBREW G5 or Comandante C40) from `grinderPresets`. A grinder can be deleted only while no brew refers to it. Grind guidance describes texture (medium-fine for hot V60, a step finer for iced, fine for espresso) and never invents click numbers, because every grinder's scale differs. Enter V60 time as minutes (0–25) and seconds (0–59) on scroll wheels; it is stored as total seconds. The temperature wheel covers 85–95 °C and keeps any saved value outside that range. An actual brew has a non-empty free-text setting copied from the grinder default when available and editable for that brew.
- Use the same stable tag IDs on bag entries and in tasting notes. Their selections are independent.

| Group | Tags in English and Arabic |
| --- | --- |
| Fruity · فاكهي | Citrus · حمضيات, Berry · توت, Stone fruit · فاكهة ذات نواة, Tropical · فاكهة استوائية |
| Floral · زهري | Floral · زهور, Jasmine · ياسمين, Rose · ورد |
| Sweet · حلو | Chocolate · شوكولاتة, Caramel · كراميل, Honey · عسل |
| Nutty · مكسرات | Nutty · مكسرات, Almond · لوز, Hazelnut · بندق |
| Spice · توابل | Spiced · توابل, Cinnamon · قرفة, Cardamom · هيل |
| Other · أخرى | Tea-like · شبيه بالشاي, Earthy · ترابي, Roasted · محمّص |

The full bilingual chip taxonomy lives in `src/config.ts` and `src/i18n.ts`. When selecting a catalog bean, match only its published tasting notes to chips, using spelling aliases and the most specific matching phrase. Manual changes stay editable. Keep brew tasting independent of the bag.

Ratings are optional integers from 1 to 5. History's rating filter matches the selected number exactly.

## Reference beans and recipe shortcuts

- Suggestions prefill the available bean facts and preserve manual editing. Use the roast date from the actual bag for freshness.
- Best Recipe uses rated brews for the selected bean. Higher ratings come first, with the newest brew first among ties.
- A roaster recipe appears separately when the linked reference bean has explicitly published numeric measurements. Link to the product listing.
- Repeat Last Brew starts a new draft from the most recent saved brew. Compare Two Brews starts with the latest two and accepts any two distinct saved brews, even when history filters are active.
