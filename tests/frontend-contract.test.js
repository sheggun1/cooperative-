const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('assets/js/app.js', 'utf8');
const css = fs.readFileSync('assets/css/app.css', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const worker = fs.readFileSync('service-worker.js', 'utf8');
const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));

test('every frontend JavaScript DOM selector has a matching HTML element', () => {
  const ids = new Set([...html.matchAll(new RegExp('id="([^"]+)"', 'g'))].map(m => m[1]));
  const selectors = [...new Set([...app.matchAll(new RegExp("\\$\\('#([^']+)'\\)", 'g'))].map(m => m[1]))];
  assert.ok(selectors.length >= 40, 'expected dashboard and workflow controls to be present');
  for (const id of selectors) assert.ok(ids.has(id), 'missing HTML element #' + id);
});

test('workflow data-entry uses the accessible in-app dialog instead of browser prompts', () => {
  assert.ok(html.includes('<dialog id="inputDialog"'));
  assert.ok(html.includes('id="inputDialogValue"'));
  assert.ok(app.includes('async function ask(message)'));
  assert.ok(app.includes('await ask('));
  assert.ok(app.includes('await ask('));
  assert.ok(app.includes('if(!window.HTMLDialogElement)return window.prompt(message)'));
  assert.ok(css.includes('.input-dialog::backdrop'));
});

test('PWA manifest has a named install icon and offline shell caches it', () => {
  assert.equal(manifest.name, 'Staff Cooperative Portal');
  assert.ok(manifest.icons.some(icon => icon.src === 'assets/icons/cooperative.svg'));
  assert.ok(worker.includes('coop-shell-v7'));
  assert.ok(worker.includes('./assets/icons/cooperative.svg'));
  assert.ok(fs.existsSync('assets/icons/cooperative.svg'));
});

test('Vercel static hosting config has baseline security headers and config cache protection', () => {
  assert.equal(vercel.cleanUrls, true);
  const allHeaders = vercel.headers.flatMap(rule => rule.headers);
  for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    assert.ok(allHeaders.some(header => header.key === key), 'missing header ' + key);
  }
  assert.ok(vercel.headers.some(rule => rule.source === '/assets/js/config.js' && rule.headers.some(h => h.key === 'Cache-Control' && h.value === 'no-store')));
});

test('login and registration password fields have working show-password toggles', () => {
  assert.ok(html.includes('data-toggle-password="password"'));
  assert.ok(html.includes('data-toggle-password="regPassword"'));
  assert.ok(app.includes("field.type=toggle.checked?'text':'password'"));
  assert.ok(css.includes('.show-password'));
});


test('financial report offers date filters and CSV export controls', () => {
  assert.ok(html.includes('id="reportFrom"'));
  assert.ok(html.includes('id="reportTo"'));
  assert.ok(app.includes("data-action==='export-financial-report'") || app.includes("kind==='export-financial-report'"));
  assert.ok(app.includes('cooperative-financial-report.csv'));
});
