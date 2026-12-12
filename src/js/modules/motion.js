// Helpers shared by the modules that animate with the Web Animations API (dialog, accordion).

// Reads a duration from CSS: "0.25s" -> 250, "250ms" -> 250, "250" -> 250.
// An empty or invalid value gives the fallback.
export function toMilliseconds(value, fallback) {
  const text = value.trim();
  const number = parseFloat(text);

  if (text === '' || !Number.isFinite(number)) return fallback;
  if (text.endsWith('ms')) return Math.max(0, number);
  if (text.endsWith('s')) return Math.max(0, number * 1000);

  return Math.max(0, number);
}

// True when the user asked the system for less motion: animations must not run then.
export function prefersReducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
