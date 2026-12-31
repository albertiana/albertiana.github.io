#!/usr/bin/env python3
"""Sync article social preview metadata from the curated journal thumbnail map.

Uses already-published figures, including a thumbnail shared by another note
when both articles contain the identical source figure. It does not generate
new images or change any article text. Run after selecting a new thumbnail.
"""
import html
import json
import mimetypes
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://albertiana.github.io"
JOURNAL = ROOT / "journal"
GENERIC = {
    "url": SITE + "/images/share-card.jpg",
    "type": "image/jpeg",
    "width": 1200,
    "height": 630,
    "alt": "岡北研究室。岡北一孝、リミニのテンピオ・マラテスティアーノ、研究室のアイコン。",
}


class Figures(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = {}

    def handle_starttag(self, tag, attrs):
        if tag == "img":
            a = dict(attrs)
            if a.get("src", "").startswith("../images/"):
                self.images[Path(a["src"]).name] = a.get("alt", "")


def replace_tag(head, key, value, optional=False):
    attr = "property" if key.startswith("og:") else "name"
    pattern = r'(<meta ' + attr + '="' + re.escape(key) + r'" content=")[^"]*(">)'
    value = html.escape(str(value), quote=True)
    result, count = re.subn(pattern, lambda m: m[1] + value + m[2], head)
    if count == 1:
        return result
    if count == 0 and optional:
        anchor = r'(<meta name="twitter:image" content="[^"]*">)'
        result, count = re.subn(anchor, lambda m: m[0] + '\n<meta name="' + key + '" content="' + value + '">', head)
        assert count == 1, key
        return result
    raise ValueError(f"Expected exactly one {key} tag; found {count}")


def main():
    thumbnails = json.loads((JOURNAL / "thumbnail-map.json").read_text())
    by_source = {v["source"]: v for v in thumbnails.values()}
    counts = {"illustrated": 0, "text_only": 0, "changed": 0}
    for path in sorted((JOURNAL / "articles").glob("*.html")):
        source = path.read_text()
        head, body = source.split("</head>", 1)
        article = body.split('<article class="article-body">', 1)[1].split("</article>", 1)[0]
        f = Figures()
        f.feed(article)
        thumb = thumbnails.get(path.stem)
        if thumb and thumb["source"] not in f.images:
            raise ValueError(f"{path.name}: selected thumbnail is not in the article")
        if not thumb:
            thumb = next((by_source[p] for p in f.images if p in by_source), None)
        if thumb:
            asset = JOURNAL / "thumbs" / thumb["thumb"]
            if not asset.is_file():
                raise FileNotFoundError(asset)
            preview = {
                "url": SITE + "/journal/thumbs/" + quote(asset.name),
                "type": mimetypes.guess_type(asset.name)[0],
                "width": thumb["width"],
                "height": thumb["height"],
                "alt": f.images[thumb["source"]] or thumb["alt"],
            }
            if preview["type"] not in ("image/jpeg", "image/png"):
                raise ValueError(f"{asset.name}: unsupported preview format")
            counts["illustrated"] += 1
        else:
            if f.images:
                raise ValueError(f"{path.name}: select a thumbnail in thumbnail-map.json")
            preview = GENERIC
            counts["text_only"] += 1
        for key, field in [
            ("og:image", "url"),
            ("og:image:type", "type"),
            ("og:image:width", "width"),
            ("og:image:height", "height"),
            ("og:image:alt", "alt"),
            ("twitter:image", "url"),
        ]:
            head = replace_tag(head, key, preview[field])
        if thumb or 'name="twitter:image:alt"' in head:
            head = replace_tag(head, "twitter:image:alt", preview["alt"], optional=True)
        updated = head + "</head>" + body
        if updated != source:
            path.write_text(updated)
            counts["changed"] += 1
    print(counts)


if __name__ == "__main__":
    main()
