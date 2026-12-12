// Locks the page scroll (a modal dialog, a mobile menu...) and restores the scroll position.
// Calls are counted: the page is unlocked when every lockPageScroll() has its unlockPageScroll().
// The page is fixed in place with position: fixed (works on old iOS, where overflow: hidden does
// not stop the scroll), and the width of the scrollbar is added as a padding so nothing jumps.

let scrollState = null;
let scrollCount = 0;

export function lockPageScroll() {
  scrollCount += 1;
  if (scrollCount > 1) return;

  const root = document.documentElement;
  const { body } = document;

  const { scrollX, scrollY } = window;
  const scrollbarWidth = window.innerWidth - root.clientWidth;
  const bodyPaddingRight = parseFloat(getComputedStyle(body).paddingRight);

  // Inline styles the page already had, to put them back on unlock
  const savedStyles = [
    [root, ['overflow', 'scroll-behavior']],
    [body, ['position', 'top', 'left', 'width', 'padding-right']],
  ].flatMap(([element, properties]) =>
    properties.map((property) => ({
      element,
      property,
      value: element.style.getPropertyValue(property),
      priority: element.style.getPropertyPriority(property),
    })),
  );

  scrollState = { scrollX, scrollY, savedStyles };

  root.style.setProperty('overflow', 'hidden');

  body.style.setProperty('position', 'fixed');
  body.style.setProperty('top', `${-scrollY}px`);
  body.style.setProperty('left', `${-scrollX}px`);
  body.style.setProperty('width', '100%');

  if (scrollbarWidth > 0) {
    body.style.setProperty('padding-right', `${bodyPaddingRight + scrollbarWidth}px`);
  }
}

export function unlockPageScroll() {
  if (scrollCount === 0) return;

  scrollCount -= 1;
  if (scrollCount > 0) return;

  const root = document.documentElement;
  const { scrollX, scrollY, savedStyles } = scrollState;

  savedStyles.forEach(({ element, property, value, priority }) => {
    if (value) {
      element.style.setProperty(property, value, priority);
    } else {
      element.style.removeProperty(property);
    }
  });

  const savedScrollBehavior = savedStyles.find(
    ({ element, property }) => element === root && property === 'scroll-behavior',
  );

  // Jump back at once, even if the page has scroll-behavior: smooth
  root.style.setProperty('scroll-behavior', 'auto', 'important');
  window.scrollTo(scrollX, scrollY);

  if (savedScrollBehavior.value) {
    root.style.setProperty(
      'scroll-behavior',
      savedScrollBehavior.value,
      savedScrollBehavior.priority,
    );
  } else {
    root.style.removeProperty('scroll-behavior');
  }

  scrollState = null;
}
