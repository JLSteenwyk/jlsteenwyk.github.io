# Jacob L. Steenwyk’s portfolio

The [homepage](index.html) introduces genomics, AI and tool building. A visitor should be able to try one example, read a paper and find a tool directly. Use the researcher’s own work for illustrations. Give figures enough room for their labels and put the explanation beside the evidence.

## Layout

- The site is static HTML. Use local assets and relative links so the pages also work from disk. All content pages use [portfolio.css](assets/css/portfolio.css). [Collection styles](assets/css/collections.css) adapt the layout to long articles, galleries and portal screens.
- Keep the name in the masthead beside the original square pixel portrait. On Contact the larger portrait appears in the profile, so the header uses the site mark. Keep the portrait separate from scientific diagrams.
- The homepage is up to 1,140 px wide. A short introduction leads into [A portrait of budding yeasts](arts_images/Portrait_of_yeast.jpg), the cover art for [Yeast, 2021](publication_pdfs/2021_Steenwyk_Yeast.pdf). Keep the original two-by-two composition on screens up to 680 px wide. On wider screens the four panels run left to right in reading order. Each panel uses the same local WebP. The artwork opens the original image and the caption links to the paper.
- Put Software and Publications next to each other on wide screens and stack them on phones. Keep the four direct project links in order and link to the full directory from the section heading. Give readers a venue, year and file format or preprint label for each paper.
- Research topics use native disclosures. The interactive tree belongs in Genomics. Its source paper remains available without JavaScript.
- Section pages use up to 1,216 px. Keep all 20 software logos aligned and retain the publication search, filters and journal covers. On mobile, preserve the original menu order.
- Keep the five journal covers in one column beside the archive. Line up the heading with Research publications. Show the entire image at its original aspect ratio with a linked author and year beneath it. Use the original italic style for *et al.* On small screens place the column below the articles with a direct link from the search area.
- Long articles have a contents list alongside the text. On smaller screens the list moves above the text. Art opens at its original size, and poems retain their line breaks.

## Type and color

Use the local Newsreader family for headings, paper titles and the signature. DM Sans carries prose, controls, navigation and chart labels. The serif headline introduces the research interests in one line where space allows. On phones break before the ampersand. Set paper titles at 1.3 line height or greater and give longer prose room to breathe.

The variables in the shared stylesheet define the palette. Paper white (#faf9f4) ties the figure plate to the rest of the page. Use deep green (#172e2d) for headings, #364946 for reading text, #576764 for secondary information and #006458 for links and controls. Reserve plot colors for measured distinctions. Use shape or text to carry the same meaning.

## Iris figure

The [botanical illustration](assets/images/portfolio/iris-flower.svg) and [measurement table](assets/images/portfolio/iris.csv) come from Jacob L. Steenwyk’s [Iris](https://github.com/JLSteenwyk/iris) v2.1.0. The source is R. Fisher (1936), [Iris](https://doi.org/10.24432/C56C76), UCI Machine Learning Repository, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Iris reformatted the corrected table and added row identifiers.

The interactive figure under **My research → AI for science** groups observations by petal and sepal lengths in centimeters. The plot contains 123 positions for 150 flowers. Show overlaps distinguishes 99 singles, 21 pairs and 3 triples. The marks stay at their original coordinates. At a given position, equal lengths do not imply equal widths or species.

The inline SVG is static so the plot displays without a build step, network request or script. The checkbox changes the marks and legend using CSS. In browsers without support for the selector, the base plot, description and CSV remain available. If the data change, update the points, key, text and accessible description together. The portfolio test checks the coordinates and counts against the CSV.

## Software examples

The Software page presents four examples before the logo directory. Each control group uses native radios. Keep the heading, graphic, caption, description, project links and optional project details in the same reading order on desktop and mobile.

- Iris plots petal length and width in centimeters from the same 150 records linked above. The two views in [petal-dimensions.svg](assets/images/portfolio/petal-dimensions.svg) use identical positions. The second view includes species labels and distinct markers. The tests compare every position to the CSV.
- ClipKIT illustrates one trimming strategy on a fixed four-row simulated alignment. Original column numbers stay visible in both views.
- PhyKIT uses [the same 90-tip tree](assets/images/portfolio/fungi.svg) as the Genomics dialog. The four views show all tips, two genera and the remaining species.
- BioKIT compares two simulated assemblies with the same total length. Each shows the N50 fragment and its position in the sorted assembly.

## Science & Art

Use the gallery originals, including their original aspect ratios, for the stories on [Science & Art](science-art.html). Keep the five issue covers linked to the same PDFs as the Publications sidebar. The artwork at the top of the homepage opens the original image. Its caption links to the art page and to the article in *Yeast*.

## Review

Run the repository tests. Check small screens and zoom, keyboard focus, a no-script visit, the menu and both chart states. Inspect the figure in grayscale. Preserve stable links, local-only search terms and existing analytics exclusions. See the [maintenance notes](README.md) for archive and software conventions.
