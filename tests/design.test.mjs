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

// Declaraciones de un selector exacto: las reglas base, o las de los bloques @media con esa condición.
const blocks = [...css.matchAll(/@media\s*\(([^)]*)\)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)];
const base = blocks.reduce((s, m) => s.replace(m[0], ''), css);
const decls = (selector, media) => {
  const source = media ? blocks.filter((m) => m[1] === media).map((m) => m[2]).join('\n') : base;
  return [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim() === selector)
    .map((m) => m[2]).join(';');
};
const value = (selector, prop, media) =>
  decls(selector, media).split(';').filter((d) => d.startsWith(`${prop}:`)).at(-1)?.slice(prop.length + 1);

test('espaciado de los títulos: base y desde 1000px', () => {
  for (const sel of ['h1', '.bridge h2', '.contact-hub .heading']) {
    assert.equal(value(sel, 'letter-spacing'), '-.01em', sel);
    assert.equal(value(sel, 'letter-spacing', 'min-width:1000px'), '-.02em', `${sel} desde 1000px`);
  }
  assert.equal(value('.tech-head h2', 'letter-spacing'), '-.01em');
  for (const sel of ['.panel h3', '.names', '.contact-hub .net__name']) {
    assert.ok(decls(sel), sel);
    assert.equal(value(sel, 'letter-spacing'), undefined, sel);
  }
});

test('etiquetas a 14px y texto apagado sin opacidad añadida', () => {
  for (const sel of ['.find-me__label', '.contact-hub .email__label', '.contact-hub .directory__head', '.contact-hub .also'])
    assert.equal(value(sel, 'font-size'), '.875rem', sel);
  assert.match(value('.tab', 'font-size'), /^clamp\(\.875rem,/);
  assert.ok(decls('.contact-hub .net__handle'));
  assert.equal(value('.contact-hub .net__handle', 'opacity'), undefined);
  assert.equal(value('.contact-hub .signature span:last-child', 'opacity'), undefined);
});

test('el enlace del trabajo tiene foco oscuro sobre la franja', () => {
  assert.match(value('.work a:focus-visible', 'outline'), /var\(--dark\)/);
});
