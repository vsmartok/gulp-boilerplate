# HTML Starterkit

Gulp + Nunjucks + BrowserSync. Stage 1: HTML build.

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

| Command         | NODE_ENV      | What it does                                                        |
| --------------- | ------------- | ------------------------------------------------------------------- |
| `npm run dev`   | `development` | clean, build, BrowserSync, watch. A template error does not stop watch |
| `npm run build` | `production`  | clean, build into `dist/`. A template error = exit code 1           |
| `npm run clean` | -             | removes `dist/`                                                     |
| `npm run lint:html` | -         | validates the existing `dist/*.html` (html-validate)                |

In dev, a template or JSON error is shown as an overlay page in the browser (and the watcher keeps running); in prod it fails the build.

In prod the HTML is formatted with [Prettier](https://prettier.io) (clean indentation, wrapped long lines), so it can be handed over to a CMS or framework as readable code.
Prettier also rejects mismatched or stray closing tags, which fails the build. Options live in `html.format` in `gulp/config.js`;
set `html.format.enabled: true` to format in dev too. Note that the line numbers in a Prettier error refer to the rendered HTML, not the `.njk` source.

### Validation

The built HTML in `dist/` is checked with [html-validate](https://html-validate.org) (missing `alt`, duplicate ids, invalid nesting, deprecated tags, a11y basics).
Rules live in `.htmlvalidate.json` (`recommended` + `prettier`, so Prettier's `<meta />` style is accepted).

- `npm run build` - validates after building; any error fails the build (exit code 1).
- `npm run dev` - validation is off by default; set `html.validate.enabled: true` in `gulp/config.js` to get errors in the log (they never stop watch).
- `npm run lint:html` - validates an existing `dist/` without Gulp (run a build first), handy for CI.
- `npx gulp validate` - same check through Gulp, always fails on errors.

Line numbers in the report refer to the built file in `dist/`, not to the `.njk` source.

Templates have access to `isProd` / `isDev`, e.g. `{% if isProd %}...{% endif %}`.
HTML minification in prod is enabled with the `html.minify` flag in `gulp/config.js` (off by default; when on, it replaces formatting).

## Structure

```
gulpfile.js          entry point: composes tasks into dev / build
gulp/config.js       settings (mode, BrowserSync, minification)
gulp/paths.js        all project paths
.htmlvalidate.json   html-validate rules
gulp/tasks/          clean.js, html.js, validate.js, serve.js (BrowserSync + watch)
gulp/utils/          load-data.js (JSON -> globals), error-overlay.js (dev error page), format-html.js (Prettier)
src/html/pages/      pages -> dist/*.html (one per file)
src/html/layouts/    base layouts ({% extends "layouts/base.njk" %})
src/html/partials/   page parts ({% include "partials/header.njk" %})
src/html/data/       every *.json becomes a global: site.json -> {{ site }}, footer-links.json -> {{ footerLinks }}
src/css, src/img     empty for now, added in later stages
dist/                build output (not tracked by git)
```

Paths in `extends` / `include` are resolved from `src/html`.

## If watch does not detect changes

If the project lives on a Windows drive or a network drive, set `watch.usePolling: true` in `gulp/config.js`.
