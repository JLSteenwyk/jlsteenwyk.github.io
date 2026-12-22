/* Enhance the static pages without making navigation or content depend on scripts. */
(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const menu = $('#navPanel');
  const toggle = $('#titleBar .toggle');
  const narrow = window.matchMedia('(max-width: 870px)');

  function setMenu(open, restoreFocus = false) {
    document.body.classList.toggle('navPanel-visible', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (restoreFocus) toggle.focus();
  }
  toggle.addEventListener('click', () => {
    toggle.focus({ preventScroll: true });
    setMenu(toggle.getAttribute('aria-expanded') === 'false');
  });
  // Optional disclosure-navigation keys also work when macOS skips links on Tab.
  $('#titleBar').addEventListener('keydown', event => {
    if (!narrow.matches || event.altKey || event.ctrlKey || event.metaKey) return;
    const links = $$('a', menu);
    const at = links.indexOf(event.target);
    if (at < 0 && event.target !== toggle) return;
    const last = links.length - 1;
    const next = { ArrowDown: at === last ? 0 : at + 1, ArrowUp: at <= 0 ? last : at - 1, Home: 0, End: last };
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    setMenu(true);
    links[next[event.key]].focus();
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  const closeOutside = event => {
    if (toggle.getAttribute('aria-expanded') === 'true' && !menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
  };
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  narrow.addEventListener?.('change', () => setMenu(false));
  document.documentElement.classList.add('js');
  $('.current-year').textContent = new Date().getFullYear();

  // Retain the homepage's animated About jump, including its reduced-motion behavior.
  const about = $('a.scrolly[href="#content"]');
  if (about && window.jQuery) {
    const jq = window.jQuery;
    about.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const dest = $('#content');
      const top = jq(dest).offset().top - 20;
      const speed = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320;
      jq('html,body').stop(true).animate({ scrollTop: top }, speed).promise().done(() => {
        dest.focus({ preventScroll: true });
      });
    });
  }

  const viewer = $('#tree-viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const link = $('.tree-link');
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', viewer.id);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.focus({ preventScroll: true });
      viewer.showModal();
    });
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    const buttons = $$('.legend button', viewer);
    const picture = $('.viewer-chart img', viewer);
    const path = picture.getAttribute('src');
    buttons.forEach(button => button.addEventListener('click', () => {
      const group = button.dataset.group;
      picture.src = path + (group ? '#' + group : '');
      $('.figure-count span', viewer).textContent = button.lastElementChild.textContent;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    }));
  }

  // Search fully rendered entries, including names hidden inside <details>.
  // Keep search terms in the current page, out of the URL and analytics.
  function normalize(text) {
    return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
      .replace(/[’‘]/g, "'").replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
  }

  const archive = $('[data-archive]');
  if (archive) {
    const form = $('.filters', archive);
    const { query, year, type, pdf } = form.elements;
    const records = $$('[data-record]', archive).map(node => {
      const parts = $$('.pub-title, .pub-author-list, .pub-status, .news-date, .news-link, .news-source', node);
      const label = parts.map(part => part.textContent).join(' ');
      return { node, text: normalize(label + ' ' + node.dataset.year) };
    });
    const years = new Set(records.map(item => item.node.dataset.year).filter(Boolean));
    [...years].sort().reverse().forEach(value => year.add(new Option(value, value)));
    const sections = $$('[data-section]', archive);
    const count = $('[data-count]', archive);
    const area = $('.filter-area', archive);
    const clear = $('[data-reset]', area);
    const empty = $('.empty-state', archive);
    const back = $('.return-search', archive);

    function filter() {
      const words = normalize(query.value).split(' ').filter(Boolean);
      const kind = type?.value;
      let total = 0;
      for (const { node, text } of records) {
        const data = node.dataset;
        node.hidden = !!((year.value && data.year !== year.value) || (kind && data.kind !== kind) ||
          (pdf?.checked && data.pdf !== 'true') || !words.every(word => text.includes(word)));
        if (!node.hidden) total++;
      }
      sections.forEach(section => {
        section.hidden = !section.querySelector('[data-record]:not([hidden])');
        if (section.classList.contains('news-timeline')) section.previousElementSibling.hidden = section.hidden;
      });
      const noun = archive.dataset.archive === 'story' ? 'stories' : 'entries';
      const active = !!(query.value || year.value || kind || pdf?.checked);
      clear.hidden = !active;
      empty.hidden = total !== 0;
      count.textContent = (active ? total + ' of ' : '') + records.length + ' ' + noun;
    }
    form.addEventListener('submit', event => { event.preventDefault(); filter(); });
    form.addEventListener('input', filter);
    form.addEventListener('change', filter);
    $$('[data-reset]', archive).forEach(button => button.addEventListener('click', () => {
      form.reset();
      filter();
      query.focus();
    }));
    window.addEventListener('pageshow', filter);
    filter();
    area.hidden = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        back.hidden = entry.isIntersecting || entry.boundingClientRect.bottom > 0;
      }).observe(area);
      back.addEventListener('click', () => query.focus({ preventScroll: true }));
    }
  }

  // Print the full author list for each visible paper and restore the reader's selections.
  let expandedForPrint = [];
  window.addEventListener('beforeprint', () => {
    expandedForPrint = $$('.pub-card:not([hidden]) .pub-author-details:not([open])');
    expandedForPrint.forEach(details => { details.open = true; });
  });
  window.addEventListener('afterprint', () => {
    expandedForPrint.forEach(details => { details.open = false; });
    expandedForPrint = [];
  });

  const gallery = $('.cover-gallery');
  if (gallery) {
    const covers = $$('.cover', gallery);
    let current = 0;
    function show(index) {
      current = (index + covers.length) % covers.length;
      covers.forEach((cover, i) => { cover.hidden = i !== current; });
    }
    const control = $('.cover-steps');
    $$('button', control).forEach(button => button.addEventListener('click', () => {
      show(current + Number(button.dataset.offset));
    }));
    show(0);
    control.hidden = false;
  }

  // Citation badges use external providers. Only fetch them on request.
  const metrics = $('.metrics');
  if (metrics) {
    metrics.hidden = false;
    $('#badge-note').hidden = false;
    metrics.addEventListener('click', () => {
      $$('.pub-badges').forEach(row => { row.hidden = false; });
      const script = document.createElement('script');
      script.src = 'assets/js/publication-badges.js';
      script.onerror = () => {
        $('#badge-note').textContent = 'Could not load citation badges.';
        metrics.disabled = false;
      };
      script.onload = () => {
        metrics.hidden = true;
        $('#badge-note').textContent = 'Dimensions and Altmetric badges appear where available.';
      };
      metrics.disabled = true;
      document.head.appendChild(script);
    });
  }

  const timers = new WeakMap();
  function canCopy(button, value, fallback) {
    if (!navigator.clipboard?.writeText) return;
    const text = $('span', button);
    const original = text.textContent;
    const status = $('.copy-status');
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(timers.get(button));
      try {
        await navigator.clipboard.writeText(value);
        text.textContent = 'Copied';
        button.classList.add('copied');
        status.textContent = original === 'Copy DOI' ? 'DOI copied.' : 'Email address copied.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(fallback);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Copying unavailable. Text selected for manual copying.';
        text.textContent = 'Selected';
      }
      timers.set(button, setTimeout(() => {
        text.textContent = original;
        status.textContent = '';
        button.classList.remove('copied');
      }, 2200));
    });
  }
  $$('[data-doi-copy]').forEach(button => {
    canCopy(button, button.dataset.doiCopy, $('.pub-status', button.parentElement));
  });
  $$('.contact-method').forEach(method => {
    const field = $('.address', method);
    const address = field.textContent.replace('[at]', '@').replace('[dot]', '.');
    field.textContent = address;
    canCopy($('.copy-email', method), address, field);
  });
})();
