"""Render a five-level content tree to static, directly addressable pages."""
import argparse
import hashlib
import json
import shutil
from collections import Counter, defaultdict
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from jinja2 import Environment, FileSystemLoader, StrictUndefined

PACKAGE = Path(__file__).resolve().parent


def prepare(node, site, depth=1, page=None, parents=()):
    """Resolve default destinations bottom-up, keeping ordering independent of IDs."""
    node.setdefault("label", node.get("title"))
    label = node["label"]
    path = " / ".join((*parents, label or "?"))
    page = node.get("page", page)
    children = node.setdefault("children", [])
    if not label or depth > 5 or not (children or node.get("article")):
        raise ValueError(f"Invalid or empty section at {path}")
    if "article" in node and children:
        overview = {key: node.pop(key) for key in ("article", "title", "style") if key in node}
        children.insert(0, dict(overview, label=site["overview"]))
    if children:
        for child in children:
            prepare(child, site, depth + 1, page, (*parents, label))
        page = children[0]["page"]
        node["href"] = children[0]["href"]
        if depth == 4:
            if any(child["page"] != page for child in children):
                raise ValueError(f"Topics must share a document at {path}")
            node["href"] = f'{page}.html#{node["id"]}'
        elif depth <= 2 and page == node.get("page", page) and "source" not in node:
            node["href"] = f"{page}.html"
    else:
        if page not in site["pages"] or not node.get("title"):
            raise ValueError(f"Missing page or title at {path}")
        node["href"] = f'{page}.html#{node["article"]}'
        node["path"] = " / ".join(parents[1:] or parents)
    node["page"] = page


def leaves(node, depth=1):
    if not node["children"]:
        yield node, None
    elif depth == 4:
        for child in node["children"]:
            yield child, node
    else:
        for child in node["children"]:
            yield from leaves(child, depth + 1)


def render_article(env, article, area):
    source = f'{area.get("source", article["page"])}/{article["article"]}.html'
    module = env.get_template(source).make_module({"article": article})
    body = str(module)
    fragment = BeautifulSoup(body, "html.parser")
    toc = []
    for block in fragment.select("[data-toc]"):
        heading = block.find(["h2", "h3", "h4"])
        if not block.get("id") or not (block["data-toc"] or heading):
            raise ValueError(f"Missing ID or heading for directory entry in {source}")
        toc.append((block["id"], block["data-toc"] or heading.get_text(" ", strip=True)))
    marker = 0
    for nav in fragment.select("nav[data-local-links]"):
        links = "".join(f'<a href="#{escape(key)}">{escape(title)}</a>'
                        for key, title in toc if nav.parent.find(id=key))
        marker = body.index(">", body.index("data-local-links", marker)) + 1
        body = body[:marker] + links + body[marker:]
    return dict(article, body=body, summary=getattr(module, "summary", ""), toc=toc)


def number_nodes(nodes, site, prefix="", depth=1):
    """Count siblings independently, reserving zero for a leading overview."""
    mode = site["numbering"]
    position = 0
    for index, node in enumerate(nodes):
        home = depth == 1 and node["page"] == site.get("homepage")
        if mode == "hierarchical" and not home:
            if index or node["label"] not in (site["overview"], "总览"):
                position += 1
            number = node.get("number", f"{prefix}.{position}" if prefix else str(position))
        elif mode == "local" and depth in (3, 4):
            number = str(index + 1) if depth == 3 else f"{prefix}.{index + 1}"
        else:
            number = ""
        node["number"] = number
        node["sidebar_number"] = number if node.get("show_numbers", True) else ""
        number_nodes(node["children"], site, number, depth + 1)


def validate(outputs, sidebar_numbers):
    docs = {file: BeautifulSoup(html, "html.parser") for file, html in outputs.items()}
    ids = {}
    for file, doc in docs.items():
        counts = Counter(el["id"] for el in doc.select("[id]"))
        duplicates = [key for key, count in counts.items() if count > 1]
        if duplicates:
            raise ValueError(f"{file}: duplicate IDs {duplicates}")
        ids[file] = set(counts)
        actual = [el.get_text(strip=True) for el in doc.select(".sidebar nav .tree-index")]
        if actual != sidebar_numbers.get(file, []):
            raise ValueError(f"{file}: invalid sidebar numbering")
        for toc in doc.select("[data-lesson-toc]"):
            owner = doc.find(id=toc["data-lesson-toc"])
            for link in toc.select("a"):
                if not owner or not owner.find(id=link["href"][1:]):
                    raise ValueError(f"{file}: misplaced entry {link}")
    for file, doc in docs.items():
        for link in doc.select("a[href]"):
            url = urlsplit(link["href"])
            if url.scheme or url.netloc or (url.path and not url.path.endswith(".html")):
                continue
            target = (file.parent / url.path) if url.path else file
            if target not in ids or (url.fragment and url.fragment not in ids[target]):
                raise ValueError(f"{file}: broken link {link['href']}")
    return ids


