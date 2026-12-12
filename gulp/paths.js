// All project paths live here.
// Tasks import them from this file; no hardcoded paths inside tasks.

export const srcDir = 'src';
export const distDir = 'dist';
// Static assets of the site (css, js, fonts, design images, sprite). Content images are not here.
export const assetsDir = `${distDir}/assets`;

export const paths = {
  src: srcDir,
  dist: distDir,
  assets: assetsDir,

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
    // Entry points: every top-level *.scss (style.scss -> assets/css/style.css).
    // Partials (_*.scss) and sub-folders are only reached through @use.
    entries: `${srcDir}/css/*.scss`,
    // Watched in dev mode (partials included)
    watch: `${srcDir}/css/**/*.scss`,
    dest: `${assetsDir}/css`,
  },

  // Image folders: design images (img) and content images (uploads).
  // Each one keeps its structure in dist:
  //   src/img -> dist/assets/img, src/uploads/images -> dist/uploads/images
  images: [
    { name: 'img', src: `${srcDir}/img`, dest: `${assetsDir}/img` },
    { name: 'uploads', src: `${srcDir}/uploads/images`, dest: `${distDir}/uploads/images` },
  ],
  // Watched in dev mode
  imagesWatch: [`${srcDir}/img/**/*`, `${srcDir}/uploads/images/**/*`],

  // Content videos: copied as they are, src/uploads/videos -> dist/uploads/videos
  videos: {
    src: `${srcDir}/uploads/videos`,
    // Watched in dev mode
    watch: `${srcDir}/uploads/videos/**/*`,
    dest: `${distDir}/uploads/videos`,
  },

  // Build cache (not tracked by git): converted images are reused between builds
  cache: {
    images: '.cache/images',
  },

  fonts: {
    root: `${srcDir}/fonts`,
    // Source formats: .woff2 is copied, the rest is converted to .woff2
    entries: `${srcDir}/fonts/**/*.{ttf,otf,woff,woff2}`,
    // Watched in dev mode
    watch: `${srcDir}/fonts/**/*`,
    dest: `${assetsDir}/fonts`,
  },

  js: {
    // Entry points: every top-level *.js (main.js -> assets/js/main.js). Modules live in
    // sub-folders and are bundled through import.
    entries: `${srcDir}/js/*.js`,
    // Watched in dev mode and linted (modules included)
    watch: `${srcDir}/js/**/*.js`,
    dest: `${assetsDir}/js`,
  },

  public: {
    // Copied as is to the site root: src/public/robots.txt -> dist/robots.txt,
    // src/public/data/a.json -> dist/data/a.json
    src: `${srcDir}/public`,
    // Watched in dev mode
    watch: `${srcDir}/public/**/*`,
    dest: distDir,
  },

  sprite: {
    // One icon per .svg file (sub-folders allowed)
    src: `${srcDir}/icons`,
    entries: `${srcDir}/icons/**/*.svg`,
    // Watched in dev mode
    watch: `${srcDir}/icons/**/*.svg`,
    // Output: dist/assets/sprite.svg
    dest: assetsDir,
    file: 'sprite.svg',
  },
};
