"""Prepare DITA HTML5 links for a GitHub Pages project site."""

import argparse
from html import escape
from html.parser import HTMLParser
import os
from pathlib import Path
import re
import shutil
from urllib.parse import unquote, urlsplit

if __package__:
    from .studio_ai import STUDIO_FILES
else:
    from studio_ai import STUDIO_FILES

CHROME_MARK = "data-site-chrome"
PARENT_MARK = "data-parent-site"
STYLE_SOURCE = Path(__file__).resolve().parent.parent / "styles" / "site.css"
REPO = "https://github.com/Wxyzi/zhiyiguochuan"
DOWNLOAD = REPO + "/releases/latest/download/AgentDocsStudio.exe"


def retire_studio(root):
    """Remove only previously generated downloads and web assets from an old site."""
    for name in ("agent-docs-studio.zip", "agent-docs-studio-ai.zip"):
        (root / name).unlink(missing_ok=True)
    client = root / "studio"
    index = client / "index.html"
    if index.exists():
        if 'name="studio-direct"' not in index.read_text(encoding="utf-8"):
            raise SystemExit("Unrecognized studio/index.html. Build in a fresh output directory.")
        for name in (*STUDIO_FILES, "direct.worker.js"):
            path = client / name
            if not path.resolve().is_relative_to(root.resolve()):
                raise SystemExit("Unexpected path outside the publication directory.")
            path.unlink(missing_ok=True)


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []

    def handle_starttag(self, tag, attrs):
        attr_name = {"a": "href", "link": "href", "img": "src", "script": "src"}.get(tag)
        value = dict(attrs).get(attr_name)
        if value:
            self.items.append((tag, attr_name, value, self.get_starttag_text()))


def site_pages(root):
    """Return pages of this site, leaving nested sites (subfolders with index.html) alone."""
    nested = [p.parent for p in root.rglob("index.html") if p.parent != root]
    return [
        page for page in root.rglob("*.html")
        if not any(page.is_relative_to(folder) for folder in nested)
    ]


def relative_prefix(root, page):
    prefix = os.path.relpath(root, page.parent).replace(os.sep, "/")
    return "" if prefix == "." else prefix + "/"


def extract_toc(root):
    """Copy the table of contents that DITA-OT writes into index.html."""
    content = (root / "index.html").read_text(encoding="utf-8")
    match = re.search(r"<nav>(.*?)</nav>", content, re.S)
    return match.group(1).strip() if match else ""


def page_title(root):
    content = (root / "index.html").read_text(encoding="utf-8")
    match = re.search(r"<title>(.*?)</title>", content, re.S)
    return match.group(1).strip() if match else "文档"


def decorate(root, links=(), parent=None):
    """Add a site header, a sidebar table of contents and the site stylesheet."""
    if STYLE_SOURCE.exists():
        shutil.copyfile(STYLE_SOURCE, root / "site.css")
    title = escape(page_title(root))
    toc = extract_toc(root)
    for page in site_pages(root):
        content = page.read_text(encoding="utf-8")
        if CHROME_MARK in content or "<body" not in content:
            continue
        prefix = relative_prefix(root, page)
        current = page.relative_to(root).as_posix()

        def local(href):
            return href if urlsplit(href).scheme or href.startswith("#") else prefix + href

        items = []
        if parent:
            label, href = parent
            items.append(f'<a {PARENT_MARK} href="{escape(local(href))}">← {escape(label)}</a>')
        for label, href in links:
            items.append(f'<a href="{escape(local(href))}">{escape(label)}</a>')
        header = (
            f'<header class="site-header" {CHROME_MARK}>'
            f'<a class="site-brand" href="{prefix}index.html">{title}</a>'
            f'<nav class="site-links" aria-label="站点链接">{"".join(items)}</nav></header>'
        )
        sidebar = ""
        if page != root / "index.html" and toc:
            def relink(match):
                href = match.group(1)
                marker = ' aria-current="page"' if href == current else ""
                return f'href="{local(href)}"{marker}'
            linked = re.sub(r'href="([^"#:]+)"', relink, toc)
            sidebar = f'<nav class="site-toc" aria-label="文档目录"><p class="site-toc-title">目录</p>{linked}</nav>'
        if STYLE_SOURCE.exists():
            content = content.replace(
                "</head>", f'<link rel="stylesheet" type="text/css" href="{prefix}site.css"></head>', 1
            )
        content = re.sub(r"(<body\b[^>]*>)", lambda m: m.group(1) + header + sidebar, content, count=1)
        page.write_text(content, encoding="utf-8")


