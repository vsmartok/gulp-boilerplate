// All project paths live here.
// Tasks import them from this file; no hardcoded paths inside tasks.

export const srcDir = 'src';
export const distDir = 'dist';

export const paths = {
  src: srcDir,
  dist: distDir,

  html: {
    // Nunjucks root: {% extends %} / {% include %} paths are resolved from here
    root: `${srcDir}/html`,
    // Entry points: each page file becomes a separate .html
    pages: `${srcDir}/html/pages/**/*.njk`,
    pagesBase: `${srcDir}/html/pages`,
    // Every *.json here becomes a template global named after the file:
    // data/site.json -> {{ site }}, data/footer-links.json -> {{ footerLinks }}
    dataDir: `${srcDir}/html/data`,
    // Watched in dev mode
    watch: [`${srcDir}/html/**/*.njk`, `${srcDir}/html/data/**/*.json`],
    dest: distDir,
  },

  css: {
    // Entry points: every top-level *.scss (style.scss -> css/style.css).
    // Partials (_*.scss) and sub-folders are only reached through @use.
    entries: `${srcDir}/css/*.scss`,
    // Watched in dev mode (partials included)
    watch: `${srcDir}/css/**/*.scss`,
    dest: `${distDir}/css`,
  },

  fonts: {
    root: `${srcDir}/fonts`,
    // Source formats: .woff2 is copied, the rest is converted to .woff2
    entries: `${srcDir}/fonts/**/*.{ttf,otf,woff,woff2}`,
    // Watched in dev mode
    watch: `${srcDir}/fonts/**/*`,
    dest: `${distDir}/fonts`,
  },

  js: {
    // Entry points: every top-level *.js (main.js -> js/main.js). Modules live in sub-folders
    // and are bundled through import.
    entries: `${srcDir}/js/*.js`,
    // Watched in dev mode and linted (modules included)
    watch: `${srcDir}/js/**/*.js`,
    dest: `${distDir}/js`,
  },
};
