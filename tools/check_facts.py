"""Facts and privacy check for the root pages.

Takes the visible text of every *.html in the project root (plus alt text and meta
descriptions) and lists:
  - each number, percentage and year that is not in studio/content.md
  - phone numbers, street addresses, emails other than the public Gmail,
    key-like strings
  - employer (BHG) mentions that are not one of the phrasings in content.md

Exit 1 on any finding.  Run: python tools/check_facts.py
"""
import glob
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "studio", "content.md")

PUBLIC_EMAIL = "sakitha.shsu@gmail.com"

# Plainly false hits, allowed on purpose (page, token): each needs a reason.
ALLOW = set()

# The only ways the page may mention the employer (from content.md).
BHG_OK = [
    "Lead Data Scientist · BHG Financial · Dallas",
    "Lead Data Scientist at BHG Financial in Dallas",
    "All figures come from my work at BHG Financial.",
    "BHG Financial",  # timeline place name and job-title lines
]
BHG_WORDS = re.compile(r"BHG", re.I)
EMPLOYER_RISK = re.compile(
    r"\b(confidential|proprietary|internal(ly)?|salary|compensation|client names?|customer data|source code of)\b", re.I)

SKIP_TAGS = {"script", "style", "noscript", "template"}
NUM_RE = re.compile(r"(?<![\w.])\d[\d,]*(?:\.\d+)?%?(?![\w])|(?<![\w.])\d+(?:\.\d+)+")
PHONE_RE = re.compile(r"(?<!\d)(?:\+?\d{1,3}[\s.-])?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}(?!\d)")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
ADDR_RE = re.compile(
    r"\b\d{1,6}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][a-z]+\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Parkway|Pkwy)\b\.?"
    r"|\bP\.?O\.?\s*Box\s*\d+|\b\d{5}(?:-\d{4})\b", re.I)
KEY_RES = [
    re.compile(r"\b(?:sk|pk|rk)[-_][A-Za-z0-9_-]{16,}"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"\bAIza[0-9A-Za-z_-]{30,}"),
    re.compile(r"\bxox[abp]-[A-Za-z0-9-]{10,}"),
    re.compile(r"(?i)\b(?:api[_-]?key|secret|token|password|passwd)\s*[:=]\s*\S{6,}"),
    re.compile(r"(?<![\w/.%-])(?=[A-Za-z0-9+/_-]{32,}(?![\w/.%-]))(?=\S*\d)(?=\S*[A-Za-z])[A-Za-z0-9+/_-]{32,}"),
]


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth_skip = 0
        self.in_head = False
        self.text = []      # visible text pieces
        self.attrs = []     # alt, title, aria-label, meta description, href values

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "head":
            self.in_head = True
        if tag in SKIP_TAGS:
            self.depth_skip += 1
        if tag == "meta" and a.get("content") and (a.get("name") in ("description", "twitter:description", "twitter:title") or a.get("property") in ("og:description", "og:title")):
            self.text.append(a["content"])
        for k in ("alt", "title", "aria-label"):
            if a.get(k):
                self.text.append(a[k])
        if a.get("href"):
            self.attrs.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False
        if tag in SKIP_TAGS and self.depth_skip:
            self.depth_skip -= 1

    def handle_data(self, data):
        if self.depth_skip:
            return
        if self.in_head:
            if self._last_tag_is_title():
                self.text.append(data)
            return
        self.text.append(data)

    def _last_tag_is_title(self):
        t = self.get_starttag_text() or ""
        return t.lower().startswith("<title")


def load_content():
    with open(CONTENT, encoding="utf-8") as f:
        return f.read()


def norm_num(tok):
    return tok.strip().strip(",").lstrip("+")


def check_page(path, content):
    name = os.path.basename(path)
    with open(path, encoding="utf-8") as f:
        src = f.read()
    p = Page()
    p.feed(src)
    text = re.sub(r"\s+", " ", " ".join(p.text))
    findings = []

    def add(kind, tok):
        if (name, tok) not in ALLOW:
            findings.append((name, kind, tok))

    # numbers, percentages, years
    seen = set()
    for m in NUM_RE.finditer(text):
        tok = norm_num(m.group(0))
        if tok in seen:
            continue
        seen.add(tok)
        if re.search(r"(?<![\w.])" + re.escape(tok) + r"(?![\w])", content) is None and \
                re.search(re.escape(tok), content) is None:
            kind = "year" if re.fullmatch(r"(19|20)\d\d", tok) else "number"
            add(kind, tok)

    # phone, address, keys: text and link targets
    blob = text + " " + " ".join(p.attrs)
    for m in PHONE_RE.finditer(text):
        add("phone number", m.group(0))
    for h in p.attrs:
        if h.lower().startswith("tel:"):
            add("phone link", h)
    for m in ADDR_RE.finditer(text):
        add("street address", m.group(0))
    for m in EMAIL_RE.finditer(blob):
        if m.group(0).lower() != PUBLIC_EMAIL:
            add("email", m.group(0))
    for rx in KEY_RES:
        for m in rx.finditer(blob):
            add("key-like string", m.group(0)[:12] + "...")

    # employer details
    for m in BHG_WORDS.finditer(text):
        lo = max(0, m.start() - 60)
        around = text[lo:m.end() + 60]
        if not any(ok in around for ok in BHG_OK):
            add("employer detail", around.strip())
    for m in EMPLOYER_RISK.finditer(text):
        add("employer-risk word", m.group(0))
    return findings


def main():
    content = load_content()
    pages = sorted(glob.glob(os.path.join(ROOT, "*.html")))
    allf = []
    for pg in pages:
        allf.extend(check_page(pg, content))
    print("checked %d pages" % len(pages))
    for name, kind, tok in allf:
        print("FOUND %s: %s: %s" % (name, kind, tok))
    if allf:
        print("FAIL: %d finding(s)" % len(allf))
        return 1
    print("OK: no findings")
    return 0


if __name__ == "__main__":
    sys.exit(main())
