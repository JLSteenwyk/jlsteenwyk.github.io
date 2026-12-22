// One GA4 web stream for the public pages hosted at jlsteenwyk.com.
(function () {
	'use strict';

	const id = 'G-5H7WP3X0XX';
	if (location.hostname !== 'jlsteenwyk.com' || window.self !== window.top ||
		/^\/(?:portal|capo|scientific-visualization-skills)(?:\/|$)/i.test(location.pathname) ||
		navigator.globalPrivacyControl || navigator.doNotTrack === '1' ||
		window['ga-disable-' + id] || window.jlsAnalyticsLoaded) return;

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
	page.pathname = page.pathname.replace(/\/index\.html$/, '/');
	for (const key of [...page.searchParams.keys()]) {
		if (!/^utm_(source|medium|campaign|id|content|term)$/.test(key)) {
			page.searchParams.delete(key);
		}
	}
	const referrer = document.referrer.split(/[?#]/)[0];
	window.dataLayer = window.dataLayer || [];
	window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
	window.gtag('js', new Date());
	// Config sends the initial page_view automatically. Do not add a second one.
	window.gtag('config', id, {
		content_group: projects.get(page.pathname.split('/')[1]) || 'Personal website',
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
})();
