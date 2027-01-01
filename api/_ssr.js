// The page's own content as HTML, before any code runs in the browser (site audit, 2027-01-01). Runs the app script from
// index.html in a sandbox with stand-ins for the browser, at phone width, and returns what it draws, so the text can
// never drift from the site. The browser then draws the page again over it. Returns '' if anything goes wrong.
const fs = require('fs'), path = require('path'), vm = require('vm');
process.env.NODE_ENV = process.env.NODE_ENV || 'production';   // the quiet, faster React
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server'), htm = require('htm');

const SITE = 'https://www.cozytextureart.com', PHONE = {w: 390, h: 844};
let cache = {};
const script = (key, code) => (cache[key] && cache[key].code === code ? cache[key] : (cache[key] = {code, s: new vm.Script(code, {filename: key})})).s;
const noop = () => {};
const store = () => ({getItem: () => null, setItem: noop, removeItem: noop});

function renderBody(html, pathname) {
  try {
    const app = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('ReactDOM.createRoot'));
    if (!app) return '';
    let tree = null;
    const u = new URL(pathname, SITE), el = () => ({style: {}, setAttribute: noop, appendChild: noop, addEventListener: noop});
    const win = {React, htm, ReactDOM: {createRoot: () => ({render: t => { tree = t; }})}, innerWidth: PHONE.w, innerHeight: PHONE.h, TRACKING: false, POSTHOG_KEY: '',
      location: {href: u.href, pathname: u.pathname, search: '', hash: '', origin: SITE, hostname: u.hostname, host: u.host}, history: {replaceState: noop, pushState: noop},
      localStorage: store(), sessionStorage: store(), navigator: {userAgent: '', language: 'en-IN', languages: ['en-IN']}, matchMedia: () => ({matches: false, addEventListener: noop}),
      document: {getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, addEventListener: noop, head: el(), body: el(), documentElement: el(), cookie: '', title: ''},
      addEventListener: noop, removeEventListener: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop, requestAnimationFrame: noop, cancelAnimationFrame: noop,
      fetch: () => new Promise(noop), URL, URLSearchParams, AbortSignal, console};
    win.window = win;
    vm.createContext(win);
    for (const f of ['artworks.js', 'policies.js']) script(f, fs.readFileSync(path.join(process.cwd(), 'data', f), 'utf8')).runInContext(win);
    script('app', app).runInContext(win);
    return tree ? renderToStaticMarkup(tree) : '';
  } catch (e) { console.error('ssr', pathname, e); return ''; }
}
module.exports = {renderBody};
