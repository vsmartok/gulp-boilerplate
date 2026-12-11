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
};
