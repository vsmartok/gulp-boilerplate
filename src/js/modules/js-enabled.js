// Adds the "js" class to <html>, so CSS can tell "scripts are running" from "no JS".
export function markJsEnabled() {
  document.documentElement.classList.add('js');
}
