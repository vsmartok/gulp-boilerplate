// Mobile menu: opens and closes the slide-in panel of the header (the look is in layout/_header.scss).
//
//   <button type="button" data-menu-toggle="header-panel" aria-controls="header-panel" aria-expanded="false">
//   <div class="header__panel" id="header-panel"> ... </div>
//
// - A click on the button sets aria-expanded on it and data-open on the panel (CSS reads that).
// - Esc, a click on the backdrop (the panel itself) or on a link inside it closes the menu, and so
//   does a window resized so wide that the button is hidden (the menu is a plain block there).
// - The page scroll is locked meanwhile (scroll-lock.js, shared with the dialogs) and the rest of
//   the page (everything in <body> except the header) is made inert, so the keyboard stays in
//   the menu. The focus goes back to the button on close.
import { lockPageScroll, unlockPageScroll } from './scroll-lock.js';

let initialized = false;
let active = null; // { toggle, panel, inerted }

function open(toggle, panel) {
  if (active) return;

  lockPageScroll();

  // Only what is not inert already, so that closing does not wake up something that was asleep
  const inerted = [...document.body.children].filter(
    (element) => !element.contains(panel) && element.tagName !== 'SCRIPT' && !element.inert,
  );
  inerted.forEach((element) => {
    element.inert = true;
  });

  panel.setAttribute('data-open', '');
  toggle.setAttribute('aria-expanded', 'true');

  active = { toggle, panel, inerted };
}

function close({ restoreFocus = true } = {}) {
  if (!active) return;

  const { toggle, panel, inerted } = active;
  active = null;

  panel.removeAttribute('data-open');
  toggle.setAttribute('aria-expanded', 'false');

  inerted.forEach((element) => {
    element.inert = false;
  });

  unlockPageScroll();

  if (restoreFocus) toggle.focus({ preventScroll: true });
}

export function initMenus() {
  if (initialized) return;

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const toggle = event.target.closest('[data-menu-toggle]');

    if (toggle) {
      const panel = document.getElementById(toggle.dataset.menuToggle);

      if (!panel) {
        console.warn('[Menu] Check the id of the panel', toggle);

        return;
      }

      if (active) close();
      else open(toggle, panel);

      return;
    }

    if (!active) return;

    if (event.target === active.panel) {
      close();
    } else if (active.panel.contains(event.target) && event.target.closest('a[href]')) {
      // The link leads somewhere (or to an anchor): do not pull the focus back to the button
      close({ restoreFocus: false });
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && active) close();
  });

  // Where the button is hidden (a wide window) the menu is a plain block: nothing to keep open
  window.addEventListener('resize', () => {
    if (active && getComputedStyle(active.toggle).display === 'none') {
      close({ restoreFocus: false });
    }
  });

  initialized = true;
}
