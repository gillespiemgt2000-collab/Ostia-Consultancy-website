// Small static website builder (no dependencies)
//   pages/*.md  -> website pages   (pages/index.md is the home page)
//   news/*.md   -> News items     (listed at /news/)
//   articles/*.md -> Articles      (listed at /articles/)
const fs = require('fs');
const path = require('path');

// ---- EDIT THESE ----
const SITE = {
  name: 'Ostia Consultancy',
  description: 'Practical consulting for growing businesses.',
  email: 'hello@ostiaconsultancy.com',
};
const NAV = [
  ['Home', '/'],
  ['About', '/about/'],
  ['Services', '/services/'],
  ['News', '/news/'],
  ['Articles', '/articles/'],
  ['Contact', '/contact/'],
];
// Each section is a folder of Markdown files with its own list page
const SECTIONS = [
  { dir: 'news', title: 'News' },
  { dir: 'articles', title: 'Articles' },
];
// --------------------

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

function md(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const BLOCK = /^(#{1,6}\s|[-*]\s|\d+\.\s|>\s?|```)/;
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (l.startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
    } else if ((m = l.match(/^(#{1,6})\s+(.*)/))) {
      out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);
      i++;
    } else if (/^[-*]\s+/.test(l)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i]))
        items.push('<li>' + inline(lines[i++].replace(/^[-*]\s+/, '')) + '</li>');
      out.push('<ul>' + items.join('') + '</ul>');
    } else if (/^\d+\.\s+/.test(l)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i]))
        items.push('<li>' + inline(lines[i++].replace(/^\d+\.\s+/, '')) + '</li>');
      out.push('<ol>' + items.join('') + '</ol>');
    } else if (/^>\s?/.test(l)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      out.push('<blockquote>' + inline(q.join(' ')) + '</blockquote>');
    } else if (!l.trim()) {
      i++;
    } else {
      const p = [];
      while (i < lines.length && lines[i].trim() && !BLOCK.test(lines[i])) p.push(lines[i++]);
      if (!p.length) p.push(lines[i++]);
      out.push('<p>' + inline(p.join(' ')) + '</p>');
    }
  }
  return out.join('\n');
}

function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  const meta = {};
  let body = raw;
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    body = raw.slice(m[0].length);
    m[1].split('\n').forEach(line => {
      const k = line.match(/^(\w+):\s*(.*)$/);
      if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, '');
    });
  }
  const slug = path.basename(file, '.md');
  return {
    slug,
    title: meta.title || slug,
    date: meta.date || '',
    description: meta.description || '',
    draft: meta.draft === 'true',
    html: md(body.replace(/\{\{email\}\}/g, SITE.email)),
  };
}

const fmtDate = d => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

const layout = ({ title, description, content, active = '' }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description || SITE.description)}">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="site-header">
  <a href="/" class="brand">${esc(SITE.name)}</a>
  <nav>${NAV.map(([label, href]) => `<a href="${href}"${href === active ? ' class="active"' : ''}>${esc(label)}</a>`).join('')}</nav>
</header>
<main>
${content}
</main>
<footer class="site-footer">&copy; ${new Date().getFullYear()} ${esc(SITE.name)} &middot; <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></footer>
</body>
</html>
`;

const write = (rel, html) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
};

const DIST = path.join(__dirname, 'dist');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const readDir = d => fs.existsSync(path.join(__dirname, d))
  ? fs.readdirSync(path.join(__dirname, d)).filter(f => f.endsWith('.md')).map(f => parseFile(path.join(__dirname, d, f)))
  : [];

const sections = SECTIONS.map(sec => ({
  ...sec,
  items: readDir(sec.dir).filter(p => !p.draft).sort((a, b) => (a.date < b.date ? 1 : -1)),
}));
const pages = readDir('pages').filter(p => !p.draft);

const itemList = (sec, list) => `<ul class="post-list">\n${list.map(p => `<li>
<a href="/${sec.dir}/${p.slug}/">${esc(p.title)}</a>
${p.date ? `<span class="meta">${fmtDate(p.date)}</span>` : ''}
${p.description ? `<p>${esc(p.description)}</p>` : ''}
</li>`).join('\n')}\n</ul>`;

// Section item pages and list pages
for (const sec of sections) {
  for (const p of sec.items) {
    write(`${sec.dir}/${p.slug}/index.html`, layout({
      title: `${p.title} | ${SITE.name}`,
      description: p.description,
      active: `/${sec.dir}/`,
      content: `<article>
<h1>${esc(p.title)}</h1>
${p.date ? `<p class="meta">${fmtDate(p.date)}</p>` : ''}
${p.html}
</article>
<p><a href="/${sec.dir}/">&larr; All ${esc(sec.title.toLowerCase())}</a></p>`,
    }));
  }
  write(`${sec.dir}/index.html`, layout({
    title: `${sec.title} | ${SITE.name}`,
    description: sec.title,
    active: `/${sec.dir}/`,
    content: `<h1>${esc(sec.title)}</h1>\n${sec.items.length ? itemList(sec, sec.items) : '<p>Nothing here yet.</p>'}`,
  }));
}

// Pages (pages/index.md = home)
for (const p of pages) {
  const isHome = p.slug === 'index';
  const href = isHome ? '/' : `/${p.slug}/`;
  let content = `<h1>${esc(p.title)}</h1>\n${p.html}`;
  if (isHome) {
    for (const sec of sections) {
      if (!sec.items.length) continue;
      content += `\n<h2>Latest ${esc(sec.title.toLowerCase())}</h2>\n${itemList(sec, sec.items.slice(0, 3))}\n<p><a href="/${sec.dir}/">All ${esc(sec.title.toLowerCase())} &rarr;</a></p>`;
    }
  }
  write(isHome ? 'index.html' : `${p.slug}/index.html`, layout({
    title: isHome ? `${SITE.name} | ${SITE.description}` : `${p.title} | ${SITE.name}`,
    description: p.description,
    active: href,
    content,
  }));
}

if (!pages.some(p => p.slug === 'index')) {
  write('index.html', layout({ title: SITE.name, description: SITE.description, active: '/', content: `<h1>${esc(SITE.name)}</h1><p>${esc(SITE.description)}</p>` }));
}

write('404.html', layout({
  title: `Not found | ${SITE.name}`,
  content: '<h1>Page not found</h1><p><a href="/">Back to the home page</a></p>',
}));

fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(DIST, 'style.css'));
const staticDir = path.join(__dirname, 'static');
if (fs.existsSync(staticDir)) fs.cpSync(staticDir, DIST, { recursive: true });

console.log(`Built ${pages.length} page(s) and ${sections.map(x => x.items.length + ' ' + x.dir).join(', ')} into dist/`);
