// Modal windows on the native <dialog>: opening, closing and the animation, which is done with
// the Web Animations API so it works in every browser (no CSS @starting-style needed).
//
//   <button type="button" data-dialog-open="demo">Open</button>
//   <dialog class="dialog" id="demo" aria-labelledby="demo-title">
//     <div class="dialog__panel">
//       <button type="button" class="button button--icon dialog__close" data-dialog-close aria-label="Close">
//         <span aria-hidden="true">&times;</span>
//       </button>
//       <div class="dialog__body"><h2 id="demo-title">Title</h2> ... </div>
//     </div>
//   </dialog>
//
// - [data-dialog-open="id"] opens the dialog, [data-dialog-close] (or Esc, or a click on the
//   backdrop) closes it. data-dialog-close-on-backdrop="false" on the <dialog> turns the backdrop
//   click off.
// - Opening a dialog from inside another one closes the first.
// - The page scroll is locked while a dialog is open (see scroll-lock.js) and the focus goes back
//   to the button that opened it.
// - Animation: --dialog-duration ("0.25s", "250ms" or a number of ms), --dialog-offset ("1rem",
//   how far the panel slides) and --dialog-easing, read from CSS. No animation with
//   prefers-reduced-motion.
import { lockPageScroll, unlockPageScroll } from './scroll-lock.js';

const DEFAULT_DURATION = 250;
const DEFAULT_OFFSET = '1rem';

let initialized = false;
let activeDialog = null;
let openRequest = 0;

function cancelDialogAnimations(state) {
  state.animations.forEach((animation) => animation.cancel());
  state.animations = [];
}

// "0.25s" -> 250, "250ms" -> 250, "250" -> 250
function toMilliseconds(value, fallback) {
  const text = value.trim();
  const number = parseFloat(text);

  if (text === '' || !Number.isFinite(number)) return fallback;
  if (text.endsWith('ms')) return Math.max(0, number);
  if (text.endsWith('s')) return Math.max(0, number * 1000);

  return Math.max(0, number);
}

// Fades the backdrop (the background of the <dialog>) and slides the panel in or out.
// Resolves to true when the animation ran to the end (false: it was interrupted).
async function animateDialog(state, opening) {
  const dialog = state.element;
  const panel = dialog.querySelector(':scope > .dialog__panel');

  const dialogStyles = getComputedStyle(dialog);
  const panelStyles = getComputedStyle(panel);

  // Opening from the closed state starts from "invisible"; an interrupted animation (a dialog
  // closed while it was still opening, or the other way round) starts from the current look
  const fresh = opening && state.animations.length === 0;
  const offset = dialogStyles.getPropertyValue('--dialog-offset').trim() || DEFAULT_OFFSET;
  const hiddenTransform = `translateY(${offset})`;

  const from = {
    background: fresh ? 'transparent' : dialogStyles.backgroundColor,
    opacity: fresh ? '0' : panelStyles.opacity,
    transform: fresh ? hiddenTransform : panelStyles.transform,
  };

  cancelDialogAnimations(state);

  // With no animation running, the computed background is the one from the CSS: the backdrop
  const backdropColor = dialogStyles.backgroundColor;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reducedMotion
    ? 0
    : toMilliseconds(dialogStyles.getPropertyValue('--dialog-duration'), DEFAULT_DURATION);

  if (duration === 0) return true;

  const options = {
    duration,
    easing: dialogStyles.getPropertyValue('--dialog-easing').trim() || 'ease',
    fill: 'both',
  };

  const animations = [
    dialog.animate(
      [
        { backgroundColor: from.background },
        { backgroundColor: opening ? backdropColor : 'transparent' },
      ],
      options,
    ),
    panel.animate(
      [
        { opacity: from.opacity, transform: from.transform },
        {
          opacity: opening ? 1 : 0,
          transform: opening ? 'none' : hiddenTransform,
        },
      ],
      options,
    ),
  ];

  state.animations = animations;

  const results = await Promise.allSettled(animations.map((animation) => animation.finished));

  return (
    state.animations === animations && results.every((result) => result.status === 'fulfilled')
  );
}

