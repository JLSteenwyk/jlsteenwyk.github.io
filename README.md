# Personal website

The main portfolio is plain HTML. Open index.html directly for a local preview. A server or build step is optional.

The portfolio, tutorials, arts pages, archives and client portal share [portfolio.css](assets/css/portfolio.css) and [portfolio.js](assets/js/portfolio.js). The [collection styles](assets/css/collections.css) handle galleries, long articles, local navigation and portal forms. The three Capo pages import the portfolio styles and remain script-free. Edit the HTML directly and keep the main navigation and footer consistent. Use relative links for local files.

## Layout and type

The content column is at most 1,216 px wide. The homepage introduces genomics, AI and tool building with the four-panel artwork from the 2021 cover of *Yeast*. The masthead uses the original square portrait from images/17225603.jpeg. On Contact the portrait appears in the profile, so the masthead uses the small site mark. At 870 px and below, the menu becomes a disclosure. Without JavaScript the links remain in view.

The fonts are local copies of Newsreader and DM Sans with their licenses in assets/fonts/portfolio. Use the variables at the top of the stylesheet for typography, spacing and color. Preserve underlines in body text, visible keyboard focus, zoom and reduced-motion behavior.

## Maintaining content

- **Home.** Keep the four homepage software links and the detailed directory consistent. The interactive Iris chart under AI for science and its data sources are documented in [the design guide](DESIGN.md#iris-figure). The interactive figure under Genomics uses a vector drawing of the [published PhyKIT example](https://github.com/JLSteenwyk/PhyKIT/blob/958e31f/docs/data/Steenwyk_etal_mBio_2019_EOG091N44MS.tre) from [Steenwyk et al. (2019)](https://doi.org/10.1128/mBio.00925-19). The diagram preserves the branching pattern. The lengths are illustrative. The full-size view uses the SVG fragment identifiers to highlight groups.
- **Publications.** Submitted papers come first. The rest run from newest to oldest by the year shown and then the first publication date. When the order changes, renumber the visible numbers and the summary labels. Each article has a stable ID, year, type and PDF flag. The ID is a permanent link and can differ from the visible number. Keep full author lists in the document, including the initially open details element for long lists. Update the DOI in the visible citation, copy button and citation badges together. The badge providers load only when a reader requests metrics. Selected articles include an optional one-sentence summary in a native disclosure. Check new summaries against the paper. The search covers summaries, names, titles, journals and DOIs without writing the query to the address bar. Keep all five covers stacked in the sidebar with linked author and year captions. On narrow screens, the link by the filters jumps straight to them.
- **News.** Each year heading immediately precedes its story group. Each news item has a year attribute, date, headline and source.
- **Software.** Preserve anchor IDs on existing tools. Use the exact published path and capitalization for project links. Feature Iris, ClipKIT, PhyKIT and BioKIT in the same order as on the homepage. The [example styles](assets/css/showcase.css) use native radio controls to compare views without a server. Aura is listed under Other tools.
- **Tool logos.** The logo grid at the top links to all 20 entries in page order. The four featured tools include examples inside their collapsed details. Keep pypubfigs immediately after ggpubfigs in both the grid and details. The two packages cite the same paper. List integRATE with the collaborations. Keep one link per tool. Give a wordmark the project name as alt text. Leave the alt text empty when the name is already written in the link. The small icons for gokit, selkit and treeml were drawn for this directory. See assets/images/portfolio/tools/NOTICES.txt for project credits and assets/images/portfolio/iris-LICENSE.txt for the Iris mark and figure.
- **CV.** The downloadable PDF and the web highlights have different update schedules. Change the displayed PDF date when the document changes.
- **Resources and contact.** Recheck external destinations when updating the resource list. Keep download labels and file sizes current. Email addresses in the HTML retain the original bracket notation. The copy controls use the browser clipboard only when clicked.
- **Writing and art.** The [Science & Art page](science-art.html) links to the original images and five cover papers. The [Resources directory](resources.html#collections) links to the galleries, essays, reviews and newsletter. Keep the original artwork links and article IDs. Genomely uses a local list of six posts with direct links to the newsletter. Add new entries by hand. Music uses native disclosures for the seven SoundCloud players.
- **Privacy.** Keep analytics out of the client portal, Capo and instant redirects. Portal previews can be checked with account scripts disabled.

## Search and sharing

Keep page titles and descriptions in the HTML. After editing a page, run `npm run discovery` or `node scripts/discovery.cjs` from this directory. Commit the updated HTML and portfolio-sitemap.xml together. The script reads the visible tool descriptions, repositories, paper summaries, DOI links, gallery captions and canonical URLs. It updates social previews and structured data without adding a client-side dependency. The homepage Person record is edited by hand. Keep the profile and website references linked to its ID.

The sitemap index at [sitemap.xml](sitemap.xml) points to the portfolio, the [additional project URLs](projects-sitemap.xml) and seven independently maintained project sitemaps. Update projects-sitemap.xml when clustkit, ggpubfigs, gh-skyline-python, gokit, orthohmm, selkit or treeml add documentation. When a project gains its own sitemap, reference it in the index and remove its entries from the shared file. Preserve case and trailing slashes. Exclude internal search results, duplicate pages, redirects, the portal, templates and mockups. Keep Capo separate from the portfolio.

The 2021 Evo GoodReads highlights and archive currently contain the same nine reviews. If the archive gains its own content, restore its self-referencing canonical link before regenerating metadata. The noindex tags on the mockups and portal must remain readable by crawlers.

## Interaction analytics

The public GA4 loader groups visits to the portfolio and 14 hosted projects. It uses the [standard content and method fields](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema). Keep the tool map in sync with the 20 directory IDs. On GitHub Pages, a request such as /software is reported as /software.html when the page declares that exact canonical URL. Directory index pages are reported with a trailing slash. Campaign tags survive both adjustments.

| Event | Content ID | Method |
| --- | --- | --- |
| `tool_explore` | Tool name | `example`, `directory`, `project_link`, `github` or `details` |
| `paper_pdf_click` | Public paper filename | `link` |
| `paper_summary_open` | Public paper filename | `summary` |
| `project_transition` | Previous group → destination group | `arrival` |

A transition requires a same-origin referrer from another public content group. Direct visits and same-group navigation do not produce transition events. File clicks record intent to open the paper. Keep them separate from automatic downloads in enhanced measurement. Search fields and link query strings do not supply any interaction parameters.

## Checks

Run `npm ci` with the repository lockfile, then `npm test`. The regression tests check local links, public project destinations, authors and citations, search, navigation, privacy exclusions and analytics initialization. When intentionally correcting a paper or project link, verify its destination and update just that record in the content fixture.

Include assets/js/analytics.js once in the head of a new public portfolio page. The script runs only on jlsteenwyk.com. Do not tag redirects, the portal, Capo or editors with a local-only content security policy. Preserve stable paths and named anchors when editing or reordering sections.

[DESIGN.md](DESIGN.md) covers the current portfolio. The [archived theme notes](docs/archive/biophilic-theme.md) describe the earlier design. The original template’s notice is in [README.txt](README.txt).
