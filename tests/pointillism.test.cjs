const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { generate, destination } = require('../scripts/build-archive.cjs');

function homepage(t, hash = '') {
  const dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), {
    url: 'https://jlsteenwyk.com/' + hash, runScripts: 'outside-only', pretendToBeVisual: true
  });
  t.after(() => dom.window.close());
  const { window } = dom;
  // jsdom parses the no-script styles even though we evaluate the site code below.
  window.document.querySelector("noscript")?.remove();
  window.scrollTo = () => {};
  window.matchMedia = () => ({ matches: true });
  window.HTMLCanvasElement.prototype.getContext = () => ({
    save() {}, restore() {}, translate() {}, rotate() {}, setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}
  });
  window.Path2D = class { arc() {} lineTo() {} };
  const scripts = window.document.querySelectorAll('script[src^="assets/pointillism/"]');
  window.eval(Array.from(scripts, el => fs.readFileSync(el.getAttribute('src'), 'utf8')).join('\n'));
  return window;
}

test('archive matches the static pages', () => {
  assert.equal(fs.readFileSync(destination, 'utf8') === generate(), true, 'Run npm run build:archive');
});

test('menu retains all destinations, closes outside and returns focus on Escape', t => {
  const w = homepage(t);
  const d = w.document;
  const button = d.querySelector('.toggle');
  assert.deepEqual(Array.from(d.querySelectorAll('#links a'), a => a.hash),
    ['#research','#software','#publications','#news','#resources']);
  button.click();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  d.querySelector('#links a').focus();
  d.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape'}));
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(d.activeElement, button);
  button.click();
  d.body.click();
  assert.equal(button.getAttribute('aria-expanded'), 'false');
});

test('old research anchors open the illustrated research page', t => {
  for (const hash of ['#content', '#ResearchInterests']) {
    const w = homepage(t, hash);
    assert.equal(w.document.querySelector('#detail h1').textContent, 'Research');
    assert.equal(w.document.querySelectorAll('.reading a').length, 4);
  }
});

test('publication search combines term, year and type and exposes author details', t => {
  const w = homepage(t, '#publications');
  const d = w.document;
  const form = d.querySelector('#filter');
  const total = d.querySelectorAll('#papers article').length;
  assert.ok(total > 100);
  form.elements.query.value = 'protein language models';
  form.elements.type.value = 'Preprints';
  form.elements.year.value = '2026';
  form.dispatchEvent(new w.Event('input'));
  assert.ok(d.querySelectorAll('#papers article').length < total);
  assert.match(d.querySelector('#papers').textContent, /Structure tokens sharpen/);
  assert.match(d.querySelector('details').textContent, /Steenwyk/);
  form.elements.year.value = '2016';
  form.dispatchEvent(new w.Event('input'));
  assert.equal(d.querySelectorAll('#papers article').length, 0);
});

test('the work link targets a real section and reduced motion disables smooth scrolling', t => {
  const d = homepage(t).document;
  assert.equal(d.querySelector('.primary').hash, '#work');
  assert.ok(d.getElementById('work'));
  const css = fs.readFileSync('assets/pointillism/site.css', 'utf8');
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*{\s*:root\s*{scroll-behavior:auto/);
});
