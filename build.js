// Ostia website builder (no dependencies).
//
//   public/      your website pages and assets, copied to the live site as they are
//   news/*.md    News items      -> /news/<name>.html   (listed on /news.html)
//   articles/*.md Articles       -> /articles/<name>.html (listed on /articles.html)
//   template.html  the shared page layout (header, footer, scripts)
//
// Run `node build.js` to build into dist/. Cloudflare does this on every push.

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');

// ---- EDIT THESE ----------------------------------------------------------
const SITE_NAME = 'Ostia Consultancy';
const LINKEDIN = 'https://www.linkedin.com/company/147077246/';

// The menu. Edit it here and it updates on every page (header and footer).
const NAV = [
  ['Home', '/'],
  ['Offerings', '/offerings.html'],
  ['Our story', '/our-story.html'],
  ['News', '/news.html'],
  ['Articles', '/articles.html'],
  ['Contact us', '/contact.html'],
];

const SECTIONS = [
  {
    dir: 'news', label: 'News', page: 'news.html', title: 'News',
    intro: 'Updates and announcements from Ostia.',
    empty: 'Our first news is on the way. Follow us on LinkedIn to see it first.',
    all: 'All news',
  },
  {
    dir: 'articles', label: 'Article', page: 'articles.html', title: 'Articles',
    intro: 'Insight and analysis on doing business in African markets.',
    empty: 'Our first articles are on the way. Follow us on LinkedIn to see them first.',
    all: 'All articles',
  },
];

const HOME_LATEST_HEADING = 'Latest from Ostia';
const HOME_LATEST_COUNT = 3;
// --------------------------------------------------------------------------

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = s => esc(s).replace(/"/g, '&quot;');
const cssUrl = s => String(s).replace(/'/g, '%27').replace(/"/g, '%22');

// ---------- Markdown -> HTML ----------
function inline(s) {
  const codes = [];
  s = esc(s).replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) =>
    /^https?:/.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : `<a href="${u}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[i]}</code>`);
  return s;
}

