# CLAUDE.md

Sakitha Ariyarathne's personal website: one home page with a 3D guide that walks along as you scroll. Read README.md first: it covers the files, how the guide works, the checks and publishing.

## Rules

- **Facts**: `studio/content.md` is the fact sheet (kept on the owner's machine, not in the public repository). Do not add a figure, date, title or claim that is not in it; change the sheet and the page together, and keep the JSON-LD block and share tags in step.
- **Publishing**: do not push, merge or publish; the owner merges a pull request into `master`.
- **Privacy**: never add work (BHG) code or data, or a phone number (also check any new resume PDF). `privacy.html` keeps its exact wording.
- **Colours** live only in the THEME blocks of `assets/css/site.css`, as 6-digit hex; `guide.js` and `check_contrast.py` read them there.
- **Guides**: `guide-yala` and `guide-podda` are branches with the same page and a different character. Fix shared things (`guide.js`, `site.js`, `site.css` outside the THEME blocks, `index.html` words) on both.
- Section ids in `index.html` and `STOP` in `guide.js` must match. Old addresses redirect to section ids, so keep those.
- Text must work with the 3D missing and with motion off.
- The first two lines of `README.md` (Purpose, Status) are read by the Studio tooling; keep them.
- After any change in `assets/css` or `assets/js`, run `python tools/stamp.py`; without it, returning visitors get the new page with old files.
- Run all checks before proposing a change.
