# UI rules

## Layout and navigation

- Design the fewest steps between opening the app and saving a brew. Keep New Brew reachable from the bottom navigation on phones. Provide History, New Brew, Beans, Grinders, and Settings.
- Default to `lang="ar"` and `dir="rtl"`. Set both on the document root when the language changes. Use logical properties for alignment, spacing, and borders. Keep ratio strings, numbers with units, and mixed-language values readable with bidi isolation.
- Make the app work at 320 px and up. Avoid horizontal scrolling on main surfaces. Use a bottom navigation on phones and a wider sidebar when space permits. Account for device safe-area insets.
- Size buttons, fields, chips, and interactive rating targets to at least 44 × 44 CSS pixels. Provide obvious focus, pressed, and selected states. Pair icons with labels for primary actions.

## Visual language

- Use the "coffee leaf and cherry" palette: calm sage surfaces, deep roast text, and a coffee-cherry red accent, with honey, leaf and plum as secondary tones. Keep the quiet coffee photograph on the home hero. Keep decoration subordinate to action.
- Show icons inside soft glass tiles (`GlassIcon`, tone by meaning) and give flavors and tasting notes an emoji. Use the bundled SVG illustrations (V60, iced, espresso, bean, grinder) for method choice and empty states. Show origin flags only where the platform renders them as pictures.
- Keep motion purposeful: one entrance per screen, sheets that slide up, chips that respond to a tap, and gentle steam on the hero. Respect reduced-motion preferences.
- Put beans and roasters under one Beans area with two tabs. A catalog bean opens in a bottom sheet with its name and country, its tasting notes as large tiles, and its stated facts.
- Offer system, light, and dark themes. Use theme tokens for surfaces, borders, text, accent, and focus. Preserve accessible contrast in each theme. Respect reduced-motion preferences.
- Use a bundled Arabic font, readable labels and body text, and a clear hierarchy. Keep fields vertically grouped by task. Show grouped flavor chips with Arabic and English labels in both locales.

## Arabic copy and feedback

- Write short, idiomatic Arabic. Use familiar terms such as سجل التحضير، حبوب القهوة، المطاحن، والنكهات. Prefer مباشر action verbs such as أضف، احفظ، وكرّر.
- Store UI strings in the dictionaries, with English fallback. Keep user-entered text unchanged and let it choose its own text direction where needed.
- Put labels above controls, with visible units beside values. Distinguish suggestions and warnings from validation errors. Move focus to headings after navigation and to the error summary after failed validation.
- Explain an empty list with a clear next action. Confirm backup replacement in the interface. Announce save and restore results through a live status region.
