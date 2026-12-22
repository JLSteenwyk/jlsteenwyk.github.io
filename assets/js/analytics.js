// One GA4 web stream for the public pages hosted at jlsteenwyk.com.
(function () {
	'use strict';

	const id = 'G-5H7WP3X0XX';
	const excluded = path => /^\/(?:portal|capo|scientific-visualization-skills)(?:\/|$)/i.test(path);
	const optedOut = () => navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window['ga-disable-' + id];
	if (location.hostname !== 'jlsteenwyk.com' || window.self !== window.top ||
		excluded(location.pathname) || optedOut() || window.jlsAnalyticsLoaded) return;

	window.jlsAnalyticsLoaded = true;
	const projects = new Map([
		['aura', 'Aura'], ['BioKIT', 'BioKIT'], ['ClipKIT', 'ClipKIT'],
		['clustkit', 'clustkit'], ['ggpubfigs', 'ggpubfigs'],
		['gh-skyline-python', 'gh-skyline-python'], ['gokit', 'gokit'],
		['iris', 'Iris'], ['orthofisher', 'orthofisher'], ['orthohmm', 'orthohmm'],
		['orthosnap', 'OrthoSNAP'], ['PhyKIT', 'PhyKIT'], ['selkit', 'selkit'],
		['treeml', 'treeml']
	]);

	// A filter may have rewritten the address before this async script ran.
	// Read the landing URL, then omit searches, filters and fragments.
	const navigation = window.performance?.getEntriesByType?.('navigation')[0];
	const page = new URL(navigation?.name || location.href);
	page.hash = '';
	// GitHub Pages also serves /software.html at /software. Merge only
	// proven aliases so distinct pages with a shared canonical stay separate.
	const canonical = document.querySelector('link[rel="canonical"]')?.href;
	if (canonical === page.origin + page.pathname + '.html') page.pathname += '.html';
	page.pathname = page.pathname.replace(/\/index(?:\.html)?$/, '/');
	for (const key of [...page.searchParams.keys()]) {
		if (!/^utm_(source|medium|campaign|id|content|term)$/.test(key)) {
			page.searchParams.delete(key);
		}
	}
	const group = url => projects.get(url.pathname.split('/')[1]) || 'Personal website';
	const current = group(page);
	let previous;
	try { previous = document.referrer && new URL(document.referrer); }
	catch { previous = null; }
	const referrer = previous && !(previous.origin === page.origin && excluded(previous.pathname))
		? document.referrer.split(/[?#]/)[0] : '';
	window.dataLayer = window.dataLayer || [];
	window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
	window.gtag('js', new Date());
	// Config sends the initial page_view automatically. Do not add a second one.
	window.gtag('config', id, {
		content_group: current,
		page_location: page.href,
		page_referrer: referrer,
		allow_google_signals: false,
		allow_ad_personalization_signals: false
	});

	const tag = document.createElement('script');
	tag.async = true;
	tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
	tag.referrerPolicy = 'origin';
	document.head.appendChild(tag);

	// Use built-in GA4 dimensions so a report can group events without custom fields.
	// Content IDs are fixed tool names, public PDF names or pairs of site groups.
	function record(eventName, contentType, contentId, method, extra = {}) {
		if (optedOut()) return;
		window.gtag('event', eventName, {
			send_to: id, content_type: contentType, content_id: contentId, method, ...extra
		});
	}

	// Count a change of site on arrival, including returns from project documentation.
	// A missing or external referrer gives no evidence of a same-site transition.
	if (previous && previous.origin === page.origin && !excluded(previous.pathname)) {
		const from = group(previous);
		if (from !== current) record('project_transition', 'site transition', from + ' \u2192 ' + current, 'arrival');
	}

	const tools = new Map([...projects,
		['treehouse', 'treehouse'], ['pypubfigs', 'pypubfigs'], ['orthoflow', 'Orthoflow'],
		['solu', 'Solu'], ['lvbrs', 'LVBRS'], ['integrate', 'integRATE']
	]);
	function toolName(element) {
		return tools.get(element.closest('.project-grid article, .compact-tools li')?.id);
	}
	function paperName(url) {
		if (url.origin !== page.origin) return;
		const match = /^\/publication_pdfs\/((?:[\w.-]|%20)+\.pdf)$/i.exec(url.pathname);
		return match && match[1];
	}

	function follow(event) {
		if (event.defaultPrevented) return;
		if (event.type === 'auxclick' ? event.button !== 1 : event.button !== 0) return;
		const link = event.target.closest?.('a[href]');
		if (!link || typeof link.href !== 'string' || !/^https?:/.test(link.href)) return;
		const url = new URL(link.href);
		const file = paperName(url);
		if (file) {
			// An activated PDF link cannot confirm that a transfer finished.
			record('paper_pdf_click', 'paper', file, 'link', { file_name: file, file_extension: 'pdf' });
			return;
		}
		const destination = url.origin === page.origin && projects.get(url.pathname.split('/')[1]);
		if (current !== 'Personal website') {
			if (destination && destination !== current) record('tool_explore', 'software', destination, 'project_link');
			return;
		}
		if (link.closest('#all-tools')) {
			const name = tools.get(url.hash.slice(1));
			if (name) record('tool_explore', 'software', name, 'directory');
			return;
		}
		const name = destination || toolName(link);
		if (!name || (!destination && !link.closest('.software-card-buttons, .compact-tools'))) return;
		record('tool_explore', 'software', name, url.hostname === 'github.com' ? 'github' : 'project_link');
	}
	document.addEventListener('click', follow);
	document.addEventListener('auxclick', follow);
	if (current !== 'Personal website') return;
	document.addEventListener('change', event => {
		const control = event.target;
		if (!control.matches('.demo input[type="radio"]:checked, .iris-control input[type="checkbox"]')) return;
		const name = control.closest('.iris-control') ? 'Iris' : toolName(control);
		if (name) record('tool_explore', 'software', name, 'example');
	});
	document.addEventListener('toggle', event => {
		const section = event.target;
		if (!section.open) return;
		if (section.matches('.software-project-details')) {
			const name = toolName(section);
			if (name) record('tool_explore', 'software', name, 'details');
		} else if (section.matches('.paper-summary')) {
			const paper = section.closest('.pub-card')?.querySelector('.pub-title a');
			const file = paper && paperName(new URL(paper.href));
			if (file) record('paper_summary_open', 'paper', file, 'summary');
		}
	}, true);
})();
