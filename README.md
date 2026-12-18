# My Blog

Articles are Markdown files in `posts/`. Every push to `main` rebuilds and publishes the site on Cloudflare.

## Write an article

Create `posts/my-article.md`:

    ---
    title: My article title
    date: 2026-12-20
    description: One-line summary shown on the home page.
    ---

    Your article text in Markdown...

The filename becomes the URL: `posts/my-article.md` -> `/posts/my-article/`.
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