def prepare(root, include_pdf=True, links=(), parent=None, desktop=False):
    if desktop:
        retire_studio(root)
    for page in site_pages(root):
        content = page.read_text(encoding="utf-8")
        parser = References()
        parser.feed(content)
        for tag, attr, value, raw in parser.items:
            parsed = urlsplit(value)
            if parsed.scheme or parsed.netloc:
                continue
            target = None
            if page == root / "index.html" and value.startswith("../topics/"):
                target = value[3:]
            elif tag == "link" and Path(parsed.path).name in ("commonltr.css", "commonrtl.css"):
                target = os.path.relpath(root / Path(parsed.path).name, page.parent).replace(os.sep, "/")
            if target and target != value:
                updated = raw.replace(f'{attr}="{escape(value, quote=True)}"', f'{attr}="{escape(target, quote=True)}"')
                content = content.replace(raw, updated)
        if include_pdf and page == root / "index.html" and 'href="pdf/zhiya-guochuan-agent.pdf"' not in content:
            link = '<p class="shortdesc"><a href="pdf/zhiya-guochuan-agent.pdf">查看 PDF 版本</a></p>'
            content = content.replace("</h1>", "</h1>\n" + link, 1)
        if desktop and CHROME_MARK in content:
            content = re.sub(r'<a href="(?:\.\./)*studio/index.html">文档工坊</a>',
                             f'<a href="{DOWNLOAD}">下载 Windows 版</a>', content)
        if desktop and page == root / "index.html":
            link = (f'<p class="studio-start"><a href="{DOWNLOAD}">下载智能体文档工坊（Windows x64）</a>'
                    f' · <a href="{REPO}/blob/main/AI_GUIDE.md">使用指南</a>'
                    f' · <a href="{REPO}/releases/latest">版本与校验值</a></p>')
            if 'class="studio-start"' in content:
                content = re.sub(r'<p class="studio-start">.*?</p>', link, content, count=1, flags=re.S)
            else:
                content = content.replace("</h1>", "</h1>\n" + link, 1)
        page.write_text(content, encoding="utf-8")
    header_links = list(links)
    if include_pdf:
        header_links.insert(0, ("PDF 版本", "pdf/zhiya-guochuan-agent.pdf"))
    if desktop:
        header_links.insert(0, ("下载 Windows 版", DOWNLOAD))
    decorate(root, header_links, parent)


def check(root, require_pdf):
    missing = []
    count = 0
    for page in root.rglob("*.html"):
        count += 1
        parser = References()
        parser.feed(page.read_text(encoding="utf-8"))
        for _, _, value, raw in parser.items:
            parsed = urlsplit(value)
            if parsed.scheme or parsed.netloc or not parsed.path or PARENT_MARK in raw:
                continue
            target = (page.parent / unquote(parsed.path)).resolve()
            if not require_pdf and target == root / "pdf" / "zhiya-guochuan-agent.pdf":
                continue
            if not target.is_relative_to(root) or not target.exists():
                missing.append(f"{page.relative_to(root)}: {value}")
    if not count:
        raise SystemExit("No HTML files found.")
    if missing:
        raise SystemExit("Invalid local links:\n" + "\n".join(missing))
    print(f"Checked local links in {count} HTML files.")


NAMED_LINKS = {
    "case": ("完整案例", "examples/review-assistant/index.html"),
    "github": ("GitHub", "https://github.com/Wxyzi/zhiyiguochuan"),
}


def parse_link(value, default_label=None):
    """Accept LABEL=HREF, a short name from NAMED_LINKS, or a bare HREF with a default label."""
    if value in NAMED_LINKS:
        return NAMED_LINKS[value]
    if "=" in value:
        return tuple(value.split("=", 1))
    if default_label:
        return default_label, value
    raise SystemExit(f"Unknown link: {value}. Use LABEL=HREF or one of {', '.join(NAMED_LINKS)}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("--check", action="store_true", help="Check existing output, including the PDF link.")
    parser.add_argument("--desktop", action="store_true", help="Link to the latest Windows application.")
    parser.add_argument("--no-pdf", action="store_true", help="Prepare an HTML-only site without adding a PDF link.")
    parser.add_argument("--link", action="append", default=[], metavar="LABEL=HREF",
                        help="Add a header link; local paths are relative to the site root.")
    parser.add_argument("--parent", metavar="LABEL=HREF",
                        help="Link back to an enclosing site; the target lies outside this output.")
    args = parser.parse_args()
    root = args.site.resolve()
    links = [parse_link(item) for item in args.link]
    parent = parse_link(args.parent, default_label="主文档") if args.parent else None
    if not args.check:
        prepare(root, include_pdf=not args.no_pdf, links=links, parent=parent, desktop=args.desktop)
    check(root, require_pdf=args.check)


if __name__ == "__main__":
    main()
