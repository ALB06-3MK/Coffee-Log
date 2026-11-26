# Coffee Log · سجل القهوة

Coffee Log is a mobile-first coffee journal. The Arabic interface reads right to left, and Settings offers English and system, light, and dark themes. Record beans and bag photos, keep grinder settings, and log hot or iced V60 and espresso with live ratios, flavor chips, notes, and ratings. Find your highest-rated recipes when choosing a bean. In History you can filter, edit, repeat, and compare brews.

## Run locally

Use Node.js 24 LTS with npm, or Node.js 22.12+ on the 22.x line. Open a terminal in this repository and run:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Start by adding a bean. Choose a seeded grinder or add your own, then record a brew.

## Verify and preview the PWA

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
```

Use the preview URL for offline testing. Open it online once, wait for the service worker to activate, then reload offline. To install from the hosted HTTPS site, use the browser’s **Install app** or **Add to Home Screen** action.

Coffee Log uses IndexedDB on the current browser profile and origin. Use **Settings → Export JSON** before changing browsers, clearing site data, or moving to a new domain. Importing a valid backup replaces all local data after confirmation. The JSON includes photos and settings.

## Deploy

Host the app at the root of an HTTPS site. Navigation uses URL fragments, so no SPA rewrite rules are needed. The build has no environment variables or server dependencies.

| Host | Setup |
| --- | --- |
| Netlify | Import the Git repository. Set Node.js 24, build command `npm run build`, and publish directory `dist`. Deploy and open the HTTPS URL. |
| Vercel | Import the Git repository and choose the Vite preset. Set Node.js 24, build command `npm run build`, and output directory `dist`. Deploy and open the HTTPS URL. |

[Netlify’s Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/) · [Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite)

## Continue development

Read [AGENTS.md](AGENTS.md) and [PROJECT_SPEC.md](PROJECT_SPEC.md) first. The repository docs define the coffee rules, UI conventions, and milestone workflow. The [migration note](docs/CLAUDE_CODE_MIGRATION.md) contains optional Claude Code drafts.

The app uses the checked-in reference snapshot for autocomplete. See [reference data](docs/reference-data.md) to review store policies, refresh the snapshot with Python, and test the generator.

<details>
<summary>Hero photo source</summary>

The bundled [coffee photo](public/coffee-hero.jpg) was generated with the built-in ImageGen tool and saved as a local JPEG for offline use. The generation prompt was:

> Photorealistic editorial specialty coffee photography for a wide banner in a premium Arabic coffee journal web app. Landscape 3:2 composition that will be used as a wide website hero crop. On the LEFT half, an amber clear ribbed glass V60 pour-over dripper with a natural paper filter sits on a small clear glass carafe containing dark coffee, on a dark walnut counter. A small scattering of roasted beans in the foreground near the lower left. Framing is close and slightly above countertop level, with the dripper and carafe completely visible, principally around 30% from the left edge and the middle vertical 55% of the photo. Warm copper sunlight grazes the glass from the upper left, creating beautiful refractions, while the RIGHT half falls smoothly into a dark even espresso-brown shadow, very quiet for overlaid Arabic text. Contemporary coffee editorial, natural materials, high photographic detail, intimate morning atmosphere. No typography, no logo, no graphics, no people, no decorative frame, no cold colors.

</details>

## Arabic user guide

[دليل استخدام سجل القهوة](USER_GUIDE.md)
