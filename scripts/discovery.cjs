// Regenerate static search metadata from the actual page content, without a runtime dependency.
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = 'https://jlsteenwyk.com/';
const author = 'Jacob L. Steenwyk';
const person = { '@id': root + '#person' };
const website = { '@id': root + '#website' };
const context = 'https://schema.org';
// Pages whose main content is a list of links or works.
const collections = new Set(['arts.html', 'arts_music.html', 'arts_poetry.html', 'blog/index.html',
  'evo_goodreads/index.html', 'genomely.html', 'news.html', 'resources.html', 'sciart.html']);
// Projects at jlsteenwyk.com/<name>/ that publish their own llms.txt.
const documented = new Set(['aura', 'BioKIT', 'ClipKIT', 'clustkit', 'ggpubfigs', 'gh-skyline-python', 'gokit',
  'iris', 'orthofisher', 'orthohmm', 'orthosnap', 'PhyKIT', 'selkit', 'treeml']);
const xml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const text = element => element.textContent.trim().replace(/\s+/g, ' ');
const entry = (item, i) => ({ '@type': 'ListItem', position: i + 1, item });
const list = (name, items) => ({
  '@type': 'ItemList', name, numberOfItems: items.length, itemListElement: items.map(entry)
});

function software(doc, url) {
  const cards = [...doc.querySelectorAll('.project-grid article[id], .compact-tools li[id]')];
  return list('Scientific software and collaborations', cards.map(card => {
    const links = [...card.querySelectorAll('.software-card-buttons a, :scope > a')];
    const repo = links.find(a => /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(a.href));
    const home = links.find(a => a.href.startsWith(root) && !a.href.endsWith('.pdf'));
    const pdf = links.find(a => a.href.endsWith('.pdf'));
    return {
      '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork',
      name: text(card.querySelector(':scope > h3, :scope > b')),
      url: url + '#' + card.id,
      description: text(card.querySelector('.software-card-desc, :scope > span')),
      codeRepository: repo?.href, sameAs: home?.href, citation: pdf?.href
    };
  }));
}

function papers(doc, url) {
  // The archive also contains submissions, preprints and a retraction.
  // Describe only the published studies with a visible plain-language summary.
  const summaries = doc.querySelectorAll('[data-kind="research"] .paper-summary');
  return list('Research papers with summaries', [...summaries].map(summary => {
    const card = summary.closest('article');
    const doi = card.querySelector('.doi-link');
    return {
      '@type': 'ScholarlyArticle', name: text(card.querySelector('.pub-title')),
      url: url + '#' + card.id, identifier: text(doi), sameAs: doi.href,
      description: text(summary.querySelector('p'))
    };
  }));
}

function structured(doc, file, url) {
  const page = {
    '@context': context, '@type': 'WebPage', '@id': url + '#page',
    url, name: doc.title, description: doc.querySelector('meta[name=description]').content,
    isPartOf: website, author: { ...person, '@type': 'Person', name: author, url: root }
  };
  if (file === 'index.html') {
    return { '@context': context, '@graph': [
      { '@type': 'WebSite', ...website, name: author, url: root, publisher: person },
      { '@type': 'ProfilePage', '@id': page['@id'], url, name: page.name,
        description: page.description, isPartOf: website, mainEntity: person }
    ] };
  }
  if (file === 'software.html' || file === 'publications.html') {
    page['@type'] = 'CollectionPage';
    page.mainEntity = file === 'software.html' ? software(doc, url) : papers(doc, url);
  } else if (file === 'science-art.html' || file === 'arts_visual.html') {
    page['@type'] = 'ImageGallery';
    page.image = gallery(doc, file).map(a => ({
      '@type': 'ImageObject', contentUrl: a.href, caption: a.querySelector('img').alt
    }));
  } else if (file === 'contact.html') {
    page['@type'] = 'ContactPage';
  } else if (file.startsWith('tutorials/')) {
    page['@type'] = 'LearningResource';
    page.learningResourceType = 'Tutorial';
  } else if (file === 'curriculum_vitae.html') {
    page['@type'] = 'ProfilePage';
    page.mainEntity = { ...person, '@type': 'Person', name: author, url: root };
  } else if (collections.has(file)) {
    page['@type'] = 'CollectionPage';
  }
  return page;
}

function gallery(doc, file) {
  if (file === 'arts_visual.html') return [...doc.querySelectorAll('#content a:has(img[srcset])')];
  if (file === 'science-art.html') return [...doc.querySelectorAll('main .enlarge')];
  if (file === 'index.html') return [doc.querySelector('.yeast-panels')];
  return [];
}

