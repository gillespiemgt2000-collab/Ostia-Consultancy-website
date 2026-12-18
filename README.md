# Ostia Consultancy website

Your website (V1.6.0) with News and Articles that you update by adding files on GitHub.
Every change you commit to `main` is built and published by Cloudflare automatically.

## Add a news item or an article

1. In GitHub, open the `news` folder (for news) or the `articles` folder (for articles).
2. Click **Add file → Create new file**.
3. Name it with lowercase words and hyphens, ending in `.md`, e.g. `new-partnership-announced.md`.
   The name becomes the web address: `/news/new-partnership-announced.html`.
4. Paste this at the top and fill it in:

       ---
       title: Your headline
       date: 2026-12-18
       description: One or two sentences shown on the list page and at the top.
       image: /assets/uploads/my-photo.jpg
       ---

       Write the article here in plain text.

   - `image` is optional. Leave the line out for no picture.
   - Add `draft: true` to the top section to keep it hidden until you are ready.
5. Click **Commit changes**. The page is live in a minute or two.

Newest first: items are ordered by `date`, not by when you added them.
The three newest items (news and articles together) also appear on the home page.

## Formatting

    ## A heading          ### A smaller heading
    **bold**  *italic*  [link text](https://example.com)
    - a bullet point
    1. a numbered point
    > a highlighted quote
    ![Picture description](/assets/uploads/my-photo.jpg)

## Pictures

Upload them to `public/assets/uploads/` (Add file → Upload files), then use
`/assets/uploads/file-name.jpg` as the image. Web addresses (e.g. Unsplash) also work.

## Changing the rest of the site

- Existing pages (Home, Offerings, Our story, Contact, legal pages) are the HTML files in `public/`.
  Edit them there, exactly as before.
- The menu is set once at the top of `build.js` (`NAV`) and is applied to every page.
- The wording of the News and Articles list pages is in `build.js` (`SECTIONS`).
- Styles are in `public/assets/styles.css`.

## Cloudflare settings

- Build command: `npm run build`
- Output directory: `dist` (set in `wrangler.jsonc`)
- Production branch: `main`
