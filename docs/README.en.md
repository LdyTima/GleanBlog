<div align="center">
  <h1>GleanBlog</h1>
  <p><strong>Learn well, and improve every day.</strong></p>
  <p>A statically generated personal blog built with Astro 7 and Svelte 5, with two layout themes.</p>
  <p>
    <a href="https://github.com/LdyTima/GleanBlog">Repository</a> ·
    <a href="https://github.com/LdyTima/GleanBlog/issues">Issues</a> ·
    <a href="../README.md">简体中文</a>
  </p>
</div>

## What this is

The source of a personal blog. Posts are Markdown / MDX, the build output is fully static `dist/`, and it can be deployed to any static host.

- **Two layout themes**: `aemeath` (wallpaper + cards + sidebars) and `pure` (single column reading). Content and routes are shared; only the shell changes.
- **Fully static**: Pagefind search, RSS and sitemap are generated at build time. No backend required.
- **Configuration driven**: site identity, feature switches, wallpapers, colors and sidebar widgets live in `src/config/`.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Astro 7 (static) + Svelte 5 (islands) |
| Styling | Tailwind CSS 4 + Stylus variables; theme color derives from `--hue` |
| Content | Markdown / MDX, collections: `posts` / `projects` / `spec` |
| Transitions | Swup.js |
| Search | Pagefind (index built at build time) |
| Code blocks | Expressive Code + 17 custom remark / rehype plugins |

## Quick start

Requires **Node.js ≥ 22.12** and **pnpm 9** (enforced by a `preinstall` hook).

```sh
pnpm install
pnpm dev          # http://localhost:4321
```

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Local dev server |
| `pnpm build` | Full build: icons → LQIPs → Astro → font subsetting → Pagefind |
| `pnpm preview` | Preview the production build |
| `pnpm check` | Astro diagnostics (types + templates) |
| `pnpm type-check` | TypeScript check |
| `pnpm lint` / `pnpm format` | Biome |
| `pnpm new-post <name>` | Scaffold a post |
| `pnpm post-studio` | Local writing UI on `:4323` |
| `pnpm icons` / `pnpm lqips` | Regenerate inline icons / image placeholders |

## Project layout

```text
.
├── src/
│   ├── config/      site and theme configuration (the main place to edit)
│   ├── content/     posts, projects, standalone pages
│   ├── pages/       file-based routes
│   ├── layouts/     page shells
│   ├── components/  Astro and Svelte components
│   ├── styles/      Tailwind entry and Stylus variables
│   ├── plugins/     remark / rehype plugins
│   └── utils/       content, TOC, crypto, image helpers
├── public/          static assets
├── scripts/         build and content tooling
├── docs/            documentation, licenses
├── .github/         CI workflows, issue/PR templates, CONTRIBUTING
└── build config: astro.config.mjs / tsconfig.json / biome.json / pagefind.yml …
```

## Writing

```sh
pnpm new-post my-first-post.md   # creates src/content/posts/my-first-post.md
```

Post URLs are `/posts/<path-without-extension>/`. Use ASCII file names — non-ASCII names produce percent-encoded URLs.

Common frontmatter: `title` and `published` (required), `description`, `tags`, `category`, `draft`, `pinned`, `image`, `password` (encrypts the body), `comment`.

`src/content/projects/*.md` powers the projects page; `src/content/spec/` holds the about / friends / guestbook bodies.

## Where to configure

| File | Purpose |
| --- | --- |
| `src/config/siteConfig.ts` | Title, URL, description, hue, page switches, pagination |
| `src/config/profileConfig.ts` | Avatar, name, bio, social links |
| `src/config/navBarConfig.ts` | Top navigation |
| `src/config/sidebarConfig.ts` | Sidebar widgets |
| `src/config/backgroundWallpaper.ts` | Wallpaper mode and library |
| `src/config/homeCardConfig.ts` | Homepage card: quick links, RSS, note, stickers |

Restart `pnpm dev` after changing configuration — config files are not hot-reloaded.

## Branches

| Branch | Purpose |
| --- | --- |
| `v1.0.0` | Active development branch; day-to-day work is committed and pushed here |
| `main` | Stable snapshot, left untouched for now |

## Deployment

```sh
pnpm build        # output in dist/
```

Set `site_url` in `src/config/siteConfig.ts` to your real domain first — sitemap, RSS and canonical URLs depend on it. Upload `dist/` to any static host. Set `CF_WORKERS=1` before building if you need the Cloudflare Workers adapter.

## More documentation

- [项目地图与个性化改造指南](项目地图与个性化改造指南.md) — architecture, customization roadmap, full change log (Chinese)
- [图片替换清单](图片替换清单.md) — every replaceable image and its size
- [site-themes.md](site-themes.md) — how the two layout themes differ
- [.github/CONTRIBUTING.md](../.github/CONTRIBUTING.md) — commit conventions

## Credits

GleanBlog is a re-development based on [Aemeath](https://github.com/Jarvis0227/Aemeath): the dual-theme architecture, page components and content organization come from upstream, with site-specific changes layered on top. Aemeath in turn builds on [CuteLeaf / Firefly](https://github.com/CuteLeaf/Firefly) and [saicaca / Fuwari](https://github.com/saicaca/fuwari); thanks to the original authors and contributors. The Pure layout is adapted from [Astro Theme Pure](https://github.com/cworld1/astro-theme-pure), keeping its [Apache-2.0 notice](licenses/astro-theme-pure-LICENSE.txt).

Code is released under the [MIT License](../LICENSE); third-party notices live in [`licenses/`](licenses/). Characters, wallpapers, music and other third-party assets remain under their own licenses.
