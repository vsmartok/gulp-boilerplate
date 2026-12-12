# HTML Starterkit

Gulp + Nunjucks + SCSS + esbuild + BrowserSync. Stages done: 1 HTML, 2 CSS, 3 JS, 4 Fonts, 5 Images, 6 SVG sprite, 7 Public files, 8 Videos. Requires Node.js 22+.

## Running (via Docker)

Node.js runs in the `starterkit_nodejs` container (see `docker-compose.yml`), port 3000 is published to the host.

```bash
docker compose up -d
docker compose exec -u node nodejs npm install
docker compose exec -u node nodejs npm run dev     # dev: build + BrowserSync at http://localhost:3000 + watch
docker compose exec -u node nodejs npm run build   # prod: clean build into dist/
```

Always pass `-u node`: the container runs as root by default, and files created by root
(`dist/`, `node_modules/`) cannot be modified or removed by your host user afterwards.

Without Docker the same commands apply: `npm install`, `npm run dev`, `npm run build`.

## Modes

| Command                | NODE_ENV      | What it does                                                                    |
| ---------------------- | ------------- | ------------------------------------------------------------------------------- |
| `npm run dev`          | `development` | clean, build, BrowserSync, watch. Errors are shown/logged, watch keeps running  |
| `npm run build`        | `production`  | clean, lint, build into `dist/`, validate. Any error = exit code 1              |
| `npm run clean`        | -             | removes `dist/`                                                                 |
| `npm run lint:html`    | -             | validates the existing `dist/**/*.html` (html-validate)                         |
| `npm run lint:css`     | -             | lints `src/css/**/*.scss` (Stylelint)                                           |
| `npm run lint:css:fix` | -             | same, and auto-fixes what it can                                                |
| `npm run lint:js`      | -             | lints `src/js` (ESLint)                                                         |
| `npm run lint:js:fix`  | -             | same, and auto-fixes what it can                                                |
| `npm run format`       | -             | formats `src/js/**/*.js` with Prettier                                          |
| `npm run format:check` | -             | checks the formatting without changing files (handy for CI)                     |

Templates have access to `isProd` / `isDev`, e.g. `{% if isProd %}...{% endif %}`.

## HTML

Nunjucks is rendered directly (no Gulp plugin). Every file in `src/html/pages/` becomes a page in `dist/`.

