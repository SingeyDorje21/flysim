# Plan: make FlySim discoverable (SEO / GEO / AEO / AIO)

## Context

An audit of the live site `https://flysim-seven.vercel.app` (2026-11-29) found:
- The served HTML is 391 bytes: `<title>FlySim</title>` and an empty `<div id="root">`.
- There is no meta description, canonical URL, Open Graph tags or structured data.
- There is no `public/` folder. `robots.txt`, `sitemap.xml`, `llms.txt`, `favicon.ico` and the manifest all return 404.
- All the content is drawn by JavaScript, so AI crawlers (GPTBot, ClaudeBot, PerplexityBot) see an empty page.

Goal: search engines and AI engines get crawlable text, metadata and structured data about the game. Gameplay does not change.

Constraints found in the code:
- `src/main.tsx` uses `createRoot(#root).render(...)`. React replaces whatever static markup is inside `#root` on the first render, so a pre-JS splash is safe.
- `src/styles/global.css:26-32` sets `html, body, #root { height:100%; overflow:hidden }`. The splash inside `#root` must stay short and fit one screen. Long content goes on its own page.
- The site is a Vite SPA on Vercel (no `vercel.json`). Vite copies `public/` to the build root as-is.
- Existing copy can be reused:
  - README Features list and Controls table (`README.md`)
  - `src/components/controlsData.ts` (`FLIGHT_BINDINGS`, `VIEW_BINDINGS`)
  - `src/components/HowItWorks.tsx` ("Your first flight" steps)
  - `src/game/modes.ts` (mode names)
- Screenshot asset: `docs/main-menu.jpg`, 800×600, 40 kB.
- Pillow and ImageMagick are not installed. Images are made by rendering a small HTML file in a browser and saving a screenshot.

## Changes

### 1. `index.html` (head metadata + pre-JS splash)
Head additions:
- `<title>FlySim – Free Browser Flight Simulator</title>` (under 60 chars)
- `<meta name="description">`: about 150 chars. Free, open-source browser flight sim; 5 aircraft from trainer to A350 and F-22; Flight School, landing assist, multiplayer shared sky.
- `<link rel="canonical" href="https://flysim-seven.vercel.app/">`
- `<meta name="robots" content="index,follow,max-image-preview:large">`
- `<meta name="theme-color">` matching the menu palette in `global.css`
- Open Graph: `og:type=website`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (absolute URL to `/og-image.jpg`), `og:image:width=1200`, `og:image:height=630`, `og:image:alt`
- Twitter: `twitter:card=summary_large_image`, title, description, image
- Icons: `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `<link rel="manifest" href="/manifest.webmanifest">`
- JSON-LD `<script type="application/ld+json">` holding a `@graph` of:
  - `["VideoGame","WebApplication"]` with:
    - name, url, description, image
    - `applicationCategory: "GameApplication"`, `operatingSystem: "Any (web browser)"`
    - `genre: ["Flight simulator","Simulation"]`, `gamePlatform: "Web browser"`
    - `playMode: ["SinglePlayer","MultiPlayer"]`
    - `offers {price:0, priceCurrency:"USD"}`
    - `isAccessibleForFree: true`, `inLanguage: "en"`, `license` (MIT)
    - `sameAs` and `codeRepository`: `https://github.com/SingeyDorje21/flysim`
  - `WebSite` (name, url)

Body: inside `<div id="root">`, add a short static splash. React replaces it when the game mounts:
- `<main>`, then `<h1>FlySim</h1>` and a one-paragraph summary
- A line listing the 5 aircraft
- Links to `/guide/` and the GitHub repo
- A `<noscript>` note that the game needs JavaScript and WebGL
- Small inline `<style>` so it reads as a loading screen, not a flash of unstyled text. The text is visible, not hidden, so it isn't cloaking.

### 2. `public/guide/index.html` (new static, crawlable page)
Plain HTML with inline CSS and no build step. This is the main GEO/AEO surface.
- Its own title, description, canonical (`/guide/`), OG tags
- Sections:
  1. What is FlySim
  2. Features, from the README
  3. Aircraft
  4. Game modes, from `modes.ts`
  5. Controls table, from `controlsData.ts` / README
  6. Your first flight, from `HowItWorks.tsx`
  7. Multiplayer scoring, from the README
  8. FAQ
- FAQ, 6–8 questions answered in 1–3 sentences:
  - Is it free?
  - Do I need to install anything?
  - Which browsers work?
  - How do I land?
  - What does landing assist do?
  - How does multiplayer work?
  - Is it open source?
  - Can I use a joystick?
    - Only if supported. Check the input code first; otherwise drop the question.
- JSON-LD: `FAQPage` matching the visible FAQ word-for-word, `HowTo` for "Your first flight", and `BreadcrumbList`.
  - Note: Google shows FAQ rich results only for gov/health sites since 2023. The markup still helps Bing and AI engines, and costs nothing.
