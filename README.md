# My Blog

Website pages are Markdown files in `pages/`. News items go in `news/` and longer articles go in `articles/`. Every push to `main` rebuilds and publishes the site on Cloudflare.

## Write an article

Create `articles/my-article.md` (or `news/my-update.md` for a news item):

    ---
    title: My article title
    date: 2026-12-20
    description: One-line summary shown on the home page.
    ---

    Your article text in Markdown...

The filename becomes the URL: `articles/my-article.md` -> `/articles/my-article/`.
Add `draft: true` to the header to hide an article.

Images: put files in `static/` (e.g. `static/images/photo.jpg`) and use `![alt](/images/photo.jpg)`.

## Customize

- Site name and description: top of `build.js`
- Look and feel: `style.css`

## Preview locally (optional)

    node build.js

then open `dist/index.html`.

## Cloudflare settings

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`

## Pages

`pages/index.md` is the home page. `pages/about.md` becomes `/about/`, and so on.
To add a page, create `pages/name.md` and add it to the `NAV` list at the top of `build.js`.
Text like `[EDIT: ...]` is a placeholder to replace with your own wording.
