"""Static checks for the website (standard library only, no network).

  python tools/check_site.py              check every .html in the project root
  python tools/check_site.py --page PATH  check one page
  python tools/check_site.py --self-test  prove the checker catches a bad page

Checks: HTML parses (balanced tags), local href/src exist, #anchors exist,
lang, title, meta description, viewport, exactly one h1, img alt/width/height,
no TODO or lorem text, CSS (outline, widths, reduced motion), no phone numbers, external scripts only from ALLOWED_SCRIPT_HOSTS.
Prints problems; exits 1 if any.
"""
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
        "source", "track", "wbr"}
ALLOWED_SCRIPT_HOSTS = {"cdn.jsdelivr.net"}
PHONE = re.compile(r"(?<![\w.])(?:\+?\d{1,2}[\s.-])?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]\d{4}(?!\d)")
JUNK = re.compile(r"\bTODO\b|lorem ipsum|\blorem\b", re.I)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.errors, self.ids, self.refs = [], [], [], []
        self.h1 = 0
        self.lang = None
        self.title = ""
        self._in_title = False
        self.meta = {}
        self.text = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        line = self.getpos()[0]
        if tag == "html":
            self.lang = a.get("lang", "").strip()
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "a" and a.get("name"):
            self.ids.append(a["name"])
        for key in ("href", "src"):
            if a.get(key):
                self.refs.append((tag, key, a[key], line))
        if tag == "meta" and a.get("name"):
            self.meta[a["name"].lower()] = a.get("content", "").strip()
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in_title = True
        if tag == "img":
            for k in ("alt", "width", "height"):
                if k not in a or (k != "alt" and not a[k].strip()):
                    self.errors.append(f"line {line}: <img> missing {k}")
        if tag in ("script", "style"):
            self._skip += 1
        if tag not in VOID:
            self.stack.append((tag, line))

    def handle_startendtag(self, tag, attrs):
        n = len(self.stack)
        self.handle_starttag(tag, attrs)
        if tag in ("script", "style"):
            self._skip -= 1
        del self.stack[n:]

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if not self._skip:
            self.text.append(data)

    def handle_endtag(self, tag):
        line = self.getpos()[0]
        if tag == "title":
            self._in_title = False
        if tag in ("script", "style"):
            self._skip = max(0, self._skip - 1)
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"line {line}: </{tag}> closes nothing")
            return
        open_tag, open_line = self.stack.pop()
        if open_tag != tag:
            self.errors.append(f"line {line}: </{tag}> closes <{open_tag}> opened on line {open_line}")


def parse(path):
    p = Page()
    with open(path, encoding="utf-8") as fh:
        p.feed(fh.read())
    p.close()
    return p


def check(path, cache=None):
    cache = {} if cache is None else cache
    path = os.path.normpath(path)
    rel = os.path.relpath(path, ROOT)
    p = parse(path)
    cache[path] = p
    out = list(f"{rel}: {e}" for e in p.errors)
    for tag, line in p.stack:
        out.append(f"{rel}: <{tag}> opened on line {line} is never closed")
    if not p.lang:
        out.append(f"{rel}: <html> has no lang")
    if not p.title.strip():
        out.append(f"{rel}: no title")
    if not p.meta.get("description"):
        out.append(f"{rel}: no meta description")
    if not p.meta.get("viewport"):
        out.append(f"{rel}: no meta viewport")
    if p.h1 != 1:
        out.append(f"{rel}: expected one h1, found {p.h1}")
    body = " ".join(p.text)
    if JUNK.search(body) or JUNK.search(p.title):
        out.append(f"{rel}: contains TODO or lorem text")
    if PHONE.search(body):
        out.append(f"{rel}: contains a phone number")
    for tag, attr, value, line in p.refs:
        parts = urlsplit(value)
        if parts.scheme in ("http", "https") or value.startswith("//"):
            if tag == "script" and attr == "src" and parts.hostname not in ALLOWED_SCRIPT_HOSTS:
                out.append(f"{rel}:{line}: external script from {parts.hostname} is not allowed")
            continue
        if parts.scheme:  # mailto:, tel:, data: ...
            continue
        target = path if not parts.path else os.path.normpath(
            os.path.join(os.path.dirname(path), unquote(parts.path)))
        if not os.path.exists(target):
            out.append(f"{rel}:{line}: {attr}='{value}' points to a missing file")
            continue
        if parts.fragment and target.endswith(".html"):
            tp = cache.get(target) or parse(target)
            cache[target] = tp
            if parts.fragment not in tp.ids:
                out.append(f"{rel}:{line}: {attr}='{value}' anchor not found")
    return out


