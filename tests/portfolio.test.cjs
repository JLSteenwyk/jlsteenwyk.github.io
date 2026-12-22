const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const pages = ['index', 'publications', 'news', 'software', 'curriculum_vitae', 'resources', 'contact'];
const projects = [
  'iris', 'aura', 'ClipKIT', 'PhyKIT', 'BioKIT', 'orthohmm', 'orthosnap',
  'orthofisher', 'ggpubfigs', 'clustkit', 'gokit', 'selkit', 'treeml', 'gh-skyline-python'
];

function read(page, enhance = false) {
  const dom = new JSDOM(fs.readFileSync(page + '.html', 'utf8'), {
    url: 'file:///portfolio/' + page + '.html', runScripts: 'outside-only', pretendToBeVisual: true
  });
  if (enhance) {
    const w = dom.window;
    w.matchMedia = () => ({ matches: false, addEventListener() {} });
    if (page === 'publications') w.eval(fs.readFileSync('assets/js/publication-authors.js', 'utf8'));
    w.eval(fs.readFileSync('assets/js/portfolio.js', 'utf8'));
  }
  return dom;
}

const collections = [
  'arts', 'arts_music', 'arts_poetry', 'arts_visual', 'sciart', 'blog/index', 'genomely',
  'news_announcements/clipkit_and_latch', 'evo_goodreads/index', 'evo_goodreads/2021',
  'evo_goodreads/2021_highlights', 'evo_goodreads/2022', 'evo_goodreads/evogoodreads_archive',
  'tutorials/common_tmux_commands_and_explanations_thereof', 'tutorials/phylogenomics_made_easy',
  'tutorials/seqs_to_tree', 'tutorials/ub_sensitivity_analysis'
];
const portal = ['portal/login', 'portal/admin', 'portal/dashboard', 'portal/page'];
const capo = ['capo/index', 'capo/privacy', 'capo/terms'];

test('all portfolio pages have consistent navigation, anchors and local files', () => {
  const ids = new Map(), pagesByFile = new Map();
  try {
    for (const name of [...pages, ...collections, ...portal, ...capo]) {
      const dom = read(name);
      const file = name + '.html';
      pagesByFile.set(file, dom);
      const doc = dom.window.document;
      const anchors = [...doc.querySelectorAll('[id]')].map(node => node.id);
      ids.set(file, new Set(anchors));
      assert.equal(ids.get(file).size, anchors.length, file + ' has duplicate IDs');
      assert.equal(doc.querySelectorAll('h1').length, 1, file);
      assert.ok(doc.querySelector('a.skip[href="#main"]') && doc.querySelector('main#main + footer'), file);
      if (portal.includes(name)) {
        assert.match(doc.querySelector('meta[name="robots"]').content, /noindex, nofollow/);
        assert.equal(doc.querySelector('script[src$="analytics.js"]'), null);
      }
      if (capo.includes(name)) {
        assert.equal(doc.querySelector('script'), null);
        assert.ok(doc.querySelector('header nav a[href="../index.html"]'));
      } else {
        assert.equal(doc.querySelectorAll('#nav a').length, pages.length, file);
        assert.ok(doc.querySelector('link[href$="css/portfolio.css"]'), file);
        assert.ok(doc.querySelector('script[src$="js/portfolio.js"]'), file);
      }
      if (pages.includes(name)) {
        assert.equal(doc.querySelectorAll('#nav [aria-current="page"]').length, 1, file);
        assert.equal(doc.querySelector('link[rel=canonical]').href,
          'https://jlsteenwyk.com/' + (name === 'index' ? '' : file));
      }
    }
    for (const [file, dom] of pagesByFile) {
      for (const a of dom.window.document.querySelectorAll('a[href], img[src], link[rel=stylesheet], script[src]')) {
        const href = a.getAttribute('href') || a.getAttribute('src');
        assert.ok(href && !/jsessionid/i.test(href), file);
        if (/^[a-z]+:/i.test(href)) continue;
        const url = new URL(a.href || a.src);
        assert.ok(url.pathname.startsWith('/portfolio/'), href + ' must also work from the local preview');
        const dest = decodeURIComponent(url.pathname.slice('/portfolio/'.length));
        assert.ok(fs.existsSync(dest), file + ' → ' + dest);
        assert.ok(fs.readdirSync(path.dirname(dest)).includes(path.basename(dest)), dest + ' capitalization');
        if (url.hash && ids.has(dest)) {
          assert.ok(ids.get(dest).has(decodeURIComponent(url.hash.slice(1))), file + ' → ' + href);
        }
      }
    }
  } finally { pagesByFile.forEach(dom => dom.window.close()); }
});

