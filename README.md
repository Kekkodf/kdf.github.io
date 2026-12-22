<div align="center">

<img src="assets/favicon.svg" width="72" alt="">

# Francesco Luigi De Faveri

**Privacy Data Scientist. This is the source of my personal website.**

[**Visit the site**](https://kekkodf.github.io/kdf.github.io/) · [CV](assets/cv/DeFaveri_ShortCV.pdf) · [LinkedIn](https://www.linkedin.com/in/francesco-l-de-faveri-028a911bb/) · [Google Scholar](https://scholar.google.com/citations?user=qyQvM4sAAAAJ&hl=en)

<a href="https://kekkodf.github.io/kdf.github.io/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/img/preview-dark.png">
    <img src="assets/img/preview-light.png" alt="Home page of the site, with the interactive differential privacy demo">
  </picture>
</a>

</div>

## Try the demo

The home page hides a search query from whoever is reading it. Move the slider and `diabetes treatment clinic Padua` might turn into `migraine treatment hospital Padua`.

It runs a small version of the kind of mechanism I study. For each word $w$ at position $\phi(w)$ on a 3-D map:

1. **Add noise.** Draw $z$ with density $p(z) \propto e^{-\varepsilon \lVert z \rVert}$, which in three dimensions means a uniform direction on the sphere and a $\mathrm{Gamma}(3, 1/\varepsilon)$ length.
2. **Snap.** Output the vocabulary word closest to $\phi(w) + z$.

Every run draws new noise, including each time you move the slider. The privacy budget $\varepsilon$ sets how long the noise is on average, never its direction: a smaller $\varepsilon$ means more noise and more privacy. This gives *metric* differential privacy: words that sit close together are the hardest to tell apart.

Drag the map to rotate it, or focus it and use the arrow keys. It is drawn in plain SVG, with no 3-D library. The word positions are a hand-placed toy, so please don't protect real queries with it. For real word embeddings, use [**pyPANTERA**](https://github.com/Kekkodf/pypantera):

```bash
pip install pypantera
```

## A privacy site that respects privacy

- No cookies, analytics or trackers
- No third-party requests: the font and scripts are served from this repository
- No frameworks and no build step, just HTML, CSS and JavaScript
- Light and dark themes that follow your system setting

## Run it locally

```bash
git clone https://github.com/Kekkodf/kdf.github.io.git
cd kdf.github.io
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## What's inside

| Path | Contents |
| --- | --- |
| [`index.html`](index.html) | All the page content |
| [`assets/css/site.css`](assets/css/site.css) | Styles, with the colours for both themes at the top |
| [`assets/js/site.js`](assets/js/site.js) | The privacy demo and the publication filter |
| [`assets/cv/`](assets/cv) | CV |

To add a paper, copy an `<li>` in the publications list of `index.html` and set its `data-tags` to any of `privacy`, `ir`, `health` or `social`.

## Credits

Set in [Archivo](https://github.com/Omnibus-Type/Archivo) by Omnibus-Type, under the [SIL Open Font License](assets/fonts/archivo-OFL.txt). See [LICENSE.txt](LICENSE.txt) for the license of this repository.
