import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import guideHtml from '../../public/guide/index.html?raw'
import robotsTxt from '../../public/robots.txt?raw'
import sitemapXml from '../../public/sitemap.xml?raw'
import llmsTxt from '../../public/llms.txt?raw'
import manifestRaw from '../../public/manifest.webmanifest?raw'

/**
 * Guards the search / AI-discoverability surface: metadata in index.html, the static
 * pilot guide, robots, sitemap, llms.txt and the manifest. See docs/plan/discoverability.md.
 */

// Keys are the files that exist under public/ (the loaders are never called).
const PUBLIC_FILES = new Set(
  Object.keys(import.meta.glob('../../public/**/*')).map((k) => k.replace('../../public', '')),
)

function attr(html: string, selector: RegExp): string | undefined {
  return html.match(selector)?.[1]
}

function jsonLdBlocks(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  )
}

function visibleText(html: string): string {
  return html
    .replace(/<head>[\s\S]*?<\/head>/, ' ')
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
}

interface Node {
  '@type'?: string | string[]
  [k: string]: unknown
}

function graphNodes(html: string): Node[] {
  return jsonLdBlocks(html).flatMap((b) => ((b as { '@graph'?: Node[] })['@graph'] ?? [b]) as Node[])
}

const CANONICAL = attr(indexHtml, /<link rel="canonical" href="([^"]+)"/)
const ORIGIN = CANONICAL ? new URL(CANONICAL).origin : ''

describe('index.html metadata', () => {
  it('has the core SEO and social tags', () => {
    expect(attr(indexHtml, /<title>([^<]+)<\/title>/)?.length).toBeLessThanOrEqual(60)
    expect(attr(indexHtml, /<meta\s+name="description"\s+content="([^"]+)"/)?.length).toBeGreaterThan(70)
    expect(CANONICAL).toMatch(/^https:\/\/[^/]+\/$/)
    expect(attr(indexHtml, /<meta property="og:image" content="([^"]+)"/)).toBe(`${ORIGIN}/og-image.jpg`)
    expect(attr(indexHtml, /<meta name="twitter:card" content="([^"]+)"/)).toBe('summary_large_image')
  })

  it('has crawlable text inside #root before the game loads', () => {
    expect(indexHtml).toMatch(/<div id="root">[\s\S]*<h1>FlySim<\/h1>[\s\S]*<\/div>/)
    expect(indexHtml).toContain('href="/guide/"')
  })

  it('describes the game with VideoGame structured data', () => {
    const game = graphNodes(indexHtml).find((n) => [n['@type']].flat().includes('VideoGame'))
    expect(game).toBeDefined()
    expect(game?.url).toBe(CANONICAL)
  })
})

describe('structured data', () => {
  it.each([
    ['index.html', indexHtml],
    ['guide', guideHtml],
  ])('every JSON-LD block in %s parses and has a schema.org context', (_name, html) => {
    const blocks = jsonLdBlocks(html)
    expect(blocks.length).toBeGreaterThan(0)
    for (const b of blocks) expect((b as { '@context'?: string })['@context']).toBe('https://schema.org')
  })

  it('FAQ questions and answers in the guide are also visible on the page', () => {
    const faq = graphNodes(guideHtml).find((n) => n['@type'] === 'FAQPage')
    const items = (faq?.mainEntity ?? []) as { name: string; acceptedAnswer: { text: string } }[]
    expect(items.length).toBeGreaterThanOrEqual(5)
    const text = visibleText(guideHtml)
    for (const q of items) {
      expect(text, q.name).toContain(q.name)
      expect(text, q.name).toContain(q.acceptedAnswer.text)
    }
  })
})

describe('crawler files', () => {
  it('robots.txt allows crawling and points at the sitemap on the canonical origin', () => {
    expect(robotsTxt).toMatch(/User-agent: \*\s+Allow: \//)
    expect(robotsTxt).not.toMatch(/Disallow: \/\s*$/m)
    expect(robotsTxt).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`)
  })

  it('sitemap lists the home page and the guide on the canonical origin', () => {
    const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    expect(locs).toEqual([`${ORIGIN}/`, `${ORIGIN}/guide/`])
    expect(attr(guideHtml, /<link rel="canonical" href="([^"]+)"/)).toBe(`${ORIGIN}/guide/`)
  })

  it('llms.txt has a title, a summary and links on the canonical origin', () => {
    expect(llmsTxt).toMatch(/^# FlySim\r?\n\r?\n> /) // checkouts may use CRLF (core.autocrlf)
    expect(llmsTxt).toContain(`${ORIGIN}/guide/`)
  })
})

describe('referenced assets exist in public/', () => {
  const manifest = JSON.parse(manifestRaw) as { icons: { src: string }[] }
  const fromHtml = [indexHtml, guideHtml].flatMap((h) =>
    [...h.matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)" href="([^"]+)"/g)].map((m) => m[1]),
  )
  const paths = [...new Set([...fromHtml, ...manifest.icons.map((i) => i.src), '/og-image.jpg'])]

  it.each(paths)('%s', (p) => {
    expect(PUBLIC_FILES.has(p)).toBe(true)
  })
})