async function open(dialog, trigger) {
  if (dialog === activeDialog?.element && !activeDialog.closing) return;

  if (!dialog.querySelector(':scope > .dialog__panel')) {
    console.warn("[Dialog] Missing '.dialog__panel'", dialog);

    return;
  }

  const request = (openRequest += 1);

  // Opened from a button inside another dialog: the focus goes back to the first button
  const returnFocus = activeDialog?.element.contains(trigger) ? activeDialog.returnFocus : trigger;
  const replacing = Boolean(activeDialog);

  if (replacing) {
    await close({ restoreFocus: false, unlockScroll: false });
  }

  // A newer open() call took over while the previous dialog was closing
  if (request !== openRequest) return;

  // When a dialog is replaced the page is already locked, so it is not locked a second time
  if (!replacing) lockPageScroll();

  const state = {
    element: dialog,
    returnFocus,
    animations: [],
    closing: false,
    closePromise: null,
    closeOptions: null,
  };

  activeDialog = state;

  dialog.showModal();

  const completed = await animateDialog(state, true);

  // Drop the finished animation so its end state does not stick to the elements
  if (completed && activeDialog === state && !state.closing) {
    cancelDialogAnimations(state);
  }
}

async function close({ restoreFocus = true, unlockScroll = true } = {}) {
  if (!activeDialog) return Promise.resolve();

  const state = activeDialog;

  if (state.closing) {
    state.closeOptions.restoreFocus &&= restoreFocus;
    state.closeOptions.unlockScroll &&= unlockScroll;

    return state.closePromise;
  }

  state.closing = true;
  state.closeOptions = { restoreFocus, unlockScroll };

  state.closePromise = (async () => {
    // A dialog closed in another way (<form method="dialog">) is already shut: nothing to animate
    const completed = state.element.open ? await animateDialog(state, false) : true;

    // Interrupted: the dialog was opened again while it was closing
    if (!completed || activeDialog !== state) return;

    activeDialog = null;

    if (state.element.open) state.element.close();

    cancelDialogAnimations(state);

    if (state.closeOptions.unlockScroll) unlockPageScroll();

    if (state.closeOptions.restoreFocus && state.returnFocus?.isConnected) {
      state.returnFocus.focus({ preventScroll: true });
    }
  })();

  return state.closePromise;
}

export function initDialogs() {
  if (initialized) return;

  document.querySelectorAll('dialog.dialog').forEach((dialog) => {
    // A click closes the dialog only when it started and ended on the backdrop, so selecting
    // text in the panel and releasing the mouse outside does not close it
    let backdropPress = false;

    dialog.addEventListener('pointerdown', (event) => {
      backdropPress = event.isPrimary && event.button === 0 && event.target === dialog;
    });

    dialog.addEventListener('pointerup', (event) => {
      backdropPress = backdropPress && event.target === dialog;
    });

    dialog.addEventListener('pointercancel', () => {
      backdropPress = false;
    });

    dialog.addEventListener('click', (event) => {
      const shouldClose = backdropPress && event.target === dialog;
      backdropPress = false;

      if (
        shouldClose &&
        activeDialog?.element === dialog &&
        dialog.dataset.dialogCloseOnBackdrop !== 'false'
      ) {
        close();
      }
    });

    // Esc: close with the animation instead of the instant native close
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();

      if (activeDialog?.element === dialog) close();
    });

    // Closed by dialog.close() or a <form method="dialog">: clean up (scroll, focus)
    dialog.addEventListener('close', () => {
      if (activeDialog?.element === dialog && !dialog.open) close();
    });
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const openButton = event.target.closest('[data-dialog-open]');

    if (openButton) {
      const dialog = document.getElementById(openButton.dataset.dialogOpen);

      if (!(dialog instanceof HTMLDialogElement) || !dialog.matches('.dialog')) {
        console.warn('[Dialog] Check the id of the dialog', openButton);

        return;
      }

      open(dialog, openButton);

      return;
    }

    const closeButton = event.target.closest('[data-dialog-close]');

    if (closeButton && activeDialog?.element === closeButton.closest('dialog.dialog')) {
      close();
    }
  });

  initialized = true;
}