- Big "Play now" link back to `/`.

### 3. Link the guide from the game
`src/components/MainMenu.tsx`: add `<a href="/guide/" className="btn ghost">Guide</a>` to the `menu-secondary` group. This gives crawlers that run JS an internal link, and gives players a readable manual.

### 4. `public/robots.txt`
```
User-agent: *
Allow: /

# AI crawlers: allowed on purpose so FlySim can be cited
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /

Sitemap: https://flysim-seven.vercel.app/sitemap.xml
```

### 5. `public/sitemap.xml`
Two `<url>` entries, `/` and `/guide/`, each with a `<lastmod>` of the deploy date.

### 6. `public/llms.txt` (llmstxt.org format)
- H1 `FlySim`
- A blockquote one-line summary
- A short paragraph of key facts: free, browser, MIT, 5 aircraft, modes, multiplayer
- `## Docs` links: `/guide/`, README and CONTRIBUTING on GitHub
- `## Optional` link: the GitHub repo

### 7. Icons and images (new, in `public/`)
- `favicon.svg`: aircraft silhouette. Reuse the SVG path from `src/components/Hangar.tsx` (`aircraft-icon`), on a theme-colour rounded square.
- `favicon.ico` (32×32), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`:
  - Render `favicon.svg` in a scratch HTML page at each size.
  - Save with the chrome-devtools `take_screenshot` (`filePath`).
  - The `.ico` can be a PNG; modern browsers accept PNG-in-ICO.
- `og-image.jpg` (1200×630):
  - Make a scratch HTML card with `docs/main-menu.jpg` as a cover background, the title "FlySim" and the tagline "Free browser flight simulator".
  - Screenshot it at 1200×630.
  - Target under 300 kB.

### 8. `public/manifest.webmanifest`
- `name`, `short_name`, `description`
- `start_url: "/"`, `display: "fullscreen"`, `orientation: "landscape"`
- `background_color` and `theme_color`
- Icons 192, 512 and maskable 512
- No service worker: install metadata only, not offline play.

### 9. Guard test: `src/__tests__/seoContracts.test.ts`
Follows the `src/__tests__/configContracts.test.ts` pattern (node env, reads files). It asserts that:
- `index.html` has a description, canonical, `og:image` and `twitter:card`.
- Every `application/ld+json` block in `index.html` and `public/guide/index.html` passes `JSON.parse` and has `@context`.
- Every `FAQPage` question text also appears as visible text in the guide HTML.
- The sitemap URLs and the robots `Sitemap:` line use the same origin as the canonical.
- Every icon or image path referenced in `index.html` and the manifest exists in `public/`.

### 10. Docs
- `README.md`: add a "Play online" link to the live site near the top.
- `README.md`: fix the stale "share a room code" feature line. Rooms were replaced by one shared sky in PR #12.

## Out of scope
- **Custom domain:** this is the biggest authority gain, and it needs a purchase. When it happens, change the origin in 5 places: index.html canonical, og:url, og:image, robots, sitemap.
- **Off-site work:** itch.io listing, GitHub topics and description.
- **Server-side rendering or pre-rendering the React app:** not needed. The splash and `/guide/` cover crawlable content.
- **Vercel previews:** Vercel already sends `X-Robots-Tag: noindex` on preview deployments. Nothing to do.

## Verification
1. Run `npm run typecheck`, `npm run lint` and `npm test`. The new contract test must pass.
2. Run `npm run build`, then check that `dist/` contains:
   - `robots.txt`, `sitemap.xml`, `llms.txt`, `manifest.webmanifest`
   - `guide/index.html`
   - all the icons
3. Run `npm run preview` and check with curl:
   - `/`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/guide/` and `/favicon.svg` each return 200.
   - `curl -s /` shows the meta tags and splash text without JS.
4. In a browser:
   - The splash shows briefly, then the main menu replaces it.
   - The Guide button opens `/guide/`.
   - The console has no errors.
   - Gameplay starts normally.
5. Run a Lighthouse SEO audit on the preview for `/` and `/guide/`. Target: SEO 100.
6. After deploy, run these checks (they are external sites):
   - Google Rich Results Test and validator.schema.org on both URLs
   - opengraph.xyz for the share card
   - Google Search Console: submit the sitemap

## Files
- Modified: `index.html`, `src/components/MainMenu.tsx`, `README.md`
- New:
  - `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`, `public/manifest.webmanifest`
  - `public/guide/index.html`
  - `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png`
  - `public/icon-192.png`, `public/icon-512.png`, `public/icon-512-maskable.png`
  - `public/og-image.jpg`
  - `src/__tests__/seoContracts.test.ts`
- After the code changes: `graphify update .`
