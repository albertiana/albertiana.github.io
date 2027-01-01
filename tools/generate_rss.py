#!/usr/bin/env python3
"""Generate the journal's RSS feed from the public archive."""
from datetime import datetime
from email.utils import format_datetime
from html.parser import HTMLParser
from pathlib import Path
import argparse
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://albertiana.github.io"
ATOM = "http://www.w3.org/2005/Atom"
ET.register_namespace("atom", ATOM)

class Archive(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
        self.current = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "li" and "entry" in attrs.get("class", "").split():
            self.current = dict(attrs)
            self.items.append(self.current)
        elif self.current is not None and tag == "time" and "note-updated" not in attrs.get("class", "").split():
            # RSS publication date remains the original date when a separate revision date is shown.
            self.current["timestamp"] = attrs.get("datetime", "")
        elif self.current is not None and tag == "a":
            href = attrs.get("href", "")
            if re.fullmatch(r"articles/[A-Za-z0-9_-]+\.html", href):
                self.current["href"] = href

    def handle_endtag(self, tag):
        if tag == "li":
            self.current = None

def read(path, staged=False):
    if staged:
        return subprocess.check_output(["git", "show", f":{path}"], cwd=ROOT).decode("utf-8")
    return (ROOT / path).read_text(encoding="utf-8")

def generate(staged=False):
    parser = Archive()
    parser.feed(read("journal/index.html", staged))
    if not parser.items:
        raise ValueError("No public archive entries found.")
    entries = []
    seen = set()
    for item in parser.items:
        href = item["href"]
        if href in seen:
            raise ValueError(f"Duplicate article: {href}")
        seen.add(href)
        if staged:
            subprocess.run(["git", "cat-file", "-e", f":journal/{href}"], cwd=ROOT, check=True)
        elif not (ROOT / "journal" / href).is_file():
            raise FileNotFoundError(href)
        timestamp = datetime.fromisoformat(item["timestamp"].replace("Z", "+00:00"))
        if timestamp.tzinfo is None:
            raise ValueError(f"Missing timezone: {href}")
        entries.append((timestamp, item))
    entries.sort(key=lambda x: x[0], reverse=True)
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    def add(parent, name, text):
        ET.SubElement(parent, name).text = text
    add(channel, "title", "岡北研究室｜研究ノート")
    add(channel, "link", BASE + "/journal/")
    add(channel, "description", "建築を訪ねた記録、読書、ゼミでの議論、建築史・建築論をめぐる考察。")
    add(channel, "language", "ja")
    add(channel, "lastBuildDate", format_datetime(entries[0][0]))
    ET.SubElement(channel, f"{{{ATOM}}}link", href=BASE+"/journal/feed.xml", rel="self", type="application/rss+xml")
    for timestamp, item in entries:
        entry = ET.SubElement(channel, "item")
        url = BASE + "/journal/" + item["href"]
        add(entry, "title", item["data-title"])
        add(entry, "link", url)
        ET.SubElement(entry, "guid", isPermaLink="true").text = url
        add(entry, "pubDate", format_datetime(timestamp))
        if item.get("data-excerpt"):
            add(entry, "description", item["data-excerpt"])
        if item.get("data-category"):
            add(entry, "category", item["data-category"])
    ET.indent(rss, space="  ")
    return ET.tostring(rss, encoding="utf-8", xml_declaration=True) + b"\n", len(entries)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--staged", action="store_true", help="Read the index staged for Git commit")
    ap.add_argument("--check", action="store_true", help="Check that the feed matches the archive")
    args = ap.parse_args()
    content, count = generate(args.staged)
    destination = ROOT / "journal/feed.xml"
    if args.check:
        if destination.read_bytes() != content:
            raise SystemExit("RSS is out of date; run tools/generate_rss.py")
    else:
        destination.write_bytes(content)
    print(f"RSS: {count} public articles")