test('the five journal covers remain visible in order with linked captions and original PDFs', () => {
  const dom = read('publications', true);
  try {
    const gallery = dom.window.document.querySelector('#sidebar .cover-gallery');
    assert.equal(gallery.querySelector('button, [hidden], [aria-hidden="true"]'), null);
    const covers = [...gallery.querySelectorAll('a.cover')];
    assert.equal(covers.length, 5);
    assert.equal(gallery.querySelectorAll('span > i').length, 4);
    assert.deepEqual(covers.map(a => [
      a.querySelector('span').textContent, path.basename(a.href)
    ]), [
      ['Steenwyk et al. 2024', '2024_Steenwyk_etal_CurrentProtocols.pdf'],
      ['Li et al. 2021', '2021_Li_etal_Current_Biology.pdf'],
      ['Steenwyk 2021', '2021_Steenwyk_Yeast.pdf'],
      ['Steenwyk et al. 2020', '2020_Steenwyk_etal_Genetics.pdf'],
      ['Steenwyk and Lind et al. 2020', '2020_Steenwyk_and_Lind_et_al_Current_Biology.pdf']
    ]);
    for (const a of covers) assert.ok(a.querySelector('img[alt]').alt);
  } finally { dom.window.close(); }
});

test('the software directory links directly to all monitored projects', () => {
  const dom = read('software');
  try {
    const links = new Set([...dom.window.document.querySelectorAll('main a')].map(a => a.href));
    for (const project of projects) assert.ok(links.has('https://jlsteenwyk.com/' + project + '/'), project);
  } finally { dom.window.close(); }
});

