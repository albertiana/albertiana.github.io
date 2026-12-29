"""Set the site-wide publication/update date in JST."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import re

file = Path(__file__).resolve().parent.parent / "site-footer.js"
source = file.read_text(encoding="utf-8")
today = datetime.now(timezone(timedelta(hours=9))).date().isoformat()
updated, count = re.subn(
    r"const updated = '\d{4}-\d{2}-\d{2}';",
    f"const updated = '{today}';",
    source,
)
assert count == 1, "Site update date declaration missing"
if source != updated:
    file.write_text(updated, encoding="utf-8")
