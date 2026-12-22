const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const scriptPath = 'assets/js/analytics.js';
const source = fs.readFileSync(scriptPath, 'utf8');
const id = 'G-5H7WP3X0XX';

function run(url, options = {}) {
  const scripts = [];
  const window = { 'ga-disable-G-5H7WP3X0XX': options.disabled };
  if (options.landing) window.performance = {
    getEntriesByType: type => type === 'navigation' ? [{ name: options.landing }] : []
  };
  window.self = window;
  window.top = options.embedded ? {} : window;
  const document = {
    createElement: name => ({ name }),
    head: { appendChild: element => scripts.push(element) },
    referrer: 'https://jlsteenwyk.com/search.html?q=private#value'
  };
  const context = { window, document, location: new URL(url), URL, navigator: options };
  vm.runInNewContext(source, context);
  vm.runInNewContext(source, context);
  return { scripts, commands: window.dataLayer || [] };
}

test('GA4 initializes once with a grouped, sanitized page view', () => {
  for (const [route, group] of [
    ['/', 'Personal website'], ['/tutorials/seqs_to_tree.html', 'Personal website'],
    ['/aura/skills/', 'Aura'], ['/iris/', 'Iris'], ['/PhyKIT/reference/', 'PhyKIT'],
    ['/ClipKIT/', 'ClipKIT'], ['/orthosnap/', 'OrthoSNAP']
  ]) {
    const base = 'https://jlsteenwyk.com' + route;
    const { scripts, commands } = run(base + '?q=private&utm_source=paper#trace');
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + id);
    assert.equal(scripts[0].async, true);
    assert.deepEqual(commands.map(c => c[0]).join(','), 'js,config');
    assert.equal(commands[1][1], id);
    const config = commands[1][2];
    assert.equal(config.page_location, base + '?utm_source=paper');
    assert.equal(config.page_referrer, 'https://jlsteenwyk.com/search.html');
    assert.equal(config.content_group, group);
    assert.equal(config.allow_google_signals, false);
    assert.equal(config.allow_ad_personalization_signals, false);
  }
  assert.equal(run('https://jlsteenwyk.com/iris/index.html').commands[1][2].page_location,
    'https://jlsteenwyk.com/iris/');
});

test('campaign attribution survives catalog filters that rewrite the URL before the tag loads', () => {
  const base = 'https://jlsteenwyk.com/aura/skills/';
  const { commands } = run(base + '?q=logo', {
    landing: base + '?utm_source=paper&q=original&utm_medium=print#brief'
  });
  assert.equal(commands[1][2].page_location, base + '?utm_source=paper&utm_medium=print');
});

test('local, private, embedded and opted-out views do not contact Analytics', () => {
  const cases = ['file:///tmp/index.html', 'http://localhost:8000/', 'http://127.0.0.1:8000/',
    'https://example.org/', 'https://jlsteenwyk.com/portal/page.html',
    'https://jlsteenwyk.com/capo/', 'https://jlsteenwyk.com/scientific-visualization-skills/'];
  for (const url of cases) assert.equal(run(url).scripts.length, 0, url);
  for (const options of [{ embedded: true }, { globalPrivacyControl: true }, { doNotTrack: '1' }, { disabled: true }]) {
    const { scripts, commands } = run('https://jlsteenwyk.com/iris/', options);
    assert.equal(scripts.length + commands.length, 0);
  }
});

test('all public HTML includes the shared tag once, excluding private pages, Capo and redirects', () => {
  const directories = ['.', 'blog', 'capo', 'evo_goodreads', 'example_pages', 'news_announcements',
    'portal', 'scientific-visualization-skills', 'tutorials'];
  for (const directory of directories) {
    for (const name of fs.readdirSync(directory).filter(f => f.endsWith('.html'))) {
      const file = path.join(directory, name);
      const html = fs.readFileSync(file, 'utf8');
      const dom = new JSDOM(html);
      try {
        const doc = dom.window.document;
        assert.doesNotMatch(html, /UA-\d+-\d+|googletagmanager\.com\/gtag\/js/, file);
        const skip = ['portal', 'capo'].includes(directory) || doc.querySelector('meta[http-equiv="refresh" i]');
        const scripts = doc.querySelectorAll('script[src$="/analytics.js"]');
        assert.equal(scripts.length, skip ? 0 : 1, file);
        if (!skip) {
          assert.equal(scripts[0].parentElement, doc.head, file);
          assert.equal(path.join(directory, scripts[0].getAttribute('src')), scriptPath, file);
        }
      } finally {
        dom.window.close();
      }
    }
  }
});