test('all software entries have named, local logo links to the right project in order', () => {
  const dom = read('software');
  try {
    const doc = dom.window.document;
    const entries = [...doc.querySelectorAll('.project-grid article, .compact-tools li')];
    const links = [...doc.querySelectorAll('#all-tools > a')];
    assert.equal(entries.length, 20);
    assert.ok(doc.querySelector('.page-head .lead').textContent.includes(entries.length + ' tools'));
    assert.deepEqual(links.map(a => a.hash), entries.map(entry => '#' + entry.id));
    assert.equal(doc.querySelectorAll('.directory section a[href="#all-tools"]').length, 4);
    const sources = new Set();
    for (const [i, link] of links.entries()) {
      const entry = entries[i];
      const name = entry.querySelector('h3, b').textContent.trim();
      const logo = link.querySelector('.tool-brand img.software-card-logo');
      assert.equal(link.querySelectorAll('img').length, 1);
      assert.ok(logo && !link.closest('details, [hidden]'), entry.id);
      assert.equal(entry.getAttribute('tabindex'), '-1');
      assert.equal(name.toLowerCase(), entry.id.toLowerCase());
      assert.equal(logo.alt || link.textContent.trim().split(/\s/)[0], name);
      assert.ok(link.querySelector('.tool-purpose').textContent.trim());
      const src = logo.getAttribute('src');
      assert.match(src, /^(assets\/images|software_images_cols)\//);
      assert.ok(fs.existsSync(src) && logo.width > 0 && logo.height > 0, src);
      sources.add(src);
    }
    assert.equal(sources.size, entries.length);
  } finally { dom.window.close(); }
});

test('the plotting packages are paired and integRATE is credited as a collaboration', () => {
  const dom = read('software');
  try {
    const doc = dom.window.document;
    assert.ok(doc.querySelector('#all-tools a[href="#ggpubfigs"] + a[href="#pypubfigs"]'));
    assert.ok(doc.querySelector('#bioinformatics #ggpubfigs + #pypubfigs'));
    assert.ok(doc.querySelector('#collaborations #integrate'));
    for (const [id, repo, paper] of [
      ['pypubfigs', 'JLSteenwyk/pypubfigs', '2021_Steenwyk_and_Rokas_Microbiology_Resource_Announcements.pdf'],
      ['integrate', 'haleyeidem/integRATE', '2018_Eidem_etal_BMC_Medical_Genomics.pdf']
    ]) {
      const article = doc.getElementById(id);
      assert.ok(article.querySelector('a[href="https://github.com/' + repo + '"]'));
      assert.ok(article.querySelector('a[href="publication_pdfs/' + paper + '"]'));
      assert.ok(article.querySelector('details > summary'));
    }
  } finally { dom.window.close(); }
});

test('the homepage and directory feature the same four scientific tools in order', () => {
  const home = read('index'), directory = read('software');
  try {
    const main = home.window.document;
    const software = directory.window.document;
    const featured = ['iris', 'ClipKIT', 'PhyKIT', 'BioKIT'];
    const links = [...main.querySelectorAll('.featured-tool')].map(a => a.href);
    assert.deepEqual(links, featured.map(name => 'https://jlsteenwyk.com/' + name + '/'));
    const tools = [...software.querySelectorAll('#featured article')];
    assert.deepEqual(tools.map(tool => tool.id), featured);
    assert.deepEqual(tools.map(tool => tool.querySelector('a.primary').href), links);
    assert.ok(software.querySelector('#more-software #aura a[href="https://jlsteenwyk.com/aura/"]'));
    assert.doesNotMatch(main.documentElement.outerHTML, /jlsteenwyk\.com\/aura\//i);
  } finally { home.window.close(); directory.window.close(); }
});

test('the profile leads with research and keeps former affiliations out of current contact details', () => {
  const home = read('index'), contact = read('contact', true), cv = read('curriculum_vitae');
  try {
    const doc = home.window.document, reach = contact.window.document;
    assert.match(doc.querySelector('h1').textContent, /genomics, AI & tool building/i);
    const topics = [...doc.querySelectorAll('.topic > summary')].map(el => el.textContent.trim());
    assert.deepEqual(topics, ['Genomics', 'AI for science', 'Open-source tools']);
    assert.equal(doc.querySelectorAll('.topic[open]').length, 0);
    assert.match(doc.querySelector('.pick[href="https://arxiv.org/abs/2604.09554"]').textContent, /LABBench2.*Preprint/s);
    assert.doesNotMatch(doc.querySelector('h1').textContent, /Steenwyk/);
    for (const page of [doc, reach]) assert.doesNotMatch(page.documentElement.outerHTML, /berkeley/i);
    const person = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
    assert.equal(person.image, doc.querySelector('meta[property="og:image"]').content);
    assert.ok(fs.existsSync(new URL(person.image).pathname.slice(1)));
    assert.equal(person.image, 'https://jlsteenwyk.com/images/17225603.jpeg');
    for (const page of [doc, reach]) {
      const portrait = page.querySelector('img.portrait');
      assert.equal(portrait.getAttribute('src'), 'images/17225603.jpeg');
      assert.equal(portrait.width, portrait.height);
    }
    assert.ok(doc.querySelector('.signature > img.portrait'));
    assert.equal(doc.querySelectorAll('img.portrait').length, 1);
    assert.ok(doc.querySelector('#phylogenomics .tree-link'));
    assert.ok(!doc.querySelector('.hero #tree-viewer, .hero .tree-link, .portrait-tree, .iris-figure .portrait'));
    assert.match(reach.querySelector('.address').textContent, /@gmail\.com$/);
    for (const entry of cv.window.document.querySelectorAll('#academic li')) {
      if (/Berkeley/.test(entry.textContent)) assert.doesNotMatch(entry.textContent, /Since|Present/i);
    }
  } finally { home.window.close(); contact.window.close(); cv.window.close(); }
});

test('the homepage leads with the yeast artwork and links to the matching cover paper', () => {
  const home = read('index'), papers = read('publications');
  try {
    const doc = home.window.document;
    const artwork = doc.querySelector('main > .hero + .cover-art');
    assert.ok(artwork.nextElementSibling.matches('.highlights'));
    assert.equal(artwork.querySelector('.yeast-panels').getAttribute('href'), 'arts_images/Portrait_of_yeast.jpg');
    const panels = [...artwork.querySelectorAll('img')];
    assert.equal(panels.length, 4);
    assert.equal(new Set(panels.map(img => img.src)).size, 1);
    assert.match(panels[0].alt, /budding yeast/);
    assert.ok(panels.slice(1).every(img => img.alt === ''));
    assert.equal(artwork.querySelector('figcaption a').href,
      papers.window.document.querySelector('#paper-31 .pub-title a').href);
    assert.ok(doc.querySelector('#ai > .iris-figure'));
  } finally { home.window.close(); papers.window.close(); }
});

test('the homepage shows all 150 Iris observations at their measured positions, including duplicates', () => {
  const home = read('index');
  try {
    const doc = home.window.document;
    const figure = doc.querySelector('.iris-figure');
    const control = figure.querySelector('label input[type=checkbox]');
    assert.equal(control.getAttribute('aria-controls'), figure.querySelector('.iris-graph').id);
    assert.equal(control.checked, false);
    assert.ok(figure.querySelector('a[href="https://jlsteenwyk.com/iris/joint.html"]'));
    const csv = fs.readFileSync(figure.querySelector('a[download]').getAttribute('href'), 'utf8');
    const rows = csv.trim().split(/\r?\n/).slice(1);
    assert.equal(rows.length, 150);
    const expected = new Map();
    for (const row of rows) {
      const [, , sepal, , petal] = row.split(',');
      const x = (59 + 57 * (petal - 1)).toFixed(1);
      const y = (241 - 56 * (sepal - 4)).toFixed(1);
      const key = x + ',' + y;
      expected.set(key, (expected.get(key) || 0) + 1);
    }
    const marks = figure.querySelector('.iris-marks');
    assert.equal(marks.children.length, 123);
    for (const mark of marks.children) {
      const repeated = mark.querySelector('.multiple');
      const [x, y] = repeated
        ? mark.getAttribute('transform').match(/[\d.]+/g)
        : [mark.getAttribute('x'), mark.getAttribute('y')];
      const key = x + ',' + y;
      const count = expected.get(key);
      assert.ok(count, key);
      const shape = ['single', 'pair', 'triple'][count - 1];
      assert.equal((repeated || mark).getAttribute('href'), '#iris-' + shape, key);
      if (repeated) assert.equal(mark.querySelector('.ordinary').getAttribute('href'), '#iris-single');
      expected.delete(key);
    }
    assert.equal(expected.size, 0);
    assert.equal(marks.querySelectorAll('[href="#iris-pair"]').length, 21);
    assert.equal(marks.querySelectorAll('[href="#iris-triple"]').length, 3);
  } finally { home.window.close(); }
});

test('DOI buttons and citation badges identify the paper being displayed', () => {
  const dom = read('publications');
  try {
    const doc = dom.window.document;
    for (const entry of doc.querySelectorAll('#Published .pub-card')) {
      const text = entry.querySelector('.pub-status').textContent.trim();
      const doi = text.match(/DOI:\s*(10\.\S+?)\.?$/)?.[1];
      if (!doi) {
        assert.equal(entry.dataset.kind, 'submitted', entry.id);
        continue;
      }
      assert.equal(entry.querySelector('[data-doi-copy]').dataset.doiCopy, doi);
      for (const badge of entry.querySelectorAll('[data-citation-provider]')) {
        assert.equal(badge.dataset.doi.replace(/^doi:\s*/i, '').toLowerCase(), doi.toLowerCase(), entry.id);
      }
    }
    assert.ok(doc.querySelector('[data-kind=retracted] .pub-title').textContent.startsWith('Retracted'));
    assert.ok(!doc.querySelector('script[src*="publication-badges"]'));
  } finally { dom.window.close(); }
});

test('local publication filters combine author, text, type, year and available PDF', () => {
  const dom = read('publications', true);
  const { window } = dom, d = window.document, form = d.querySelector('.filters');
  const { query, type, year, pdf } = form.elements;
  const search = text => {
    query.value = text;
    query.dispatchEvent(new window.Event('input', { bubbles: true }));
    return [...d.querySelectorAll('.pub-card:not([hidden])')].map(a => a.id);
  };
  try {
    const here = window.location.href;
    assert.ok(search('Koljalg').includes('paper-102'));
    type.value = 'research';
    year.value = '2026';
    pdf.checked = true;
    assert.deepEqual(search('s41586-026-10137-y'), ['paper-92']);
    assert.deepEqual(search('no publication matches this test phrase'), []);
    assert.equal(d.querySelector('.empty-state').hidden, false);
    d.querySelector('.empty-state button').click();
    assert.equal(d.querySelectorAll('.pub-card[hidden]').length, 0);
    assert.equal(d.activeElement, query);
    assert.equal(window.location.href, here);
    const entries = [...d.querySelectorAll('.pub-author-details')];
    entries[0].open = true;
    const before = entries.map(e => e.open);
    window.dispatchEvent(new window.Event('beforeprint'));
    assert.ok(entries.every(e => e.open));
    window.dispatchEvent(new window.Event('afterprint'));
    assert.deepEqual(entries.map(e => e.open), before);
  } finally { window.close(); }
});

test('news filtering hides the corresponding empty year headings', () => {
  const dom = read('news', true);
  const { window } = dom, d = window.document;
  try {
    const { query, year } = d.querySelector('.filters').elements;
    year.value = '2026';
    query.value = 'Nature';
    query.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.equal(d.querySelectorAll('.news-item:not([hidden])').length, 2);
    assert.deepEqual([...d.querySelectorAll('#content > h3:not([hidden])')].map(h => h.textContent), ['2026']);
    d.querySelector('[data-reset]').click();
    assert.equal(d.querySelectorAll('.news-timeline[hidden]').length, 0);
  } finally { window.close(); }
});
