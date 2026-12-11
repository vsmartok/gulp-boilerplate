export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Self-contained HTML page shown in the browser when a build step fails in dev.
// It has a <body>, so BrowserSync injects its live-reload script and the page
// refreshes by itself once the error is fixed.
export function renderErrorOverlay({ title, source, message }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Build error - ${escapeHtml(title)}</title>
  <style>
    body { margin: 0; padding: 32px; background: #16181d; color: #f3f4f6; font: 14px/1.5 ui-monospace, Menlo, Consolas, monospace; }
    .overlay { max-width: 900px; margin: 0 auto; padding: 24px; background: #1f232b; border: 1px solid #ef4444; border-top-width: 4px; border-radius: 8px; }
    h1 { margin: 0 0 8px; font-size: 20px; color: #fca5a5; }
    .source { margin: 0 0 16px; color: #9ca3af; }
    pre { margin: 0; padding: 16px; background: #111318; border-radius: 6px; white-space: pre-wrap; word-break: break-word; color: #fecaca; }
  </style>
</head>
<body>
  <div class="overlay">
    <h1>${escapeHtml(title)}</h1>
    <p class="source">${escapeHtml(source)}</p>
    <pre>${escapeHtml(message)}</pre>
  </div>
</body>
</html>
`;
}