function metadata(doc, file, url) {
  const title = doc.title;
  const description = doc.querySelector('meta[name="description"]').content;
  const art = file === 'arts_visual.html' || file === 'science-art.html';
  const image = art ? doc.querySelector('main a[href^="arts_images/"]') : null;
  const src = image?.href || root + 'images/17225603.jpeg';
  const alt = image?.querySelector('img').alt || 'Pixel art portrait of Jacob L. Steenwyk';
  const props = {
    'og:site_name': author, 'og:type': 'website', 'og:title': title,
    'og:description': description, 'og:url': url, 'og:image': src, 'og:image:alt': alt,
    'twitter:card': art ? 'summary_large_image' : 'summary', 'twitter:title': title,
    'twitter:description': description, 'twitter:image': src, 'twitter:image:alt': alt
  };
  const tags = Object.entries(props).map(([key, value]) =>
    '  <meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + xml(value) + '"/>');
  const graph = structured(doc, file, url);
  if (graph) {
    const data = JSON.stringify(graph, null, 2).replaceAll('<', '\\u003c');
    tags.push('  <script type="application/ld+json" data-discovery>\n' + data + '\n  </script>');
  }
  return tags.join('\n');
}

// A plain-text guide for AI tools, built from the same visible content as the structured data.
function guide(pages) {
  const line = (name, url, note) => '- [' + name + '](' + url + ')' + (note ? ': ' + note : '');
  const { tools, studies } = pages;
  const main = ['index.html', 'publications.html', 'software.html', 'curriculum_vitae.html', 'news.html',
    'resources.html', 'science-art.html', 'contact.html'];
  const lessons = Object.keys(pages.meta).filter(file => file.startsWith('tutorials/'));
  const describe = file => {
    const { title, url, description } = pages.meta[file];
    return line(title.replace(' | ' + author, ''), url, description);
  };
  return ['# ' + author, '', '> ' + pages.meta['index.html'].description, '',
    '## Main pages', '', ...main.map(describe), '',
    '## Software', '', ...tools.map(({ item }) => {
      const home = item.sameAs || item.codeRepository || item.url;
      const name = home.startsWith(root) && new URL(home).pathname.split('/')[1];
      const index = documented.has(name) ? ' [Documentation index](' + root + name + '/llms.txt)' : '';
      return line(item.name, home, item.description.replace(/\.?$/, '.') + index);
    }), '',
    '## Research papers with plain-language summaries', '',
    ...studies.map(({ item }) => line(item.name, item.sameAs, item.description)), '',
    '## Tutorials', '', ...lessons.map(describe), ''].join('\n');
}

function generate(check = false) {
  const dir = path.resolve(__dirname, '..');
  const write = (file, value) => {
    const dest = path.join(dir, file);
    if (fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === value) return;
    assert.ok(!check, file + ' needs npm run discovery');
    fs.writeFileSync(dest, value);
  };
  const urls = [];
  const pages = { meta: {} };
  const folders = ['', 'blog', 'evo_goodreads', 'news_announcements', 'tutorials'];
  for (const folder of folders) {
    for (const name of fs.readdirSync(path.join(dir, folder)).filter(s => s.endsWith('.html')).sort()) {
      const file = path.posix.join(folder, name);
      const source = fs.readFileSync(path.join(dir, file), 'utf8');
      const own = root + file.replace(/(^|\/)index\.html$/, '$1');
      const dom = new JSDOM(source, { url: own });
      try {
        const doc = dom.window.document;
        if (doc.querySelector('meta[name="robots"][content*="noindex"]')) continue;
        const url = doc.querySelector('link[rel=canonical]').href;
        assert.ok(url.startsWith(root) && !url.includes('?') && !url.includes('#'), file);
        const tags = metadata(doc, file, url);
        pages.meta[file] = { title: doc.title, url, description: doc.querySelector('meta[name="description"]').content };
        if (file === 'software.html') pages.tools = software(doc, url).itemListElement;
        if (file === 'publications.html') pages.studies = papers(doc, url).itemListElement;
        const updated = source
          .replace(/^  <meta (?:property="og:|name="twitter:).*\n/gm, '')
          .replace(/^  <script type="application\/ld\+json" data-discovery>[\s\S]*?<\/script>\n/m, '')
          .replace(/^  <meta name="theme-color"/m, () => tags + '\n  <meta name="theme-color"');
        assert.ok(updated.includes(tags), file);
        write(file, updated);
        if (url !== own) continue;
        const images = gallery(doc, file).map(a =>
          '\n    <image:image><image:loc>' + xml(a.href) + '</image:loc></image:image>');
        urls.push('  <url>\n    <loc>' + xml(url) + '</loc>' + images.join('') + '\n  </url>');
      } finally { dom.window.close(); }
    }
  }
  const xmlHead = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';
  write('llms.txt', guide(pages));
  write('portfolio-sitemap.xml', xmlHead + urls.join('\n') + '\n</urlset>\n');
}
module.exports = generate;
if (require.main === module) generate(process.argv.includes('--check'));
