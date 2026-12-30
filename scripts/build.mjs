// Builds the README images in ../assets from the texts below.
// Text is drawn as outlines, because GitHub shows README images without web fonts.
// Run: npm install && npm run build
import opentype from 'opentype.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'assets');
mkdirSync(out, { recursive: true });

const load = (pkg, file) => {
  const b = readFileSync(join(here, 'node_modules', '@fontsource', pkg, 'files', file));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = {
  sans: load('space-grotesk', 'space-grotesk-latin-400-normal.woff'),
  bold: load('space-grotesk', 'space-grotesk-latin-700-normal.woff'),
  mono: load('space-mono', 'space-mono-latin-400-normal.woff'),
  monob: load('space-mono', 'space-mono-latin-700-normal.woff'),
};

// The site's colours (me.balgaly.com), light and dark.
const THEMES = {
  light: { bg: '#e5e9f1', card: '#f6f8fb', line: '#c3cad8', text: '#14161c', mute: '#5b6273', pink: '#e11d74', pinkt: '#b8145c', amber: '#fbbf24', ambert: '#8a5a00', green: '#17784b' },
  dark: { bg: '#12141a', card: '#1a1d26', line: '#2e3442', text: '#e6e9f0', mute: '#8b93a5', pink: '#ff5aa0', pinkt: '#ff5aa0', amber: '#fbbf24', ambert: '#fbbf24', green: '#4ac58a' },
};
const TERM = { bg: '#12141a', line: '#262b37', text: '#d9dee8', mute: '#8b93a5', pink: '#ff5aa0', amber: '#fbbf24', green: '#4ac58a' };

const r = (n) => Math.round(n * 100) / 100;
// Each glyph is drawn once per image and reused, which keeps the files small.
let defs = new Map();
const fontKey = new Map();
const text = (font, s, x, y, size, fill, opts = {}) => {
  if (!fontKey.has(font)) fontKey.set(font, 'f' + fontKey.size);
  const ls = opts.ls || 0;
  let cx = x, o = `<g fill="${fill}">`;
  for (const ch of s) {
    if (ch !== ' ') {
      const id = fontKey.get(font) + 'g' + ch.codePointAt(0).toString(36);
      if (!defs.has(id)) defs.set(id, `<path id="${id}" d="${font.getPath(ch, 0, 0, 100).toPathData(1)}"/>`);
      o += `<use href="#${id}" transform="translate(${r(cx)} ${r(y)}) scale(${r(size / 100)})"/>`;
    }
    cx += font.getAdvanceWidth(ch, size) + ls;
  }
  return o + '</g>';
};
const width = (font, s, size) => font.getAdvanceWidth(s, size);
const wrap = (font, s, size, max) => {
  const lines = [];
  let cur = '';
  for (const w of s.split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (width(font, t, size) > max && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><defs>${[...defs.values()].join('')}</defs>${body}</svg>\n`;
const save = (name, s) => { writeFileSync(join(out, name), s); defs = new Map(); };

// ---------- banner ----------
function banner(c) {
  const W = 880, H = 280;
  let b = `<rect width="${W}" height="${H}" rx="14" fill="${c.bg}"/>`;
  // The strange loop: the page holds a smaller copy of itself, five levels down.
  let x = 560, y = 30, w = 290, h = 220;
  for (let i = 0; i < 6; i++) {
    const last = i === 5;
    b += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${r(Math.max(2, 10 * Math.pow(0.62, i)))}" fill="${last ? c.pink : c.card}" stroke="${c.line}" stroke-width="${r(Math.max(0.5, 1.2 * Math.pow(0.8, i)))}"/>`;
    if (!last) {
      const u = w / 290;
      b += `<rect x="${r(x + 16 * u)}" y="${r(y + 18 * u)}" width="${r(96 * u)}" height="${r(9 * u)}" rx="${r(2 * u)}" fill="${c.text}"/>`;
      b += `<rect x="${r(x + 16 * u)}" y="${r(y + 33 * u)}" width="${r(60 * u)}" height="${r(9 * u)}" rx="${r(2 * u)}" fill="${i % 2 ? c.amber : c.pink}"/>`;
      b += `<rect x="${r(x + 16 * u)}" y="${r(y + 52 * u)}" width="${r(74 * u)}" height="${r(4 * u)}" rx="${r(1 * u)}" fill="${c.line}"/>`;
    }
    const nw = w * 0.62, nh = h * 0.62;
    x = x + w - nw - 14 * (w / 290); y = y + h - nh - 14 * (w / 290); w = nw; h = nh;
  }
  b += text(F.bold, 'I am a', 40, 96, 62, c.text, { ls: -2 });
  b += text(F.bold, 'strange loop.', 40, 156, 62, c.pink, { ls: -2 });
  b += text(F.sans, 'Snir Balgaly. AI builder and maintainer.', 40, 198, 18, c.text);
  b += text(F.sans, 'By day, DevOps at Palo Alto Networks.', 40, 222, 18, c.text);
  b += text(F.mono, '\u2014 on my way to become obsolete', 40, 254, 13, c.mute);
  return svg(W, H, 'I am a strange loop. Snir Balgaly. AI builder and maintainer. By day, DevOps at Palo Alto Networks. On my way to become obsolete.', b);
}

// ---------- project cards ----------
const CARDS = [
  { id: 'knesset', name: 'knesset.live', stage: 'live since Nov 2026', tone: 'green', summary: "Israel's parliament as a live dashboard, in Hebrew, from official data only. Its law book is a git repository where every bill is a pull request.", fact: '1,088 laws as files, votes as status checks' },
  { id: 'bobo', name: 'bobo', stage: 'launching', tone: 'amber', summary: 'Your bots can talk. You decide what they say. A self-hosted hub for anyone running two or more AI agents.', fact: "anything your rules don't list is blocked" },
  { id: 'lobby', name: 'lobby', stage: 'pilot since 19 Dec 2026', tone: 'amber', summary: 'A WhatsApp bot for apartment buildings. Residents report a problem. It reaches the building committee and whoever fixes things.', fact: 'one bot number, private messages only' },
  { id: 'kesher', name: 'kesher', stage: 'built, not yet run', tone: 'mute', summary: 'A shared WhatsApp inbox for small Israeli teams. The business keeps working on WhatsApp the way it already does.', fact: 'a message goes out only when a person presses send' },
  { id: 'muse', name: 'Muse in Hebrew', stage: 'live since Dec 2026', tone: 'green', summary: 'An X account and a Hebrew site that teach non-technical Israelis to work with an AI assistant, by showing what I use mine for.', fact: 'paid boosts were tested. They did not work.' },
  { id: 'group-bots', name: 'the group bots', stage: 'live since Oct 2026', tone: 'green', summary: 'Two bots in two WhatsApp groups of friends. One fact-checks links and claims, with sources, and is rude about it.', fact: 'each answers only in its own group' },
  { id: 'site', name: 'me.balgaly.com', stage: 'live since 27 Dec 2026', tone: 'green', summary: 'The previous version was last updated in June. That is why this one updates itself.', fact: 'an agent prepares a change, I approve it' },
];
function card(k, c) {
  const W = 436, H = 190;
  const tone = { green: c.green, amber: c.ambert, mute: c.mute }[k.tone];
  let b = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${c.card}" stroke="${c.line}"/>`;
  b += text(F.bold, k.name, 22, 46, 27, c.text, { ls: -0.8 });
  const sw = width(F.mono, k.stage, 11);
  b += `<rect x="${r(W - 22 - sw - 24)}" y="26" width="${r(sw + 24)}" height="24" rx="12" fill="none" stroke="${tone}"/>`;
  b += `<circle cx="${r(W - 22 - sw - 13)}" cy="38" r="3" fill="${tone}"/>`;
  b += text(F.mono, k.stage, W - 22 - sw - 5, 42, 11, tone);
  wrap(F.sans, k.summary, 14.5, W - 44).slice(0, 3).forEach((l, i) => { b += text(F.sans, l, 22, 80 + i * 21, 14.5, c.text); });
  b += `<rect x="22" y="148" width="3" height="20" fill="${c.pink}"/>`;
  b += text(F.mono, k.fact, 34, 162, 11.5, c.mute);
  return svg(W, H, `${k.name}, ${k.stage}. ${k.summary}`, b);
}

// ---------- merged elsewhere, as a terminal sheet ----------
const MERGED = [
  ['Jul 2026', 'StackStorm/st2', '#6375', 'Fixed st2client help crashing on mixed parameter positions.'],
  ['Jun 2026', 'charm-and-friends/charm-in-the-wild', '#94', 'Landed fifty in the Lip Gloss showcase.'],
  ['Jun 2026', 'open-feature/python-sdk', '#593', 'E2E Behave steps proving context-merge precedence.'],
  ['Apr 2026', 'databrickslabs/dqx', '#1115', 'Added the PEP 561 py.typed marker so mypy sees the types.'],
  ['Apr 2026', 'skills-il/mcps', '#2', 'Rebuilt the TASE MCP against the live Data Hub API.'],
  ['Apr 2026', 'pixel-agents-hq/pixel-agents', '#221', 'autoShowPanel and autoSpawnAgent startup settings.'],
  ['Apr 2026', 'pgmpy/pgmpy', '#3303', 'Made GES phases deterministic across PYTHONHASHSEED.'],
];
function merged() {
  const c = TERM, W = 880, row = 46, top = 78, H = top + MERGED.length * row + 14;
  let b = `<rect width="${W}" height="${H}" rx="14" fill="${c.bg}"/>`;
  b += `<circle cx="26" cy="24" r="5" fill="${c.pink}"/><circle cx="44" cy="24" r="5" fill="${c.amber}"/><circle cx="62" cy="24" r="5" fill="${c.green}"/>`;
  b += `<rect x="0" y="44" width="${W}" height="1" fill="${c.line}"/>`;
  b += text(F.mono, 'merged into other people\u2019s repos', 88, 28, 12, c.mute);
  const cnt = `${MERGED.length} merged`;
  b += text(F.monob, cnt, W - 24 - width(F.monob, cnt, 12), 28, 12, c.green);
  MERGED.forEach((m, i) => {
    const y = top + i * row;
    b += text(F.mono, m[0], 24, y, 12, c.mute);
    b += text(F.monob, m[1], 110, y, 13, c.text);
    b += text(F.monob, m[2], 110 + width(F.monob, m[1], 13) + 6, y, 13, c.pink);
    b += text(F.mono, m[3], 110, y + 19, 12, c.mute);
    b += text(F.monob, 'merged', W - 24 - width(F.monob, 'merged', 11), y, 11, c.green);
  });
  return svg(W, H, 'Seven pull requests merged into other people\u2019s repositories: ' + MERGED.map((m) => m[1] + m[2]).join(', '), b);
}

for (const [t, c] of Object.entries(THEMES)) {
  save(`banner-${t}.svg`, banner(c));
  for (const k of CARDS) save(`card-${k.id}-${t}.svg`, card(k, c));
}
save('merged.svg', merged());
console.log('built', out);
