// The build mode is defined by NODE_ENV (see scripts in package.json):
//   npm run dev   -> development
//   npm run build -> production
export const isProd = process.env.NODE_ENV === 'production';
export const isDev = !isProd;

// Shared by the template globals and config.fonts.preload below (edit it in config.fonts)
const fontPreload = [];

export const config = {
  isProd,
  isDev,

  // BrowserSync.
  // The project runs in Docker (port 3000 is published in docker-compose.yml),
  // so we listen on 0.0.0.0 and do not open the browser automatically.
  browserSync: {
    server: { baseDir: 'dist' },
    host: '0.0.0.0',
    port: 3000,
    ui: false, // UI port 3001 is not published from the container
    open: false,
    notify: false,
    ghostMode: false,
    logPrefix: 'starterkit',
    // BrowserSync's MIME table does not know .avif and would send application/octet-stream
    middleware: [
      (req, res, next) => {
        if (req.url.split('?')[0].endsWith('.avif')) res.setHeader('Content-Type', 'image/avif');
        next();
      },
    ],
  },

  // Chokidar. If file changes are not picked up in Docker/WSL
  // (e.g. the project lives on a Windows drive), set usePolling: true.
  watch: {
    usePolling: false,
    interval: 300,
  },

  html: {
    // Prettier formatting, so the markup can be handed over (backend/CMS/framework)
    // as clean, consistently indented code. On in prod by default; set enabled: true
    // to also format in dev. A format error fails the prod build.
    // Ignored when minify is on (minified output would just undo it).
    format: {
      enabled: isProd,
      options: {
        parser: 'html',
        printWidth: 100,
        tabWidth: 2,
        htmlWhitespaceSensitivity: 'css',
        singleAttributePerLine: false,
        bracketSameLine: false,
      },
    },
    // html-validate on the built HTML (rules: .htmlvalidate.json).
    // Prod: errors fail the build. Dev (if enabled): errors are only logged.
    validate: {
      enabled: isProd,
    },
    // Minification applies to prod only, and only when enabled.
    // Off by default: the markup is handed over in readable form.
    minify: false,
    htmlmin: {
      collapseWhitespace: true,
      removeComments: true,
      keepClosingSlash: true,
    },
    // Variables available in all templates (JSON files in data/ cannot reuse these names)
    globals: {
      isProd,
      isDev,
      // Prefix of every link to something in the site root: {{ root }}assets/css/style.css,
      // {{ root }}uploads/images/a.webp, {{ root }}about.html. It ends with "/" (or is empty).
      //   "/"  (default) absolute paths: /assets/css/style.css. Needs the site at the domain root.
      //   "../" etc.     relative paths, for sites opened from disk or deployed in a sub-folder.
      // This is the site-wide default; a single page can override it at the top of its template:
      //   {% set root = "../../" %}
      root: '/',
      // Stylesheet extension: <link href="{{ root }}assets/css/style{{ cssExt }}">
      cssExt: isProd ? '.min.css' : '.css',
      // Script extension: <script src="{{ root }}assets/js/main{{ jsExt }}" defer>
      jsExt: isProd ? '.min.js' : '.js',
      // Fonts to preload (see fonts.preload below); rendered as <link rel="preload"> in <head>
      fontPreload,
    },
  },

  css: {
    // Prod output is minified only and named *.min.css; dev output is readable *.css
    minify: isProd,
    // Dev: inline sourcemaps files (*.css.map) so DevTools show the .scss sources
    sourcemaps: isDev,
    // Stylelint on src/css (rules: .stylelintrc.json).
    // Prod: errors fail the build. Dev (if enabled): errors are only logged.
    lint: {
      enabled: isProd,
    },
    // Dart Sass options
    sass: {
      style: 'expanded',
      loadPaths: ['node_modules'],
    },
    // Target browsers for Autoprefixer: see "browserslist" in package.json
  },

  images: {
    // Every file in src/img and src/uploads/images is copied as is. For each .jpg / .jpeg / .png
    // a .webp and an .avif are generated next to it (hero.jpg -> hero.webp, hero.avif), the
    // original stays as the fallback for <picture>. SVG, GIF, ICO and other files are only copied.
    // Same in dev and prod. Conversions are cached in .cache/images, so a rebuild only
    // converts new or changed images (the cache key includes the options below).
    formats: {
      // sharp options of each format: https://sharp.pixelplumbing.com/api-output
      webp: { quality: 80, effort: 4 },
      avif: { quality: 50, effort: 4 },
    },
    // Images converted at the same time
    concurrency: 4,
  },

  videos: {
    // Everything in src/uploads/videos is copied untouched to dist/uploads/videos (any format:
    // .mp4, .webm, .ogv, posters, subtitles...). Files with these names are skipped.
    exclude: ['.gitkeep', '.DS_Store', 'Thumbs.db'],
  },

  public: {
    // Everything in src/public is copied untouched to the site root, dotfiles included
    // (.htaccess, .well-known/...). Files with these names are skipped.
    exclude: ['.gitkeep', '.DS_Store', 'Thumbs.db'],
  },

  sprite: {
    // Every .svg in src/icons becomes a <symbol> of dist/assets/sprite.svg, the id is the file
    // name (sub-folders are joined with "-": ui/arrow.svg -> "ui-arrow"). Use it as
    //   <svg class="icon"><use href="assets/sprite.svg#arrow"></use></svg>
    // Icons are optimized with SVGO, and every color is replaced with currentColor, so CSS
    // (color) controls them. A file name starting with this prefix keeps its own colors, and the
    // prefix is dropped from the id: color-logo.svg -> "logo".
    colorPrefix: 'color-',
  },

  fonts: {
    // Fonts from src/fonts are always built to .woff2 in dist/assets/fonts (sub-folders are kept).
    // Fonts to <link rel="preload"> on every page: paths relative to dist/assets/fonts, .woff2 names.
    // Preload only the 1-2 fonts used above the fold, e.g. ['inter/Inter-Regular.woff2'].
    // A name that is not built fails the build (prod) or is logged (dev).
    preload: fontPreload,
    // Keep only the listed characters (smaller files) of the fonts you ship complete, e.g. your
    // own .ttf. Applies to every font, woff2 included; with enabled: false, .woff2 files are
    // copied untouched and other formats are only converted.
    // Off by default: fonts already split by alphabet (Google Fonts / Fontsource files such as
    // manrope-variable-cyrillic-ext.woff2) must stay as they are, or characters would be cut.
    // When it is on, list such fonts in `exclude` (see below).
    subset: {
      enabled: false,
      // Source paths (relative to src/fonts) that start with one of these are never subset,
      // e.g. ['manrope/', 'unbounded/'] for fonts that are already split by alphabet
      exclude: [],
      // Unicode ranges to keep, as [from, to] code points
      ranges: [
        [0x20, 0x7e], // Basic Latin
        [0xa0, 0x17f], // Latin-1 Supplement + Latin Extended-A
        [0x400, 0x4ff], // Cyrillic (incl. Ukrainian)
        [0x2000, 0x206f], // General punctuation (dashes, quotes, ellipsis)
        [0x20a0, 0x20cf], // Currency symbols
        [0x2116, 0x2116], // №
        [0x2122, 0x2122], // ™
        [0x2212, 0x2212], // −
      ],
    },
    // Name table entries kept by the subsetter: copyright (0), license (13) and license URL (14)
    preserveNameIds: [0, 13, 14],
  },

  js: {
    // Prod output is minified only and named *.min.js; dev output is readable *.js
    minify: isProd,
    // Dev: linked sourcemaps (*.js.map) so DevTools show the original sources
    sourcemaps: isDev,
    // ESLint on src/js (rules: eslint.config.js).
    // Prod: errors fail the build. Dev (if enabled): errors are only logged.
    lint: {
      enabled: isProd,
    },
    // Dev: reload the page after a rebuild (JS cannot be injected like CSS)
    reload: true,
    // Plain <script defer> bundle (no type="module"). Syntax is lowered to the
    // "browserslist" targets from package.json, the same list Autoprefixer uses.
    format: 'iife',
  },
};
