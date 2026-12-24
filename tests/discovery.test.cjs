const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const generate = require('../scripts/discovery.cjs');
const base = 'https://jlsteenwyk.com/';
const file = url => url.slice(base.length) + (url.endsWith('/') ? 'index.html' : '');
const read = name => fs.readFileSync(name, 'utf8');

function checkHtml(name, check) {
  const dom = new JSDOM(read(name), { url: base + name });
  try { check(dom.window.document); } finally { dom.window.close(); }
}
function sitemap(name, type) {
  const dom = new JSDOM(read(name), { contentType: 'application/xml' });
  try {
    const doc = dom.window.document;
    assert.equal(doc.documentElement.localName, type);
    const urls = [...doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc')]
      .map(e => e.textContent);
    assert.ok(urls.length > 0);
    assert.equal(new Set(urls).size, urls.length);
    for (const url of urls) {
      assert.ok(url.startsWith(base), url);
      assert.doesNotMatch(url, /[?#]|\/(?:portal|capo|example_pages|scientific-visualization-skills)\/|\/(?:search|genindex|index)\.html$/);
    }
    for (const img of doc.getElementsByTagNameNS('http://www.google.com/schemas/sitemap-image/1.1', 'loc')) {
      assert.ok(fs.existsSync(file(img.textContent)), img.textContent);
    }
    return urls;
  } finally { dom.window.close(); }
}

test('crawler discovery uses canonical portfolio URLs and all 14 hosted projects', () => {
  generate(true);
  assert.ok(read('robots.txt').includes('Sitemap: ' + base + 'sitemap.xml'));
  const maps = sitemap('sitemap.xml', 'sitemapindex');
  assert.ok(maps.includes(base + 'portfolio-sitemap.xml'));
  const projects = new Set(maps.filter(u => u.endsWith('/sitemap.xml')).map(url => new URL(url).pathname.split('/')[1]));
  assert.equal(projects.size, 14);
  checkHtml('software.html', doc => {
    for (const link of doc.querySelectorAll('main a[href^="https://jlsteenwyk.com/"]')) {
      if (!link.href.endsWith('.pdf')) assert.ok(projects.has(link.pathname.split('/')[1]), link.href);
    }
  });
  const pages = sitemap('portfolio-sitemap.xml', 'urlset');
  assert.ok(pages.includes(base));
  const descriptions = new Set();
  for (const url of pages) checkHtml(file(url), doc => {
    const description = doc.querySelector('head meta[name=description]').content;
    assert.equal(doc.querySelectorAll('meta[name=description]').length, 1);
    assert.ok(description && !descriptions.has(description), url);
    descriptions.add(description);
    assert.equal(doc.querySelector('link[rel=canonical]').href, url);
    assert.equal(doc.querySelector('meta[property="og:url"]').content, url);
    assert.equal(doc.querySelector('meta[property="og:title"]').content, doc.title);
    assert.equal(doc.querySelector('meta[name="twitter:description"]').content, description);
    assert.ok(fs.existsSync(file(doc.querySelector('meta[property="og:image"]').content)));
    assert.doesNotMatch(doc.querySelector('meta[name=robots]')?.content || '', /noindex/);
    const page = JSON.parse(doc.querySelector('script[data-discovery]').textContent);
    if (url !== base) assert.deepEqual([page.url, page.name, page.description], [url, doc.title, description]);
  });
});

test('mockups remain accessible by link and are marked noindex', () => {
  const files = fs.readdirSync('example_pages').filter(s => s.endsWith('.html')).map(s => 'example_pages/' + s);
  for (const name of files.concat('home-minimal.html', 'swiss-mockup.html')) {
    checkHtml(name, doc => assert.match(doc.querySelector('head meta[name=robots]').content, /noindex/));
  }
});

test('the profile, software list, papers and images describe real content', () => {
  const graph = doc => JSON.parse(doc.querySelector('script[data-discovery]').textContent);
  checkHtml('index.html', doc => {
    const person = JSON.parse(doc.querySelector('script[type="application/ld+json"]:not([data-discovery])').textContent);
    const [site, profile] = graph(doc)['@graph'];
    assert.equal(profile.mainEntity['@id'], person['@id']);
    assert.equal(profile.isPartOf['@id'], site['@id']);
  });
  checkHtml('software.html', doc => {
    const tools = graph(doc).mainEntity.itemListElement;
    assert.deepEqual(tools.map(t => new URL(t.item.url).hash), [...doc.querySelectorAll('#all-tools a')].map(a => a.hash));
    for (const { item } of tools) {
      const card = doc.getElementById(new URL(item.url).hash.slice(1));
      assert.ok(card.textContent.includes(item.name));
      if (item.codeRepository) assert.ok([...card.querySelectorAll('a')].some(a => a.href === item.codeRepository));
    }
  });
  checkHtml('publications.html', doc => {
    const papers = graph(doc).mainEntity.itemListElement;
    assert.equal(papers.length, doc.querySelectorAll('.paper-summary').length);
    for (const { item } of papers) {
      const card = doc.getElementById(new URL(item.url).hash.slice(1));
      assert.equal(card.dataset.kind, 'research');
      assert.equal(card.querySelector('.doi-link').href, item.sameAs);
      assert.equal(card.querySelector('.paper-summary p').textContent.trim(), item.description);
    }
  });
  checkHtml('arts_visual.html', doc => {
    const captions = graph(doc).image.map(img => img.caption);
    assert.equal(new Set(captions).size, 23);
    assert.ok(captions.every(Boolean));
  });
});

test('llms.txt lists every tool and summarized paper with working links', () => {
  const guide = read('llms.txt');
  const links = [...guide.matchAll(/\]\((https:[^)]+)\)/g)].map(m => m[1]);
  const maps = new Set(sitemap('sitemap.xml', 'sitemapindex'));
  for (const link of links.filter(url => url.startsWith(base))) {
    const name = new URL(link).pathname.split('/')[1];
    // Project pages are published from their own repositories.
    if (!maps.has(base + name + '/sitemap.xml')) assert.ok(fs.existsSync(file(link.split('#')[0])), link);
  }
  checkHtml('software.html', doc => {
    assert.equal(guide.split('## Software')[1].split('\n## ')[0].match(/^- /gm).length, doc.querySelectorAll('#all-tools a').length);
  });
  checkHtml('publications.html', doc => {
    for (const card of doc.querySelectorAll('[data-kind="research"]:has(.paper-summary)')) {
      assert.ok(links.includes(card.querySelector('.doi-link').href));
    }
  });
});