function md(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const BLOCK = /^(#{1,6}\s|[-*]\s|\d+\.\s|>\s?|```|<)/;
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
    } else if (l.startsWith('<')) {            // raw HTML block (e.g. a video embed)
      const raw = [];
      while (i < lines.length && lines[i].trim()) raw.push(lines[i++]);
      out.push(raw.join('\n'));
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

// ---------- Reading content ----------
function parseFile(file, sec) {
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
    sec, slug,
    url: `/${sec.dir}/${slug}.html`,
    title: meta.title || slug,
    date: meta.date || '',
    description: meta.description || '',
    image: meta.image || '',
    draft: meta.draft === 'true',
    html: md(body),
  };
}

const fmtDate = d => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

// ---------- Shared pieces ----------
const navLinks = (current, indent) =>
  NAV.map(([label, href]) =>
    `${indent}<a href="${href}"${href === current ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('\n');

const headerNav = current => `<nav class="nav" id="main-nav" aria-label="Main">\n${navLinks(current, '        ')}\n      </nav>`;
const footerNav = () => `<nav aria-label="Footer">\n${navLinks(null, '          ')}\n        </nav>`;

function applyNav(html, current) {
  return html
    .replace(/<nav class="nav" id="main-nav" aria-label="Main">[\s\S]*?<\/nav>/, () => headerNav(current))
    .replace(/<nav aria-label="Footer">[\s\S]*?<\/nav>/, () => footerNav());
}

const template = fs.readFileSync(path.join(ROOT, 'template.html'), 'utf8');
function renderPage({ title, description, main, current }) {
  let html = template
    .split('{{TITLE}}').join(esc(title))
    .split('{{DESCRIPTION}}').join(attr(description))
    .split('{{MAIN}}').join(main);
  return applyNav(html, current);
}

const followBlock = `    <section class="block follow">
      <div class="wrap">
        <h2>Follow Ostia on LinkedIn</h2>
        <p class="intro">Get our latest updates, deals and market insight in your feed.</p>
        <a class="btn" href="${LINKEDIN}" target="_blank" rel="noopener">Follow us on LinkedIn</a>
      </div>
    </section>
`;

const card = p => `          <article class="news-item">
            ${p.image ? `<a class="photo" href="${p.url}" style="background-image:url('${cssUrl(p.image)}')" aria-label="${attr(p.title)}"></a>` : ''}
            <time datetime="${attr(p.date)}">${esc(p.sec.label)}${p.date ? ' &middot; ' + fmtDate(p.date) : ''}</time>
            <h3><a href="${p.url}">${esc(p.title)}</a></h3>
            ${p.description ? `<p>${esc(p.description)}</p>` : ''}
            <a class="text-link" href="${p.url}">Read more</a>
          </article>`;

const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

// ---------- Build ----------
fs.rmSync(DIST, { recursive: true, force: true });
if (fs.existsSync(PUBLIC)) {
  fs.cpSync(PUBLIC, DIST, { recursive: true });
} else {
  // Fallback: the website files were uploaded to the top of the repository instead of into public/.
  // Copy the pages and the assets folder from the top level so the site still builds.
  console.warn('Note: no public/ folder found, so the website files are being taken from the top of the repository.');
  fs.mkdirSync(DIST, { recursive: true });
  for (const f of fs.readdirSync(ROOT)) {
    if (f === 'template.html') continue;
    if (/\.(html|txt|xml|ico|svg|png|jpe?g|webp|css|js)$/i.test(f) && !['build.js'].includes(f)) {
      fs.copyFileSync(path.join(ROOT, f), path.join(DIST, f));
    }
  }
  if (fs.existsSync(path.join(ROOT, 'assets'))) fs.cpSync(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('Build stopped: could not find index.html. Upload the website so the repository has a public/ folder containing index.html and the assets/ folder.');
    process.exit(1);
  }
}
fs.rmSync(path.join(DIST, 'assets', 'uploads', '.gitkeep'), { force: true });

const generated = new Set();
const write = (rel, html) => {
  generated.add(rel);
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
};

// Read all news and articles
const all = [];
for (const sec of SECTIONS) {
  const dir = path.join(ROOT, sec.dir);
  sec.items = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter(f => f.endsWith('.md'))
    .map(f => parseFile(path.join(dir, f), sec))
    .filter(p => !p.draft)
    .sort(byDate);
  all.push(...sec.items);
}

// Item pages and section list pages
for (const sec of SECTIONS) {
  for (const p of sec.items) {
    const hero = p.image ? ` style="background-image:url('${cssUrl(p.image)}')"` : '';
    const main = `    <section class="page-hero"${hero}>
      <div class="wrap">
        <p class="kicker">${esc(sec.label)}${p.date ? ' &middot; ' + fmtDate(p.date) : ''}</p>
        <h1 class="post-title">${esc(p.title)}</h1>
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
      </div>
    </section>

    <section class="block">
      <div class="wrap prose article">
${p.html}
        <p class="article-foot"><a class="text-link" href="/${sec.page}">&larr; ${esc(sec.all)}</a></p>
      </div>
    </section>

${followBlock}`;
    write(`${sec.dir}/${p.slug}.html`, renderPage({
      title: `${p.title} | ${SITE_NAME}`,
      description: p.description || sec.intro,
      main,
      current: `/${sec.page}`,
    }));
  }

  const body = sec.items.length
    ? `        <div class="news-list">\n${sec.items.map(card).join('\n')}\n        </div>`
    : `        <div class="coming-soon"><p class="intro"><strong>Coming soon.</strong> ${esc(sec.empty)}</p></div>`;
  const main = `    <section class="page-hero">
      <div class="wrap">
        <h1>${esc(sec.title)}</h1>
        <p>${esc(sec.intro)}</p>
      </div>
    </section>

    <section class="block">
      <div class="wrap">
${body}
      </div>
    </section>

${followBlock}`;
  write(sec.page, renderPage({
    title: `${sec.title} | ${SITE_NAME}`,
    description: sec.intro,
    main,
    current: `/${sec.page}`,
  }));
}

// Home page: fill the "latest" spot, if there is anything to show
const latest = all.sort(byDate).slice(0, HOME_LATEST_COUNT);
const latestHtml = latest.length
  ? `    <section class="block latest">
      <div class="wrap">
        <h2>${esc(HOME_LATEST_HEADING)}</h2>
        <div class="news-list">
${latest.map(card).join('\n')}
        </div>
        <p class="more-link">${SECTIONS.map(s => `<a class="text-link" href="/${s.page}">${esc(s.all)}</a>`).join(' &nbsp; ')}</p>
      </div>
    </section>`
  : '';

// Apply the shared menu to every page copied from public/
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) { walk(full); continue; }
    if (!f.endsWith('.html')) continue;
    const rel = path.relative(DIST, full).split(path.sep).join('/');
    if (generated.has(rel)) continue;            // pages written above already have the right menu
    const current = rel === 'index.html' ? '/' : '/' + rel;
    let html = applyNav(fs.readFileSync(full, 'utf8'), current);
    html = html.replace(/[ \t]*<!-- LATEST -->/, () => latestHtml);
    fs.writeFileSync(full, html);
  }
})(DIST);

console.log(`Built site: ${SECTIONS.map(s => s.items.length + ' ' + s.dir).join(', ')}`);
