"""Text contrast in both themes, from the colour tokens in assets/css/site.css.

Text sits on the two wall colours, on the hero's backdrop shape, on panels and on tinted tiles; every pair must reach 4.5:1 (WCAG AA).
Run: python tools/check_contrast.py
"""
import os
import re
import sys

CSS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "css", "site.css")
PAIRS = [(t, b) for t in ("ink", "mute") for b in ("wall-a", "wall-b", "shape-a", "panel", "tile")] + [("btn-ink", "btn")]


def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c)
    return .2126 * r + .7152 * g + .0722 * b


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


def main():
    css = open(CSS, encoding="utf-8").read()
    bad = 0
    for name, start, end in (("light", "THEME-LIGHT", "THEME-DARK"), ("dark", "THEME-DARK", "THEME-END")):
        tok = dict(re.findall(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})\b", css[css.index(start):css.index(end)]))
        for t, b in PAIRS:
            r = ratio(tok[t], tok[b])
            bad += r < 4.5
            print("%-5s %-8s on %-8s %5.2f%s" % (name, t, b, r, "" if r >= 4.5 else "  FAIL"))
    print("FAIL: %d pair(s) under 4.5" % bad if bad else "OK")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
