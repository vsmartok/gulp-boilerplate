// Entry point: bundled into dist/assets/js/main.js (dev) or main.min.js (prod).
// Every top-level *.js in src/js is a separate entry; put modules in sub-folders and import them.
import { initAccordions } from './modules/accordion.js';
import { initDialogs } from './modules/dialog.js';
import { markJsEnabled } from './modules/js-enabled.js';
import { initMenus } from './modules/menu.js';

markJsEnabled();

document.addEventListener('DOMContentLoaded', () => {
  // Initialize page modules here
  initAccordions();
  initDialogs();
  initMenus();
});
