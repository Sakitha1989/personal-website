"""Totals what index.html loads from the repo (HTML, CSS, JS, img src, SVG sprites
referenced by <use href>; each file counted once), plus the guide scripts site.js loads later.

Fails over 500 KB in total or over 50 KB of JavaScript. Remote files are skipped.
Run: python tools/check_weight.py
"""
import os
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_TOTAL = 500 * 1024
MAX_JS = 50 * 1024


class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []  # (kind, path)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "link" and "stylesheet" in (a.get("rel") or "").split() and a.get("href"):
            self.refs.append(("css", a["href"]))
        elif tag == "script" and a.get("src"):
            self.refs.append(("js", a["src"]))
        elif tag == "img" and a.get("src"):
            self.refs.append(("img", a["src"]))
        elif tag == "use" and (a.get("href") or "").split("#")[0]:
            self.refs.append(("img", a["href"]))  # SVG sprites (art.svg, icons.svg)

    handle_startendtag = handle_starttag


def main():
    page = os.path.join(ROOT, "index.html")
    parser = Refs()
    with open(page, encoding="utf-8") as f:
        src = f.read()
    parser.feed(src)
    guide = src.split('data-guide="')[1].split('"')[0]
    parser.refs += [("js", "assets/js/guide.js"), ("js", "assets/js/guide-%s.js" % guide)]
    sizes = {"html": os.path.getsize(page), "css": 0, "js": 0, "img": 0}
    seen = set()
    bad = []
    for kind, ref in parser.refs:
        path = os.path.join(ROOT, ref.split("#")[0].split("?")[0])
        if ref.startswith(("http:", "https:", "//", "data:")) or path in seen:
            continue
        seen.add(path)
        if not os.path.isfile(path):
            bad.append("missing file: " + ref)
            continue
        sizes[kind] += os.path.getsize(path)
    total = sum(sizes.values())
    for k, v in sizes.items():
        print("%-5s %7.1f KB" % (k, v / 1024))
    print("total %7.1f KB (limit %d), js %.1f KB (limit %d)" % (total / 1024, MAX_TOTAL // 1024, sizes["js"] / 1024, MAX_JS // 1024))
    if total > MAX_TOTAL:
        bad.append("total over %d KB" % (MAX_TOTAL // 1024))
    if sizes["js"] > MAX_JS:
        bad.append("JS over %d KB" % (MAX_JS // 1024))
    for b in bad:
        print("FAIL:", b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