def _strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def _blocks(css, depth=0, min_ctx=False):
    """Yield (selector, body, inside_min_width_media) for every rule, nesting-aware."""
    i, n = 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            return
        head = css[i:j].strip()
        d, k = 1, j + 1
        while k < n and d:
            d += {"{": 1, "}": -1}.get(css[k], 0)
            k += 1
        body = css[j + 1:k - 1]
        if head.startswith("@media") or head.startswith("@supports"):
            ctx = min_ctx or ("min-width" in head and head.startswith("@media"))
            yield from _blocks(body, depth + 1, ctx)
        elif not head.startswith("@"):
            yield head, body, min_ctx
        i = k


def _px(value):
    m = re.fullmatch(r"(-?[\d.]+)(px|rem|em)", value.strip())
    if not m:
        return None
    return float(m.group(1)) * (1 if m.group(2) == "px" else 16)


def check_css(path):
    rel = os.path.relpath(path, ROOT)
    css = _strip_comments(open(path, encoding="utf-8").read())
    out = []
    rules = list(_blocks(css))
    if not re.search(r"@media[^{]*prefers-reduced-motion\s*:\s*reduce", css):
        out.append(f"{rel}: no prefers-reduced-motion block")
    focus_styled = any(":focus-visible" in sel and re.search(r"outline\s*:\s*(?!none|0(?![\w.-]))", body)
                       for sel, body, _ in rules)
    for sel, body, _ in rules:
        if re.search(r"outline\s*:\s*(none|0)(?![\w.-])", body) and not focus_styled:
            out.append(f"{rel}: '{sel}' removes outline and no :focus-visible outline exists")
        elif re.search(r"outline\s*:\s*(none|0)(?![\w.-])", body) and ":focus-visible" not in sel and ":focus" in sel:
            out.append(f"{rel}: '{sel}' removes the focus outline")
    for sel, body, in_min in rules:
        if in_min:
            continue
        for prop, val in re.findall(r"(?<![\w-])((?:min-)?width)\s*:\s*([^;]+)", body):
            px = _px(val)
            if px is not None and px > 360:
                out.append(f"{rel}: '{sel}' has {prop}: {val.strip()} (over 360px outside a min-width media query)")
    return out


GOOD = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Good page</title>
<meta name="description" content="A fine page."><meta name="viewport" content="width=device-width, initial-scale=1">
</head><body><h1 id="top">Hello</h1><p><a href="#top">up</a></p>
<img src="good.png" alt="A dot" width="1" height="1"></body></html>
"""
BAD = """<html><head></head><body><h1>One</h1><h1>Two</h1><p>TODO call 214-555-0199
<a href="missing.html">x</a><a href="#nope">y</a><img src="good.png">
<script src="https://evil.example/x.js"></script><div></p></body></html>
"""


def self_test():
    d = os.path.join(ROOT, "studio", "scratch")
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, "good.png"), "wb") as fh:
        fh.write(b"\x89PNG")
    for name, text in (("good.html", GOOD), ("bad.html", BAD)):
        with open(os.path.join(d, name), "w", encoding="utf-8") as fh:
            fh.write(text)
    good = check(os.path.join(d, "good.html"))
    bad = check(os.path.join(d, "bad.html"))
    if good:
        print("self-test FAILED: good page flagged:", *good, sep="\n  ")
        return 1
    wanted = ["no lang", "no title", "no meta description", "no meta viewport", "one h1",
              "TODO", "phone", "missing file", "anchor not found", "missing alt", "not allowed", "never closed"]
    missing = [w for w in wanted if not any(w in b for b in bad)]
    if missing:
        print("self-test FAILED: bad page not caught for:", missing)
        return 1
    badcss = os.path.join(d, "bad.css")
    with open(badcss, "w", encoding="utf-8") as fh:
        fh.write("a:focus{outline:none}.x{width:500px}@media (min-width:600px){.y{width:700px}}.z{max-width:900px}")
    cp = check_css(badcss)
    if not (any("outline" in c for c in cp) and any("500px" in c for c in cp)
            and any("reduced-motion" in c for c in cp)) or any("700px" in c or "900px" in c for c in cp):
        print("self-test FAILED: css checks wrong:", *cp, sep="\n  ")
        return 1
    print(f"self-test ok: good page clean, bad page has {len(bad)} problems")
    return 0


def main(argv):
    if "--self-test" in argv:
        return self_test()
    if "--page" in argv:
        files = [argv[argv.index("--page") + 1]]
    else:
        files = sorted(os.path.join(ROOT, f) for f in os.listdir(ROOT) if f.endswith(".html"))
    cache, problems = {}, []
    for f in files:
        problems += check(f, cache)
    css = os.path.join(ROOT, "assets", "css", "site.css")
    if os.path.exists(css):
        problems += check_css(css)
    for pr in problems:
        print(pr)
    print(f"{len(files)} page(s) checked, {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
