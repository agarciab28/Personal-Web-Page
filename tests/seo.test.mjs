import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const TITLE = 'Alejandro García, frontend developer with Vue and TypeScript'
const DESC =
  'Frontend developer based in Monterrey, Mexico. Building web interfaces with Vue and TypeScript, with a focus on performance and maintainability.'
const count = (s, re) => (s.match(re) || []).length

const html = read('../index.html')
const main = read('../src/main.ts')
const built = existsSync(new URL('../dist/index.html', import.meta.url)) ? read('../dist/index.html') : null

function checkHead(doc) {
  const titles = doc.match(/<title>([^<]*)<\/title>/g) || []
  assert.equal(titles.length, 1)
  assert.equal(titles[0], `<title>${TITLE}</title>`)
  assert.equal(count(doc, /<meta name="description"/g), 1)
  assert.ok(doc.includes(`<meta name="description" content="${DESC}">`))
  assert.equal(count(doc, /<link rel="canonical"/g), 1)
  assert.match(doc, /<link rel="canonical" href="https:\/\/alexgar\.tech\/">/)
}

test('source head has exact title, description and single canonical', () => checkHead(html))

test('built head has exact title, description and single canonical', { skip: !built }, () => checkHead(built))

test('visible H1 and analytics are preserved', () => {
  assert.match(html, /<h1 id="hero-title"><span class="ln"><span>Clear<\/span><\/span> <span class="ln"><span>interfaces\.<\/span><\/span> <span class="ln"><span>Thoughtful<\/span><\/span> <span class="ln"><span>code\.<\/span><\/span><\/h1>/)
  assert.match(html, /analytics\.alexgar\.tech\/script\.js/)
  assert.match(html, /favicon\.ico/)
})

test('main.ts does not mutate document.title', () => {
  assert.doesNotMatch(main, /document\.title|<title|querySelector\(['"]title/)
})

test('robots.txt is plain text with sitemap', () => {
  assert.equal(read('../public/robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://alexgar.tech/sitemap.xml\n')
})

test('sitemap.xml lists only the home page', () => {
  const xml = read('../public/sitemap.xml')
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
  assert.deepEqual(xml.match(/<loc>[^<]*<\/loc>/g), ['<loc>https://alexgar.tech/</loc>'])
  assert.doesNotMatch(xml, /lastmod|#/)
})

test('404.html is English, noindex, links home, not canonicalized', () => {
  const page = read('../public/404.html')
  assert.match(page, /<html lang="en"/)
  assert.match(page, /<meta name="robots" content="noindex">/)
  assert.match(page, /<a href="\/">/)
  assert.doesNotMatch(page, /rel="canonical"/)
  assert.doesNotMatch(page, /Firebase/)
})

test('build artifacts include robots, sitemap and 404', { skip: !built }, () => {
  for (const f of ['robots.txt', 'sitemap.xml', '404.html']) {
    assert.ok(existsSync(new URL(`../dist/${f}`, import.meta.url)), f)
    assert.equal(read(`../dist/${f}`), read(`../public/${f}`), `${f} must match the source`)
  }
})

const OG_IMAGE = 'https://alexgar.tech/img/og-image.png'
function checkShare(doc) {
  const head = doc.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? ''
  const meta = (k) => {
    const attr = k.startsWith('og:') ? 'property' : 'name'
    const found = [...head.matchAll(/<meta (property|name)="([^"]+)" content="([^"]*)">/g)].filter((m) => m[2] === k)
    assert.equal(found.length, 1, k)
    assert.equal(found[0][1], attr, `${k} must use ${attr}`)
    return found[0][3]
  }
  const want = {
    'og:type': 'website', 'og:site_name': 'Alejandro García', 'og:locale': 'en_US', 'og:title': TITLE, 'og:description': DESC,
    'og:url': 'https://alexgar.tech/', 'og:image': OG_IMAGE, 'og:image:width': '1200', 'og:image:height': '630', 'og:image:type': 'image/png',
    'twitter:card': 'summary_large_image', 'twitter:title': TITLE, 'twitter:description': DESC, 'twitter:image': OG_IMAGE,
  }
  for (const [k, v] of Object.entries(want)) assert.equal(meta(k), v, k)
  assert.ok(meta('og:image:alt').length > 20)
  assert.equal(meta('twitter:image:alt'), meta('og:image:alt'))
}

test('source head has the share preview tags', () => checkShare(html))

test('built head has the share preview tags', { skip: !built }, () => checkShare(built))

test('share image is a 1200x630 PNG under 300 kB', () => {
  const png = readFileSync(new URL('../public/img/og-image.png', import.meta.url))
  assert.equal(png.toString('latin1', 1, 4), 'PNG')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
  assert.ok(png.length < 300_000, `${png.length} bytes`)
})

test('build artifacts include the share image', { skip: !built }, () => {
  assert.ok(existsSync(new URL('../dist/img/og-image.png', import.meta.url)))
})
