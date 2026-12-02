# -*- coding: utf-8 -*-
"""Baut js/views-bundle.js aus den HTML-Bausteinen. Danach reicht ein Doppelklick auf index.html."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "views" / "manifest.json").read_text(encoding="utf-8"))
html = "".join((root / name).read_text(encoding="utf-8") for name in manifest)
bundle = (
    "/* Erzeugt von tools/build-views.py. Nicht von Hand ändern. */\n"
    "document.body.insertAdjacentHTML('afterbegin', "
    + json.dumps(html, ensure_ascii=False)
    + ");\n"
)
out = root / "js" / "views-bundle.js"
out.write_text(bundle, encoding="utf-8", newline="\n")
print(f"{out.name}: {len(manifest)} Teile, {len(html)} Zeichen")
