"""Refresh the editor's list of public pages linking to each research note."""
from pathlib import Path
import json
import re
ROOT = Path(__file__).resolve().parents[1]
catalog = json.loads((ROOT / 'journal/catalog.json').read_text())
refs = {item['id']: [] for item in catalog}
for page in sorted(ROOT.rglob('*.html')):
    rel = page.relative_to(ROOT)
    if any(part in ('.git', 'editor-preview', 'editor') for part in rel.parts):
        continue
    name = rel.as_posix()
    for article_id in re.findall(r'(?:(?:journal/)?articles/|href=")([0-9a-f]{12})\.html', page.read_text()):
        if article_id in refs and name != f'journal/articles/{article_id}.html' and name not in refs[article_id]:
            refs[article_id].append(name)
(ROOT / 'journal/editor/references.json').write_text(json.dumps(refs, ensure_ascii=False, indent=2) + '\n')
print(f"Editor reference inventory: {len(refs)} research notes")
