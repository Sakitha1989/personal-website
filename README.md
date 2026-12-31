Purpose: Sakitha Ariyarathne's research portfolio website: data science work, academic research, publications and personal software projects, hosted on GitHub Pages.
Status: Soft clay look is live; light mode by default is on a branch, not yet published.

# Personal website

One long home page: impact, work, research, projects, journey, about and contact. A small 3D character walks along as you scroll, and each section's piece comes out of the pack it carries. Plain HTML, CSS and JavaScript with no build step.

The live address is https://sakitha1989.github.io/personal-website/ (GitHub Pages serves the `master` branch).

## Files

```
index.html                 the home page: all words and links
privacy.html, 404.html     privacy notice (wording fixed, not linked) and not-found page
projects.html, research.html, *-project.html   old addresses, redirect to the home page
assets/css/site.css        the look (soft clay surfaces); light and dark colours are the two THEME blocks at the top
assets/js/boot.js          runs first: theme, reduced motion, can this browser show 3D
assets/js/site.js          menu, light/dark button, pop-ups, and loading the guide after the page
assets/js/guide.js         the 3D world: the path, the pieces, scrolling
assets/js/guide-<name>.js  the character: body, poses, lines, scenery
assets/images/             portrait, share image, favicons, still picture of the guide
assets/documents/          resume and papers
tools/                     checks
```

three.js 0.159 is loaded from jsDelivr with a fixed fingerprint. 0.160 drops the plain script build, so do not raise the version without changing how it is loaded.

## How the guide works

- `data-guide` on `<html>` names the character. `STOP` in `guide.js` has one stop per section id, in page order.
- **Another guide** (a seasonal one, say) is a new `guide-<name>.js`, its colours in `site.css`, a still picture `assets/images/guide-<name>.webp`, and its name in `data-guide` and in the picture's address.
- **Light or dark**: every visitor starts in light, whatever the device is set to. The button in the top bar switches, and that choice is remembered in the browser.
- **Motion off** (the system's reduced-motion setting): the guide stands at each stop and nothing moves.
- **No 3D** (old device, data saver, or the library does not load): the still picture and the plain page.
- **Slow device**: fewer pixels, then no shadows.
- There is no sound.

Cards are `<details>`; `site.js` opens them as pop-ups, and without scripts they open in place.

## Checks

```
python tools/check_site.py       pages, links, anchors, CSS rules (--self-test proves it catches a bad page)
python tools/check_contrast.py   text contrast, light and dark
python tools/check_weight.py     page weight and script size
python tools/check_facts.py      figures, years and privacy against the fact sheet (studio/content.md, kept on the owner's machine)
node tools/check_guide.js        the guide and the page agree
python tools/stamp.py            run after any css or js change: new version tag, so browsers fetch the new files (--check only reports)
```

To look at the page, serve the folder (`python -m http.server`); opened as a file it may not load everything.

## Publishing

Work goes on a branch and is published by a pull request that the owner merges into `master`.
