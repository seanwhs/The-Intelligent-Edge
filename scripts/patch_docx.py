#!/usr/bin/env python3
"""patch_docx.py - post-process generated DOCX files for cross-engine safety.

1. Adds the explicit format switch to footer PAGE fields (PAGE \\* arabic
   \\* MERGEFORMAT) so WPS renders body page numbers correctly.
2. Removes empty <w:pgNumType/> elements that docx-js emits on the cover
   section (confuses WPS).
Usage: python3 scripts/patch_docx.py <file.docx> [...]
License: MIT
"""
import re
import shutil
import sys
import tempfile
import zipfile


def patch(path: str) -> None:
    tmp = tempfile.mktemp(suffix=".docx")
    with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename.startswith("word/footer") and item.filename.endswith(".xml"):
                text = data.decode("utf-8")
                text = re.sub(
                    r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)",
                    r"\1 PAGE \\* arabic \\* MERGEFORMAT \2",
                    text,
                )
                data = text.encode("utf-8")
            elif item.filename == "word/document.xml":
                text = data.decode("utf-8")
                text = text.replace("<w:pgNumType/>", "")
                data = text.encode("utf-8")
            zout.writestr(item, data)
    shutil.move(tmp, path)
    print(f"patched {path}")


if __name__ == "__main__":
    for p in sys.argv[1:]:
        patch(p)
