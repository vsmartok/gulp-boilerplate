// Accordions: a list of buttons that show and hide their panels. The height is animated with the
// Web Animations API, so it works in every browser.
//
//   <div class="accordion" data-accordion="single">
//     <div class="accordion__item">
//       <h3 class="accordion__heading">
//         <button type="button" class="accordion__trigger" id="faq-1-trigger"
//                 aria-expanded="false" aria-controls="faq-1-panel">
//           <span>Question</span>
//           <span class="accordion__icon" aria-hidden="true"></span>
//         </button>
//       </h3>
//       <section class="accordion__panel" id="faq-1-panel" aria-labelledby="faq-1-trigger">
//         <div class="accordion__content">Answer</div>
//       </section>
//     </div>
//   </div>
//
// - data-accordion="single" keeps one panel open at a time; "multiple" (or no value) lets any
//   number be open. aria-expanded="true" on a button opens its panel from the start.
// - No "hidden" in the markup: without JS every panel is visible (the CSS hides the closed ones
//   only when scripts run), and this module sets "hidden" and "inert" on the closed panels.
// - A panel that gets closed while the focus is inside it passes the focus to its button.
// - Animation: --accordion-duration ("0.25s" or "250ms") and --accordion-easing, read from CSS.
//   No animation with prefers-reduced-motion.
import { prefersReducedMotion, toMilliseconds } from './motion.js';

const DEFAULT_DURATION = 250;

const initialized = new WeakSet();
const running = new WeakMap(); // panel -> the animation in progress

// Opens or closes the panel. The state (aria-expanded, inert) changes at once, the height follows.
function setExpanded({ trigger, panel }, expanded) {
  trigger.setAttribute('aria-expanded', String(expanded));

  // inert goes first when closing: the links of a closing panel are not reachable anymore
  if (!expanded && panel.contains(document.activeElement)) {
    trigger.focus({ preventScroll: true });
  }

  panel.inert = !expanded;

  animatePanel(panel, expanded);
}

function animatePanel(panel, expanded) {
  const previous = running.get(panel);

  // An interrupted animation continues from the height the panel has right now
  const startHeight = panel.hidden ? 0 : panel.getBoundingClientRect().height;

  previous?.cancel();
  running.delete(panel);

  if (expanded) panel.hidden = false;

  const endHeight = expanded ? panel.getBoundingClientRect().height : 0;

  const styles = getComputedStyle(panel);
  const duration = prefersReducedMotion()
    ? 0
    : toMilliseconds(styles.getPropertyValue('--accordion-duration'), DEFAULT_DURATION);

  if (duration === 0 || startHeight === endHeight) {
    panel.hidden = !expanded;

    return;
  }

  // The panel is clipped only while it moves: a focus ring inside it is not cut off at rest
  panel.style.overflow = 'hidden';

  const animation = panel.animate([{ height: `${startHeight}px` }, { height: `${endHeight}px` }], {
    duration,
    easing: styles.getPropertyValue('--accordion-easing').trim() || 'ease',
    fill: 'both',
  });

  running.set(panel, animation);

  animation.finished.then(
    () => {
      // A newer animation took over: it cleans up itself
      if (running.get(panel) !== animation) return;

      running.delete(panel);
      panel.hidden = !expanded;
      panel.style.overflow = '';
      animation.cancel();
    },
    () => {
      // Cancelled by the next click: nothing to do
    },
  );
}

function initAccordion(root) {
  if (initialized.has(root)) return;

  const items = [...root.querySelectorAll(':scope > .accordion__item')].flatMap((item) => {
    const trigger = item.querySelector(':scope > .accordion__heading .accordion__trigger');
    const panel = item.querySelector(':scope > .accordion__panel');

    if (!trigger || !panel) {
      console.warn("[Accordion] An item needs '.accordion__trigger' and '.accordion__panel'", item);

      return [];
    }

    return [{ trigger, panel }];
  });

  const single = root.dataset.accordion === 'single';

  items.forEach((item) => {
    const expanded = item.trigger.getAttribute('aria-expanded') === 'true';

    item.panel.hidden = !expanded;
    item.panel.inert = !expanded;

    item.trigger.addEventListener('click', () => {
      const expand = item.trigger.getAttribute('aria-expanded') !== 'true';

      if (expand && single) {
        items
          .filter(
            (other) => other !== item && other.trigger.getAttribute('aria-expanded') === 'true',
          )
          .forEach((other) => setExpanded(other, false));
      }

      setExpanded(item, expand);
    });
  });

  // From now on the closed panels are hidden by "hidden", not by the pre-JS rule in the CSS
  root.setAttribute('data-accordion-ready', '');
  initialized.add(root);
}

export function initAccordions() {
  document.querySelectorAll('.accordion').forEach(initAccordion);
}
