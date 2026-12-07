# D2 Assistant project site

Static product overview, crafting guide, and quick-start/help pages for the public D2 Assistant repository. It has no build step, analytics, cookies, APIs, or server functions. Download, source, contribution, and star links go directly to GitHub.

Live site: https://d2-assistant.pages.dev/

## Cloudflare Pages deployment

This project is deployed as static assets with Wrangler using the account's Pages-only OAuth scope. Deploy a new version from the repository root with:

```sh
wrangler pages deploy site --project-name d2-assistant --branch main
```

The project uses no build command; `site/` is the deploy directory. This direct upload does not require granting Cloudflare GitHub repository access, but it also does not automatically deploy on pushes. Cloudflare documents static Pages asset requests as free and unlimited; this site uses no metered Functions. See [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/).

To preview locally, serve this directory with any static file server, for example:

```sh
python3 -m http.server 8000 --directory site
```

Open `http://localhost:8000` in a browser. No app data or character saves are used by the site.

## Search and asset maintenance

The site includes a canonical URL, social preview metadata, `SoftwareApplication` structured data, and a sitemap. Update `sitemap.xml` when the canonical page changes. The hero and skill-editor screenshot use responsive WebP sources with PNG/JPEG fallbacks; regenerate the variants with `cwebp` when replacing source art and keep the `srcset` width descriptors accurate. The character-storage feature uses a hand-laid-out illustrative inventory, stash, and item-detail popover, not a screenshot or anyone's save file. Its small sprites are copied from `public/item-icons/`; retain their original proportions and keep the figure caption clear that it is an illustration. The small quantized PNG favicon is generated from the transparent logo source.
