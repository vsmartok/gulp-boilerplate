import browserSync from 'browser-sync';

// One shared BrowserSync instance: serve.js starts it, tasks (css...) use it to inject changes.
// Outside of `npm run dev` it is never started, so server.active is false.
export const server = browserSync.create('starterkit');
