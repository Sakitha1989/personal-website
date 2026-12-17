"""Version tag for the stylesheet and scripts, so a visitor's browser never mixes a new page with old files.

Every page asks for site.css, boot.js and site.js with ?v=<tag>; site.js passes the same tag on to the guide files.
The tag is made from the contents of assets/css and assets/js, so it changes when they do.

    python tools/stamp.py            write the current tag into every page (run after any css or js change)
    python tools/stamp.py --check    only report; exits 1 if a page has an old tag or none
"""
import glob
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINK = re.compile(r'((?:href|src)="assets/(?:css|js)/[\w-]+\.(?:css|js))(?:\?v=\w*)?"')


def tag():
    h = hashlib.sha256()
    for f in sorted(glob.glob(os.path.join(ROOT, "assets", "css", "*.css")) + glob.glob(os.path.join(ROOT, "assets", "js", "*.js"))):
        with open(f, "rb") as fh:
            h.update(os.path.basename(f).encode() + fh.read().replace(b"\r\n", b"\n"))
    return h.hexdigest()[:8]


def main():
    check, want, old = "--check" in sys.argv, tag(), []
    for page in sorted(glob.glob(os.path.join(ROOT, "*.html"))):
        with open(page, encoding="utf-8", newline="") as fh:
            text = fh.read()
        new = LINK.sub(lambda m: f'{m.group(1)}?v={want}"', text)
        if new != text:
            old.append(os.path.basename(page))
            if not check:
                with open(page, "w", encoding="utf-8", newline="") as fh:
                    fh.write(new)
    if check and old:
        print("old version tag, run tools/stamp.py: " + ", ".join(old))
        return 1
    print(f"OK: tag {want}" + (f", updated {len(old)} page(s)" if old else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
