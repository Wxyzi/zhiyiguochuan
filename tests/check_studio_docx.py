"""Check the Word download created by the offline Chromium test."""
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

path = Path(__file__).resolve().parents[1] / "build/studio-check/guide.docx"
ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

with ZipFile(path) as archive:
    assert archive.testzip() is None
    for name in archive.namelist():
        if name.endswith((".xml", ".rels")):
            ET.fromstring(archive.read(name))
    root = ET.fromstring(archive.read("word/document.xml"))
    text = "".join(node.text or "" for node in root.findall(".//w:t", ns))
    assert "测试 & <审校>" in text and "Review & Notes" in text
    assert "问题处理" in text and "Troubleshooting" in text
    assert len(root.findall(".//w:pStyle[@w:val='Heading1']", ns)) == 8
    assert root.find(".//w:pageBreakBefore", ns) is not None
    assert root.find(".//w:pgSz[@w:w='11906'][@w:h='16838']", ns) is not None
    assert b"PAGE" in archive.read("word/footer1.xml")
print("Verified bilingual DOCX: headings, content, page break, A4 layout and footer.")
