# Personal website

The main portfolio is plain HTML. Open index.html directly for a local preview. A server or build step is optional.

The seven primary pages use assets/css/portfolio.css and assets/js/portfolio.js. Archived pages, tutorials and the private portal keep their existing styles and scripts. Edit the HTML directly and use relative paths for files in this repository. Keep the shared header and footer in sync across the seven documents. The navigation lists the same links on mobile and desktop.

## Layout and type

The content column is at most 1,216 px wide. The homepage introduces genomics, AI and tool building with an interactive example from Iris. The masthead uses the original square portrait from images/17225603.jpeg. On Contact the portrait appears in the profile, so the masthead uses the small site mark. At 870 px and below, the menu becomes a disclosure. Without JavaScript the links remain in view.

The fonts are local copies of Newsreader and DM Sans with their licenses in assets/fonts/portfolio. Use the variables at the top of the stylesheet for typography, spacing and color. Preserve underlines in body text, visible keyboard focus, zoom and reduced-motion behavior.

## Maintaining content

- **Home.** Keep the four homepage software links and the detailed directory consistent. The Iris chart and its data sources are documented in [the design guide](DESIGN.md#iris-figure). The interactive figure under Genomics uses a vector drawing of the [published PhyKIT example](https://github.com/JLSteenwyk/PhyKIT/blob/958e31f/docs/data/Steenwyk_etal_mBio_2019_EOG091N44MS.tre) from [Steenwyk et al. (2019)](https://doi.org/10.1128/mBio.00925-19). The diagram preserves the branching pattern. The lengths are illustrative. The full-size view uses the SVG fragment identifiers to highlight groups.
- **Publications.** Each article has a stable ID, year, type and PDF flag. Keep full author lists in the document, including the initially open details element for long lists. Update the DOI in the visible citation, copy button and citation badges together. The badge providers load only when a reader requests metrics. The search covers names, titles, journals and DOIs without writing the query to the address bar.
- **News.** Each year heading immediately precedes its story group. Each news item has a year attribute, date, headline and source.
- **Software.** Preserve anchor IDs on existing tools. Use the exact published path and capitalization for project links. Feature Iris, ClipKIT, PhyKIT and BioKIT in the same order as on the homepage. Aura is listed under Other tools.
- **Tool logos.** The grid at the top of Software links to all 20 entries in page order. Keep pypubfigs immediately after ggpubfigs in both the grid and details. The two packages cite the same paper. List integRATE with the collaborations. Keep one link per tool. Give a wordmark the project name as alt text. Leave the alt text empty when the name is already written in the link. The small icons for gokit, selkit and treeml were drawn for this directory. See assets/images/portfolio/tools/NOTICES.txt for project credits and assets/images/portfolio/iris-LICENSE.txt for the Iris mark and figure.
- **CV.** The downloadable PDF and the web highlights have different update schedules. Change the displayed PDF date when the document changes.
- **Resources and contact.** Recheck external destinations when updating the resource list. Keep download labels and file sizes current. Email addresses in the HTML retain the original bracket notation. The copy controls use the browser clipboard only when clicked.

## Checks

Run `npm ci` with the repository lockfile, then `npm test`. The regression tests check local links, public project destinations, authors and citations, search, navigation, privacy exclusions and analytics initialization. When intentionally correcting a paper or project link, verify its destination and update just that record in the content fixture.

Include assets/js/analytics.js once in the head of a new public portfolio page. The script runs only on jlsteenwyk.com. Do not tag redirects, the portal, Capo or editors with a local-only content security policy. Preserve stable paths and named anchors when editing or reordering sections.

[DESIGN.md](DESIGN.md) covers the current portfolio. The [archived theme notes](docs/archive/biophilic-theme.md) describe the earlier design. The original template’s notice is in [README.txt](README.txt).
