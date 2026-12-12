// The build mode is defined by NODE_ENV (see scripts in package.json):
//   npm run dev   -> development
//   npm run build -> production
export const isProd = process.env.NODE_ENV === 'production';
export const isDev = !isProd;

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
      // Stylesheet extension: <link href="css/style{{ cssExt }}">
      cssExt: isProd ? '.min.css' : '.css',
      // Script extension: <script src="js/main{{ jsExt }}" defer>
      jsExt: isProd ? '.min.js' : '.js',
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
