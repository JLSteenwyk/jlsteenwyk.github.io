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
    querySelector: selector => selector === 'link[rel="canonical"]' && options.canonical
      ? { href: options.canonical } : null,
    createElement: name => ({ name }),
    head: { appendChild: element => scripts.push(element) },
    addEventListener() {},
    referrer: options.referrer ?? 'https://jlsteenwyk.com/search.html?q=private#value'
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
    const transition = group !== 'Personal website';
    assert.equal(commands.map(c => c[0]).join(','), transition ? 'js,config,event' : 'js,config');
    if (transition) {
      assert.equal(commands[2][1], 'project_transition');
      assert.equal(commands[2][2].content_id, 'Personal website → ' + group);
    }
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

test('extensionless aliases share a GA4 page path without losing campaign attribution', () => {
  const root = 'https://jlsteenwyk.com';
  for (const [request, canonical, expected] of [
    ['/software', '/software.html', '/software.html'],
    ['/publications.html', '/publications.html', '/publications.html'],
    ['/index', '/', '/'],
    ['/iris/cns', '/iris/cns.html', '/iris/cns.html'],
    ['/iris/', '/iris/', '/iris/'],
    ['/PhyKIT/about/', '/PhyKIT/about/index.html', '/PhyKIT/about/'],
    ['/aura/docs/read/aura-assets.html', '/aura/skills/aura-assets/', '/aura/docs/read/aura-assets.html'],
    ['/news', 'https://other.example/news.html', '/news']
  ]) {
    const { commands } = run(root + request + '?utm_source=chatgpt.com&q=hidden#fragment', {
      canonical: new URL(canonical, root).href, referrer: 'https://chatgpt.com/'
    });
    assert.equal(commands.length, 2);
    assert.equal(commands[1][2].page_location, root + expected + '?utm_source=chatgpt.com');
    assert.equal(commands[1][2].page_referrer, 'https://chatgpt.com/');
  }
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

test('project arrivals require two different public groups on this host', () => {
  const root = 'https://jlsteenwyk.com/';
  for (const [to, from, expected] of [
    ['', 'iris/joint.html', 'Iris → Personal website'],
    ['PhyKIT/', 'ClipKIT/', 'ClipKIT → PhyKIT'],
    ['iris/joint.html', 'iris/', null], ['index.html', 'resources.html', null],
    ['iris/', 'capo/', null], ['ClipKIT/', 'portal/dashboard.html', null],
    ['iris/', 'scientific-visualization-skills/', null]
  ]) {
    const { commands } = run(root + to, { referrer: root + from + '?q=private#secret' });
    const events = commands.filter(c => c[0] === 'event');
    assert.equal(events.length, expected ? 1 : 0);
    if (expected) assert.equal(events[0][2].content_id, expected);
    assert.doesNotMatch(JSON.stringify(commands), /private|secret|portal|capo|scientific-visualization-skills/);
  }
  for (const referrer of ['', 'https://example.org/iris/']) {
    assert.equal(run(root, { referrer }).commands.length, 2);
  }
});

function tracked(file) {
  const { window } = new JSDOM(fs.readFileSync(file, 'utf8'), {
    url: 'https://jlsteenwyk.com/' + file + '?q=do-not-log#private', runScripts: 'outside-only'
  });
  window.eval(source);
  window.eval(source);
  // Let analytics observe the click before blocking actual browser navigation.
  window.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); });
  return { window, doc: window.document,
    events: () => window.dataLayer.filter(c => c[0] === 'event').map(c => [c[1], c[2].content_id, c[2].method]) };
}

test('all 20 directory links, demos, project pages and details have stable tool identifiers', () => {
  const { window, doc, events } = tracked('software.html');
  try {
    for (const a of doc.querySelectorAll('#all-tools a')) a.click();
    assert.equal(new Set(events().map(e => e[1])).size, 20);
    const radio = doc.querySelector('#iris input:not(:checked)');
    radio.click();
    doc.querySelector('#PhyKIT a.primary').click();
    const details = doc.querySelector('#BioKIT details');
    details.open = true;
    details.dispatchEvent(new window.Event('toggle'));
    assert.deepEqual([...events()].slice(-3), [
      ['tool_explore', 'Iris', 'example'], ['tool_explore', 'PhyKIT', 'project_link'],
      ['tool_explore', 'BioKIT', 'details']
    ]);
    assert.equal(events().length, 23);
    window['ga-disable-' + id] = true;
    doc.querySelector('#iris a.primary').click();
    assert.equal(events().length, 23);
    assert.doesNotMatch(JSON.stringify(window.dataLayer), /do-not-log|private/);
  } finally { window.close(); }
});

test('paper analytics only include genuine publication links and summaries, never search terms', () => {
  const { window, doc, events } = tracked('publications.html');
  try {
    const query = doc.querySelector('[name=query]');
    query.value = 'unreported query';
    query.dispatchEvent(new window.Event('change', { bubbles: true }));
    const a = doc.querySelector('#paper-31 .pub-title a');
    a.search = '?ref=unreported';
    a.hash = '#secret';
    a.click();
    doc.querySelector('.cover[href$="_Yeast.pdf"] img').click();
    const summary = doc.querySelector('#paper-31 .paper-summary');
    summary.open = true;
    summary.dispatchEvent(new window.Event('toggle'));
    const event = ['paper_pdf_click', '2021_Steenwyk_Yeast.pdf', 'link'];
    assert.deepEqual([...events()], [event, event, ['paper_summary_open', event[1], 'summary']]);
    for (const url of ['https://other.org/publication_pdfs/test.pdf','portal/notes.pdf','images/resume.pdf']) {
      a.href = url;
      a.click();
    }
    a.href = 'publication_pdfs/test.pdf';
    a.addEventListener('click', e => e.preventDefault());
    a.click();
    assert.equal(events().length, 3);
    assert.doesNotMatch(JSON.stringify(window.dataLayer), /unreported|secret|do-not-log|private/);
  } finally { window.close(); }
});