- **Data:** every `src/html/data/*.json` becomes a global named after the file: `site.json` -> `{{ site }}`, `footer-links.json` -> `{{ footerLinks }}`.
- **Dev errors:** a template or JSON error is shown as an overlay page in the browser; the watcher keeps running.
- **Formatting:** in prod the HTML is formatted with [Prettier](https://prettier.io) (clean indentation, wrapped long lines) so it can be handed over to a CMS or framework as readable code.
  Prettier also rejects mismatched or stray closing tags, which fails the build. Options: `html.format` in `gulp/config.js`
  (`html.format.enabled: true` formats in dev too). Line numbers in a Prettier error refer to the rendered HTML, not the `.njk` source.
- **Minification:** `html.minify` in `gulp/config.js` (off by default; when on, it replaces formatting).
- **Links:** write `{{ root }}assets/...` (no slash after it). `root` is `"/"` by default and can be changed site-wide or per page (see [Links and sub-folders](#links-and-sub-folders)).
- **New page:** see [Adding a page](#adding-a-page).

### Adding a page

`src/html/templates/page.njk` is a ready skeleton with comments. That folder is **not built** (only `src/html/pages/` is), so it never ends up on the site.

1. Copy it to `src/html/pages/`, with the name of the page: `contacts.njk` -> `dist/contacts.html`. A sub-folder works too: `blog/post.njk` -> `dist/blog/post.html`.
2. Edit the copy: the `page` id, the `title` and `description` blocks, and the `content` block with the markup.
3. To show the page in the menu, add an entry to `nav` in `src/html/data/site.json` and use the same value in `{% set page = "..." %}`:
   ```json
   { "title": "Contacts", "href": "contacts.html", "id": "contacts" }
   ```
   (`href` is the path from the site root, the header adds `{{ root }}`.) The matching item gets `aria-current="page"`. Without a `page` or an unknown id nothing is highlighted.
4. `npm run dev` rebuilds and reloads the browser when you save; the page is validated and formatted in `npm run build` like the others.

What the skeleton gives you: the layout is `layouts/base.njk` with the blocks `title`, `description`, `head` (extra tags in `<head>`), `content` and `scripts` (end of `<body>`);
optional lines for a `bodyClass` and a page-level `root` are in comments.

### Validation

The built HTML in `dist/` is checked with [html-validate](https://html-validate.org) (missing `alt`, duplicate ids, invalid nesting, deprecated tags, a11y basics).
Rules live in `.htmlvalidate.json` (`recommended` + `prettier`, so Prettier's `<meta />` style is accepted).

- `npm run build` - validates after building; any error fails the build.
- `npm run dev` - off by default; set `html.validate.enabled: true` to get errors in the log (they never stop watch).
- `npm run lint:html` - validates an existing `dist/` without Gulp (run a build first), handy for CI.
- `npx gulp validate` - same check through Gulp, always fails on errors.

Line numbers in the report refer to the built file in `dist/`, not to the `.njk` source.

### Links and sub-folders

Put **`{{ root }}`** in front of every link to something in the site root: assets, `uploads/...`, public files and other pages.
Write it **without a slash** after it, the value already ends with one (or is empty):

```html
<link rel="stylesheet" href="{{ root }}assets/css/style{{ cssExt }}">
<a href="{{ root }}about.html">About</a>
<img src="{{ root }}uploads/images/some-image.webp" alt="">
```

`root` is an ordinary variable, **`"/"` by default**, so the links are absolute (`/assets/css/style.css`) and work from any page, in a sub-folder too
(`pages/blog/post.njk` -> `dist/blog/post.html`). That needs the site to be served from the root of a domain.
If the pages must open from disk, or the site lives in a sub-folder of a domain, use relative paths. Relative links are resolved from the page's own folder,
so a page in `blog/` needs `../` and a page in `blog/2025/` needs `../../`; set it where it fits:

- **For the whole site**, in `gulp/config.js`: `html.globals.root` (for example `'../'`).
- **For one page**, at the top of its template, which overrides the global value:
  ```njk
  {% extends "layouts/base.njk" %}
  {% set root = "../../" %}
  ```

| `root`   | Page                | `{{ root }}assets/css/style.css` becomes |
| -------- | ------------------- | ---------------------------------------- |
| `"/"`    | any                 | `/assets/css/style.css`                  |
| `""`     | `index.html`        | `assets/css/style.css`                   |
| `"../"`  | `blog/post.html`    | `../assets/css/style.css`                |
| `"../../"` | `blog/2025/post.html` | `../../assets/css/style.css`         |

`base.njk` and the header already use it; the menu in `site.json` keeps plain `"href": "about.html"` and the header adds `{{ root }}`.
`root` is a reserved name (a `data/root.json` fails the build). Links inside the CSS are not affected: they are resolved from the CSS file.

## CSS

SCSS (Dart Sass) -> Autoprefixer -> (prod) cssnano.

| Mode | Output                | Details                                                                       |
| ---- | --------------------- | ----------------------------------------------------------------------------- |
| dev  | `assets/css/style.css` | readable, with sourcemap (`style.css.map`) so DevTools show the `.scss` files |
| prod | `assets/css/style.min.css` | minified only, no sourcemap                                                   |

- **Entry points:** every top-level `src/css/*.scss` is compiled to its own file (`style.scss` -> `style.css`).
  Partials (`_*.scss`) and sub-folders are reached through `@use`.
- **Templates** link the stylesheet with `href="{{ root }}assets/css/style{{ cssExt }}"`: `cssExt` is `.css` in dev and `.min.css` in prod.
- **Live updates:** in dev, changed styles are injected into the open page without a reload; HTML changes reload the page.
- **Errors:** a Sass error in dev is logged and watch keeps running; in prod it fails the build.
- **Browsers:** Autoprefixer follows `browserslist` in `package.json`.
- **Linting:** [Stylelint](https://stylelint.io) with `stylelint-config-standard-scss` and a BEM class pattern (`.stylelintrc.json`).
  In prod, lint errors fail the build before anything is compiled. In dev linting is off by default (`css.lint.enabled` in `gulp/config.js`).
  `npx gulp lintCss` runs it through Gulp.

Starter structure (simple 7-1 style): `abstracts/` (variables, mixins), `base/` (reset, base styles, root tokens), `layout/` (header, main, footer), `components/` (button example).
In a partial: `@use '../abstracts' as *;` gives access to the variables and mixins (`mq-up('md')`, `hover`).

## JS

[esbuild](https://esbuild.github.io) bundles ES modules (and npm packages you `import`) into plain scripts.

| Mode | Output             | Details                                                                  |
| ---- | ------------------ | ------------------------------------------------------------------------ |
| dev  | `assets/js/main.js` | readable, with sourcemap (`main.js.map`) so DevTools show the sources    |
| prod | `assets/js/main.min.js` | minified only, no sourcemap                                              |

- **Entry points:** every top-level `src/js/*.js` is bundled into its own file (`main.js` -> `main.js`). Put modules in sub-folders (`src/js/modules/`) and `import` them.
- **Format:** IIFE, so a normal `<script src="{{ root }}assets/js/main{{ jsExt }}" defer>` works everywhere (no `type="module"`). `jsExt` is `.js` in dev and `.min.js` in prod.
- **Browsers:** syntax is lowered to the `browserslist` targets in `package.json`, the same list Autoprefixer uses. Polyfills are not added: import them yourself if you need them.
- **Live updates:** JS cannot be injected into a running page, so in dev the page is reloaded after a rebuild (`js.reload` in `gulp/config.js`).
- **Errors:** an esbuild error in dev is logged and watch keeps running; in prod it fails the build.
- **Linting:** [ESLint](https://eslint.org) (`eslint.config.js`, `eslint:recommended`, browser globals) covers `src/js`.
  In prod, lint errors fail the build before anything is compiled. In dev linting is off by default (`js.lint.enabled` in `gulp/config.js`).
  `npx gulp lintJs` runs it through Gulp.
- **Formatting:** [Prettier](https://prettier.io) is configured in `.prettierrc.json` and applies to `src/js` through `npm run format`. It is not part of the build.
  The HTML formatting in prod uses its own options from `gulp/config.js` and ignores `.prettierrc.json`.

## Fonts

Put font files in `src/fonts` (sub-folders are kept: `src/fonts/inter/Inter-Regular.ttf` -> `dist/assets/fonts/inter/Inter-Regular.woff2`).
Accepted: `.ttf`, `.otf`, `.woff`, `.woff2`. The output is always **`.woff2`**, supported by every current browser and the smallest format.

1. **Build** (`fonts` task, same in dev and prod): `.ttf` / `.otf` / `.woff` are converted to `.woff2`. With subsetting off, a `.woff2` is copied untouched.
2. **Subsetting** (`fonts.subset` in `gulp/config.js`, **off by default**): for fonts you ship complete (your own `.ttf`), set `enabled: true` to keep only the listed Unicode ranges
   (Latin, Latin Extended-A, Cyrillic, punctuation, currency, a few symbols), which usually cuts a font to 5-10% of its size.
   It applies to every font, `.woff2` included; characters outside the ranges disappear from the font, so add ranges if you need other scripts.
   Fonts that are **already split by alphabet** (Google Fonts / Fontsource files like `manrope-variable-cyrillic-ext.woff2`) must not be subset again:
   list their folders in `fonts.subset.exclude` (e.g. `['manrope/']`) or leave subsetting off. Copyright and license name entries are preserved.
   The build prints the size before and after for each file.
3. **Declare** each weight and style in `src/css/base/_fonts.scss` with the mixin (`font-display: swap` by default):
   ```scss
   @include font-face('Inter', 'inter/Inter-Regular');
   @include font-face('Inter', 'inter/Inter-Bold', $weight: 700);
   @include font-face('Inter', 'inter/Inter-Italic', $style: italic);
   @include font-face('Inter Variable', 'inter/InterVariable', $weight: '100 900');
   ```
   The second argument is the path inside `dist/assets/fonts` without the extension. Then set the `--font-family-base` token in `base/_root.scss`.

   **Fonts split by alphabet** take a `$unicode-range`: the browser then downloads only the files whose characters the page uses.
   `$google-subsets` in `abstracts/_variables.scss` holds the Google ranges (`cyrillic-ext`, `cyrillic`, `latin`); the third argument is the weight (a range for variable fonts):
   ```scss
   @each $subset, $range in $google-subsets {
     @include font-face(
       'Manrope',
       'manrope/manrope-variable-#{$subset}',
       400 800,
       normal,
       $unicode-range: $range
     );
   }
   ```
   This expects `src/fonts/manrope/manrope-variable-latin.woff2`, `...-cyrillic.woff2`, `...-cyrillic-ext.woff2`. Preload only the `latin` file.
4. **Preload** (optional): list the 1-2 fonts used above the fold in `fonts.preload` (output names, e.g. `['inter/Inter-Regular.woff2']`);
   `base.njk` renders `<link rel="preload" as="font" crossorigin>` for them. A name that is not built fails the prod build (dev: logged), so typos do not ship.

- **Live updates:** adding or changing a font in dev rebuilds it and reloads the page.
- **Errors:** an unreadable font or two sources producing the same `.woff2` (e.g. `x.ttf` and `x.woff2`) is logged in dev and fails the prod build.
- Fonts are not bundled in the repo: add your own and check their license.

## Images

Two folders, each keeps its structure in `dist`:

| Source                   | Output                      | What it is                                             |
| ------------------------ | --------------------------- | ------------------------------------------------------ |
| `src/img/`               | `dist/assets/img/`          | design images (backgrounds, logos, icons)              |
| `src/uploads/images/`    | `dist/uploads/images/`      | content images (what a CMS user would upload)          |

- **Originals are copied untouched** (`.jpg`, `.png`, `.svg`, `.gif`, `.ico`, ... anything). They are the fallback, nothing is re-compressed.
- **WebP and AVIF** are generated next to every `.jpg` / `.jpeg` / `.png` (`hero.jpg` -> `hero.webp`, `hero.avif`), with the EXIF orientation applied.
  Quality and effort are set in `images.formats` in `gulp/config.js`. The build prints the size of each new conversion.
  Photos usually shrink a lot (AVIF ~50%, WebP ~25-30% smaller than JPEG); very noisy or already compressed images may not, so check the log.
- **Same in dev and prod.** Conversions are cached in `.cache/images` (not tracked by git, safe to delete; the key is the file content plus the options),
  so a rebuild only converts new or changed images.
- **Markup** is written by hand, the fallback goes last:
  ```html
  <picture>
    <source srcset="{{ root }}assets/img/hero.avif" type="image/avif">
    <source srcset="{{ root }}assets/img/hero.webp" type="image/webp">
    <img src="{{ root }}assets/img/hero.jpg" alt="..." width="1200" height="600">
  </picture>
  ```
  Content images (outside `assets`): `uploads/images/...`. In SCSS: `url('../img/bg.jpg')` (the CSS is in `assets/css`, the images in `assets/img`) or `image-set()` with the `.avif`/`.webp` files.
- **Live updates:** adding or changing an image in dev converts it and reloads the page. A deleted image stays in `dist` until the next `npm run dev` (it starts with a clean `dist`).
- **Errors:** an unreadable image or two sources producing the same file (e.g. `hero.jpg` + `hero.png`, both give `hero.webp`) is logged in dev and fails the prod build.
- The dev server sends `.avif` as `image/avif` (BrowserSync does not know the type, `gulp/config.js` adds it).

## SVG sprite

Put one icon per file in `src/icons` (sub-folders are allowed). The build makes a single `dist/assets/sprite.svg` out of them, one `<symbol>` per file.

- **Id:** the file name without the extension, sub-folders joined with `-`: `arrow.svg` -> `arrow`, `ui/close.svg` -> `ui-close`.
  An id must start with a letter and contain only letters, digits, `-` and `_`; two files giving the same id fail the prod build.
- **Markup** (the sprite is a separate file, so the page and the sprite must be on the same origin):
  ```html
  <svg class="icon" width="24" height="24" aria-hidden="true"><use href="{{ root }}assets/sprite.svg#arrow"></use></svg>
  ```
  Size the icon with `width`/`height` or CSS; for an icon without visible text add `role="img"` and an `aria-label` (or a `<title>`) to the `<svg>` instead of `aria-hidden`.
- **Optimization:** [SVGO](https://svgo.dev) cleans each icon (editor metadata, comments, `<title>`, path data); a `viewBox` is kept or derived from `width`/`height`,
  and ids/classes inside an icon (gradients, clip paths) are prefixed with the icon id so they cannot clash.
- **Colors:** every color of an icon is replaced with `currentColor`, so CSS `color` controls it (`fill="none"` is kept for stroke icons).
  A multicolor icon keeps its colors when the file name starts with `color-` (`sprite.colorPrefix` in `gulp/config.js`); the prefix is not part of the id: `color-logo.svg` -> `logo`.
- **Same in dev and prod.** In dev adding, changing or deleting an icon rebuilds the sprite and reloads the page.
- **Errors:** an invalid or duplicate id, a broken SVG, or a file without a `viewBox` and `width`/`height` is logged in dev and fails the prod build.
- Icons are not bundled in the repo: add your own.

## Videos

`src/uploads/videos` is copied **untouched** to `dist/uploads/videos`, keeping the folder structure (next to the content images in `uploads/images`).

- Any file goes: `.mp4`, `.webm`, `.ogv`, posters, subtitles (`.vtt`). Nothing is re-encoded, so keep the files web-ready (H.264/AAC `.mp4`, or `.webm`) before you add them.
  `.gitkeep`, `.DS_Store` and `Thumbs.db` are skipped (`videos.exclude` in `gulp/config.js`).
- Markup is written by hand: `<video controls poster="{{ root }}uploads/videos/intro.jpg"><source src="{{ root }}uploads/videos/intro.webm" type="video/webm"><source src="{{ root }}uploads/videos/intro.mp4" type="video/mp4"></video>`.
- **Big files are not copied twice:** a file whose copy in `dist` has the same size and is not older is left alone, so after one change in dev only that file is copied.
  The first copy after `dist` is cleaned (every `npm run dev` / `build` starts clean) copies everything; on file systems with copy-on-write (e.g. btrfs, APFS) it is an instant clone.
- **Same in dev and prod.** In dev adding or changing a video copies it and reloads the page; the dev server supports range requests, so seeking works.
  A deleted video stays in `dist` until the next `npm run dev`.
- Videos can be large: decide whether they belong in git (git LFS, or keep them out of the repo and add them locally).
- `npx gulp videos` runs only this task.

## Public files

Everything in `src/public` is copied **untouched** to the site root, keeping the folder structure:

| Source                              | Output                       |
| ----------------------------------- | ---------------------------- |
| `src/public/favicon.ico`            | `dist/favicon.ico`           |
| `src/public/robots.txt`             | `dist/robots.txt`            |
| `src/public/site.webmanifest`       | `dist/site.webmanifest`      |
| `src/public/data/config.json`       | `dist/data/config.json`      |
| `src/public/.well-known/security.txt` | `dist/.well-known/security.txt` |

- Any file type goes: favicons, `robots.txt`, `manifest`, JSON, PDFs, `.htaccess`. Dotfiles and dot-folders are copied too.
  `.gitkeep`, `.DS_Store` and `Thumbs.db` are skipped (`public.exclude` in `gulp/config.js`).
- Nothing is processed, renamed or minified. To link a file from the pages, add the tag to `base.njk`, e.g. `<link rel="icon" href="{{ root }}favicon.ico">`.
- **Same in dev and prod.** In dev adding or changing a file copies it and reloads the page. A deleted file stays in `dist` until the next `npm run dev` (it starts with a clean `dist`).
- **Collisions fail the prod build** (logged in dev): a file must not have the same output as a page (`src/public/index.html` vs `pages/index.njk`)
  or sit inside `assets/`, `uploads/images/` or `uploads/videos/`, which the build owns. `uploads/` itself is free for other files.
- `npx gulp public` runs only this task.

## Output layout

```
dist/
  index.html, about.html, ...      pages (src/html/pages)
  favicon.ico, robots.txt, ...     public files (src/public), with their folders
  assets/
    css/   js/   fonts/   img/     built styles, scripts, fonts, design images
    sprite.svg                     SVG icons
  uploads/images/                  content images (+ WebP/AVIF)
  uploads/videos/                  content videos, copied as they are
```

Links in the templates start with `{{ root }}` (`"/"` by default, see [Links and sub-folders](#links-and-sub-folders)).

## CI (GitHub Actions)

`.github/workflows/ci.yml` checks the project and builds the site on every push to `main` and on every pull request. It comes with the template,
so a new project made from it gets the same checks with no setup: clone, point `origin` at your new GitHub repository, write the markup, push.

What a run does: `npm ci`, then `lint:css` (Stylelint), `lint:js` (ESLint), `format:check` (Prettier), and `npm run build` (the production build:
lint again, HTML formatting and html-validate). Any error fails the run (red cross next to the commit).

**The result is the `dist` artifact**: open the run in the repository's **Actions** tab and download `dist` from *Artifacts*. That is the checked, ready-to-hand-over build
for that commit (kept 30 days, `retention-days` in the workflow). A failed run has no artifact, so a broken build is never handed over by mistake.

- Node.js 24 on the runner; `npm ci` needs `package-lock.json` to be committed and in sync with `package.json`.
- Converted WebP/AVIF images are cached between runs (`.cache/images`), so only new or changed images are encoded.
- Dotfiles from `src/public` (`.htaccess`, `.well-known/`) are included in the artifact (`include-hidden-files`).
- To run on other branches too, add them to `on.push.branches` (or drop the filter). Deploying is not part of the workflow.
- Push the workflow with an account or token that may change `.github/workflows` (a repository deploy key may be refused).

## Editor settings

`.editorconfig` makes every editor use the same whitespace style, the one the project files already follow: UTF-8, LF line endings, 2 spaces for indentation,
no trailing spaces, one newline at the end of a file. VS Code needs the "EditorConfig for VS Code" extension; WebStorm/PhpStorm, Sublime, Vim and others support it
built in or through a plugin.

- Markdown keeps trailing spaces (two spaces are a line break there).
- `src/public` and `src/uploads` are left alone (`unset`): those files are copied to `dist` byte for byte, so the editor must not trim or re-encode them.
- Prettier (`npm run format`) reads `.editorconfig` as well; `.prettierrc.json` has the last word, so the JS formatting does not change.
- It is only a hint to editors, nothing in the build or CI enforces it.

## Structure

```
.github/workflows/   ci.yml (checks + build + dist artifact)
gulpfile.js          entry point: composes tasks into dev / build
gulp/config.js       settings (mode, BrowserSync, html, css)
gulp/paths.js        all project paths
.htmlvalidate.json   html-validate rules
.stylelintrc.json    Stylelint rules
eslint.config.js     ESLint rules
.prettierrc.json     Prettier options for src/js
.editorconfig        editor whitespace rules (UTF-8, LF, 2 spaces, final newline)
gulp/tasks/          clean, html, css, js, fonts, images, videos, sprite, public, validate, lint-css, lint-js, serve (BrowserSync + watch)
gulp/utils/          load-data (JSON -> globals), error-overlay, format-html (Prettier), server (shared BrowserSync)
src/html/pages/      pages -> dist/*.html (one per file)
src/html/templates/  skeleton of a new page (copy it to pages/, not built)
src/html/layouts/    base layouts ({% extends "layouts/base.njk" %})
src/html/partials/   page parts ({% include "partials/header.njk" %})
src/html/data/       JSON files, each becomes a template global
src/css/             SCSS sources (style.scss is the entry point)
src/js/              JS sources (main.js is the entry point, modules/ for the rest)
src/fonts/           font files (.ttf/.otf/.woff/.woff2), built to dist/assets/fonts as .woff2
src/icons/           SVG icons, built to dist/assets/sprite.svg
src/public/          copied untouched to the site root (favicon, robots.txt, manifest, JSON...)
src/img/             design images, copied + WebP/AVIF to dist/assets/img
src/uploads/images/  content images, copied + WebP/AVIF to dist/uploads/images
src/uploads/videos/  content videos, copied untouched to dist/uploads/videos
.cache/              image conversion cache (not tracked by git)
dist/                build output (not tracked by git)
```

Paths in `extends` / `include` are resolved from `src/html`.

## If watch does not detect changes

If the project lives on a Windows drive or a network drive, set `watch.usePolling: true` in `gulp/config.js`.
