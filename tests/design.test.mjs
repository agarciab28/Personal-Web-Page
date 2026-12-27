import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const html = read('../index.html');
const css = read('../src/assets/css/main.css');
const js = read('../src/main.ts');

test('conserva el titular aprobado del diseño editorial', () => {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const text = h1.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(text, 'Clear interfaces. Thoughtful code.');
});

test('una sola palabra destacada, fuera del h1', () => {
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  assert.doesNotMatch(h1, /<em\b/);
  assert.equal((html.match(/<em\b/g) ?? []).length, 1);
  assert.doesNotMatch(css, /h1 em\b/);
});

test('no existe interfaz de pausa ni código muerto asociado', () => {
  assert.doesNotMatch(html, /Pausar animaci|Reanudar animaci|id="motion"|aria-pressed/i);
  assert.doesNotMatch(css, /\.motion\b|\.paused\b/);
  assert.doesNotMatch(js, /paused|getElementById\('motion'\)|Pausar/);
});

test('conserva los destinos públicos exactos', () => {
  for (const href of [
    'https://github.com/agarciab28',
    'https://www.linkedin.com/in/Alejandro-garcia-9b37ab142/',
    'https://x.com/agarciab28',
    'https://www.instagram.com/agarciab28',
    'mailto:agarciab28@gmail.com',
  ]) {
    assert.ok(html.includes(`href="${href}"`), href);
  }
});

test('idioma, favicons y módulo principal', () => {
  assert.match(html, /<html[^>]*\blang="en"/);
  assert.match(html, /rel="icon"[^>]*href="\/img\/favicon\/favicon\.ico"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*href="\/img\/favicon\/apple-touch-icon\.png"/);
  assert.match(html, /<script type="module" src="\/src\/main\.ts"><\/script>/);
});

test('sin marcas internas, de revisión, flechas ni verde', () => {
  assert.doesNotMatch(html, /Propuesta para revisi|No publicada/i);
  assert.doesNotMatch(css, /\.review\b/);
  assert.doesNotMatch(html, /Obsidian|Raspberry/i);
  assert.doesNotMatch(html, /[→←↗↑↓➜➔]/);
  assert.doesNotMatch(css, /#(?:0f0|00ff00)\b|\bgreen\b/i);
});

test('pestañas: cuatro tab con tabpanel relacionado', () => {
  const tabs = [...html.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map((m) => m[0]);
  assert.equal(tabs.length, 4);
  for (const tag of tabs) {
    const controls = tag.match(/aria-controls="([^"]+)"/)?.[1];
    const id = tag.match(/\sid="([^"]+)"/)?.[1];
    assert.ok(controls && id);
    const panel = html.match(new RegExp(`<section[^>]*id="${controls}"[^>]*>`))?.[0] ?? '';
    assert.match(panel, /role="tabpanel"/);
    assert.ok(panel.includes(`aria-labelledby="${id}"`));
  }
  assert.equal(tabs.filter((t) => t.includes('aria-selected="true"')).length, 1);
});

test('respeta prefers-reduced-motion sin animaciones infinitas', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(css, /infinite/);
  assert.match(js, /cancelAnimationFrame/);
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('los recursos referenciados existen', () => {
  assert.ok(existsSync(new URL('../src/assets/fonts/Poppins/Poppins-Regular.ttf', import.meta.url)));
  assert.ok(existsSync(new URL('../src/assets/fonts/OpenSans/OpenSans-Regular.ttf', import.meta.url)));
  assert.ok(existsSync(new URL('../src/assets/img/portrait.png', import.meta.url)), 'portrait.png');
  assert.ok(existsSync(new URL('../public/img/favicon/favicon.ico', import.meta.url)) || existsSync(new URL('../img/favicon/favicon.ico', import.meta.url)));
});

test('muestra un trabajo propio dentro de la franja, con alt y enlace al repo', () => {
  const bridge = html.match(/<section class="bridge"[\s\S]*?<\/section>/)?.[0] ?? '';
  const work = bridge.match(/<\/h2>\s*(<figure class="work"[\s\S]*?<\/figure>)\s*<p\b/)?.[1] ?? '';
  assert.match(work, /<img src="\/src\/assets\/img\/kindle-sudoku\.png"[^>]*\balt="[^"]{20,}"/);
  assert.match(work, /<figcaption><a href="https:\/\/github\.com\/agarciab28\/kindle-sudoku">/);
  assert.ok(existsSync(new URL('../src/assets/img/kindle-sudoku.png', import.meta.url)));
});

test('frases en lugar de datos separados por puntos medios', () => {
  assert.doesNotMatch(html, /·|&middot;|&#183;/);
  for (const t of [
    "I'm Alejandro García, a frontend developer in Monterrey, Mexico.",
    'I think in components, design tokens and responsive design.',
    'I look at initial load, rendering and web semantics.',
    'I practice with services, networking and backups.',
    'I use it for integrations, CI/CD and AI tools.',
    'Alejandro García is based in Monterrey, Mexico.',
  ]) assert.ok(html.includes(t), t);
  for (const sel of ['identity', 'concepts']) {
    const rule = css.match(new RegExp(`\\.${sel}\\{[^}]*\\}`))?.[0] ?? '';
    assert.match(rule, /font-size:16px/);
    assert.doesNotMatch(rule, /text-transform|letter-spacing/);
  }
});

test('paleta: sin violetas antiguos', () => {
  const old = /#(?:100c17|bd94f8|9862e2|573575|3f2d52|7a55a3|0d0716|b58ae7|d6bcfb|1a1225|1a1424|f3edf9|c0b1d1|d6cbe2)\b|rgba\(192, ?177, ?209|--purple/i;
  for (const p of ['../src/assets/css/main.css', '../index.html', '../public/img/favicon/favicon.svg', '../public/img/favicon/site.webmanifest'])
    assert.doesNotMatch(read(p), old, p);
  assert.match(css, /--accent:#f7df1e;--band:#f7df1e;--plane:#f7df1e/);
});
