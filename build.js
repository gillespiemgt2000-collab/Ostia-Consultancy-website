// Tiny static blog builder: posts/*.md -> dist/ (no dependencies)
const fs = require('fs');
const path = require('path');

// ---- EDIT THESE ----
const SITE = {
  name: 'My Blog',
  description: 'Articles and notes.',
};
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

function parsePost(file) {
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
    html: md(body),
  };
}

const fmtDate = d => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

const layout = ({ title, description, content, depth = 0 }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description || SITE.description)}">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="site-header"><a href="/" class="brand">${esc(SITE.name)}</a></header>
<main>
${content}
</main>
<footer class="site-footer">&copy; ${new Date().getFullYear()} ${esc(SITE.name)}</footer>
</body>
</html>
`;

const DIST = path.join(__dirname, 'dist');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const posts = fs.readdirSync(path.join(__dirname, 'posts'))
  .filter(f => f.endsWith('.md'))
  .map(f => parsePost(path.join(__dirname, 'posts', f)))
  .filter(p => !p.draft)
  .sort((a, b) => (a.date < b.date ? 1 : -1));

for (const p of posts) {
  const dir = path.join(DIST, 'posts', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  const content = `<article>
<h1>${esc(p.title)}</h1>
${p.date ? `<p class="meta">${fmtDate(p.date)}</p>` : ''}
${p.html}
</article>
<p><a href="/">&larr; All articles</a></p>`;
  fs.writeFileSync(path.join(dir, 'index.html'), layout({ title: `${p.title} | ${SITE.name}`, description: p.description, content }));
}

const list = posts.map(p => `<li>
<a href="/posts/${p.slug}/">${esc(p.title)}</a>
${p.date ? `<span class="meta">${fmtDate(p.date)}</span>` : ''}
${p.description ? `<p>${esc(p.description)}</p>` : ''}
</li>`).join('\n');
fs.writeFileSync(path.join(DIST, 'index.html'), layout({
  title: SITE.name,
  description: SITE.description,
  content: `<h1>${esc(SITE.name)}</h1>\n<p class="lead">${esc(SITE.description)}</p>\n<ul class="post-list">\n${list}\n</ul>`,
}));

fs.writeFileSync(path.join(DIST, '404.html'), layout({
  title: `Not found | ${SITE.name}`,
  content: '<h1>Page not found</h1><p><a href="/">Back to the home page</a></p>',
}));

fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(DIST, 'style.css'));

const staticDir = path.join(__dirname, 'static');
if (fs.existsSync(staticDir)) fs.cpSync(staticDir, DIST, { recursive: true });

console.log(`Built ${posts.length} post(s) into dist/`);