def legacy_pages(env, outputs, ids, legacy):
    """Route old combined pages by the IDs of their new destinations."""
    for filename, spec in legacy.items():
        path = Path(filename)
        if path.name != filename or path.suffix != ".html" or path in outputs:
            raise ValueError(f"Invalid legacy page: {filename}")
        default = spec["default"] + ".html"
        if Path(default) not in ids:
            raise ValueError(f"Unknown destination: {default}")
        routes = {}
        for page in spec["pages"]:
            target = page + ".html"
            for key in sorted(ids[Path(target)] - {"content"}):
                if key in routes:
                    raise ValueError(f"Ambiguous anchor: {filename}#{key}")
                routes[key] = f"{target}#{key}"
        for key, destination in spec.get("aliases", {}).items():
            target, _, fragment = destination.partition("#")
            if fragment not in ids[Path(target)]:
                raise ValueError(f"Broken legacy destination: {destination}")
            routes[key] = destination
        outputs[path] = env.get_template("redirect.html").render(
            default=default, routes=routes)


def build(root):
    source = root / "content"
    site = json.loads((root / "site.json").read_text(encoding="utf-8"))
    if not site.get("sections"):
        raise ValueError("Expected at least one section in site.json")
    site.setdefault("language", "zh-CN")
    site.setdefault("overview", "综述")
    site.setdefault("toc", "本页目录")
    site.setdefault("subtitle", "")
    env = Environment(loader=FileSystemLoader([PACKAGE / "templates", source]),
                      autoescape=True, undefined=StrictUndefined, trim_blocks=True,
                      lstrip_blocks=True, keep_trailing_newline=True)
    for name, filename in site.get("data", {}).items():
        env.globals[name] = json.loads((source / filename).read_text())

    def version(file):
        digest = hashlib.sha256((root / file).read_bytes()).hexdigest()[:12]
        return f"{file}?v={digest}"

    brand = " · ".join(filter(None, (site["brand"], site.get("subtitle"))))
    env.globals.update(site=site, brand=brand, version=version)
    if site.setdefault("numbering", "local") not in ("local", "hierarchical", "none"):
        raise ValueError("Unknown numbering mode")
    homepage = site.get("homepage")
    if "homepage" in site and not any(
        homepage and node.get("page") == homepage and node.get("article") and not node.get("children")
        for node in site["sections"]
    ):
        raise ValueError("homepage must name a standalone top-level page")
    for section in site["sections"]:
        prepare(section, site)
        if section.get("single_document"):
            for area in section["children"]:
                if not area.get("source"):
                    raise ValueError("Each combined area needs a source directory")
                first, _ = next(leaves(area, depth=2))
                area["href"] = first["href"]
            section["href"] = section["children"][0]["href"]
        if section["page"] == homepage:
            section["href"] = "index.html"
    number_nodes(site["sections"], site)
    outputs = {}
    sidebar_numbers = {}
    for section in site["sections"]:
        combined = section.get("single_document", False)
        areas = section["children"] or [section]
        pages = defaultdict(list)
        page_areas = defaultdict(dict)
        for area in areas:
            area["key"] = area["source"] if combined else area["page"]
            for article, group in leaves(area, depth=2 if area is not section else 1):
                page = article["page"]
                if combined and page != section["page"]:
                    raise ValueError("A combined section must share one page")
                existing = page_areas[page].get(area["key"])
                if existing is not None and existing is not area:
                    raise ValueError(f"{page}.html has duplicate area {area['key']}")
                page_areas[page][area["key"]] = area
                rendered = render_article(env, article, area)
                pages[page].append(dict(rendered, group=group, area_key=area["key"]))
        for page, articles in pages.items():
            if not page or page == "index" or Path(page).name != page:
                raise ValueError(f"Invalid page name: {page}")
            file = Path("index.html" if page == homepage else f"{page}.html")
            if file in outputs:
                raise ValueError(f"{file} belongs to multiple sections")
            entries = list(page_areas[page].values())
            sidebars = [area for area in entries if area is not section and area["children"]]
            sidebar_numbers[file] = [
                item["sidebar_number"] for area in sidebars for node in area["children"]
                for item in (node, *node["children"])
                if area.get("show_numbers", True) and item["sidebar_number"]
            ]
            outputs[file] = env.get_template("page.html").render(
                section=section, area=entries[0], sidebars=sidebars, articles=articles,
                assets=site["pages"][page])
    if not homepage:
        outputs[Path("index.html")] = env.get_template("index.html").render(
            entry=site["sections"][0]["href"])
    ids = validate(outputs, sidebar_numbers)
    legacy_pages(env, outputs, ids, site.get("legacy", {}))
    return outputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify generated files without writing")
    parser.add_argument("--output", type=Path, help="Build a separate static site directory")
    args = parser.parse_args()
    root = PACKAGE.parent
    output = args.output.resolve() if args.output else root
    folders = (Path("lantai/static"), Path("assets"))
    if any(output.is_relative_to(root / folder) for folder in folders):
        parser.error("Choose an output directory outside static resources")
    pages = build(root)
    for filename, html in pages.items():
        dest = output / filename
        if args.check:
            if not dest.is_file() or dest.read_text(encoding="utf-8") != html:
                raise SystemExit(f"Outdated {dest}. Run python3 lantai/build.py")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(html, encoding="utf-8")

    if output != root:
        for folder in folders:
            source = root / folder
            if not source.is_dir():
                continue
            if args.check:
                for asset in source.rglob("*"):
                    if asset.is_file():
                        dest = output / asset.relative_to(root)
                        if not dest.is_file() or dest.read_bytes() != asset.read_bytes():
                            raise SystemExit(f"Outdated {dest}")
            else:
                shutil.copytree(source, output / folder, dirs_exist_ok=True)
    print(f"Validated {len(pages)} static pages")


if __name__ == "__main__":
    main()
