"""Regression tests for source validation and published local links."""

from contextlib import redirect_stdout
import io
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from check_docs import inspect
from prepare_site import check, prepare


class SourceChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root / "topics").mkdir()

    def write_topic(self, body="", summary="summary"):
        path = self.root / "topics/example.dita"
        path.write_text(
            f'<concept id="example"><title>Example</title><shortdesc>{summary}</shortdesc>'
            f'<conbody>{body}</conbody></concept>', encoding="utf-8"
        )
        return path

    def test_valid_source_and_external_reference(self):
        self.write_topic('<p><xref href="https://example.org/missing"/></p>')
        count, errors = inspect(self.root)
        self.assertEqual(count, 1)
        self.assertEqual(errors, [])

    def test_missing_file_and_fragment_are_reported(self):
        self.write_topic('<p><xref href="missing.dita"/><xref href="#example/missing"/></p>')
        _, errors = inspect(self.root)
        self.assertTrue(any("missing local resource" in value for value in errors))
        self.assertTrue(any("missing fragment" in value for value in errors))

    def test_duplicate_id_and_empty_summary_are_reported(self):
        self.write_topic('<p id="same"/><p id="same"/>', summary="")
        _, errors = inspect(self.root)
        self.assertTrue(any("duplicate id" in value for value in errors))
        self.assertTrue(any("missing shortdesc" in value for value in errors))

    def test_encoded_resource_path_is_resolved(self):
        (self.root / "topics/image name.png").write_bytes(b"test fixture")
        self.write_topic('<p><image href="image%20name.png"/></p>')
        self.assertEqual(inspect(self.root)[1], [])

    def test_generated_source_copies_are_ignored(self):
        self.write_topic()
        output = self.root / "examples/demo/build"
        output.mkdir(parents=True)
        (output / "broken.dita").write_text("<broken>", encoding="utf-8")
        count, errors = inspect(self.root)
        self.assertEqual((count, errors), (1, []))

    def test_malformed_xml_is_reported(self):
        self.write_topic().write_text("<concept>", encoding="utf-8")
        self.assertTrue(any("invalid XML" in value for value in inspect(self.root)[1]))


class SiteChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        (self.root / "topics").mkdir()
        (self.root / "commonltr.css").write_text("body {}", encoding="utf-8")
        (self.root / "index.html").write_text(
            '<h1>Example</h1><a href="../topics/example.html">Topic</a>', encoding="utf-8"
        )
        (self.root / "topics/example.html").write_text(
            '<link rel="stylesheet" href="../site/commonltr.css"><p>Content</p>', encoding="utf-8"
        )

    def test_html_only_output_has_no_pdf_link(self):
        prepare(self.root, include_pdf=False)
        with redirect_stdout(io.StringIO()):
            check(self.root, require_pdf=True)
        self.assertNotIn("pdf/zhiya-guochuan-agent.pdf", (self.root / "index.html").read_text())

    def test_pdf_is_required_after_generation(self):
        prepare(self.root)
        with self.assertRaisesRegex(SystemExit, "zhiya-guochuan-agent.pdf"):
            check(self.root, require_pdf=True)
        (self.root / "pdf").mkdir()
        (self.root / "pdf/zhiya-guochuan-agent.pdf").write_bytes(b"test fixture")
        with redirect_stdout(io.StringIO()):
            check(self.root, require_pdf=True)

    def test_local_reference_cannot_escape_output(self):
        prepare(self.root, include_pdf=False)
        (self.root / "topics/example.html").write_text('<a href="../../outside.html">Link</a>')
        with self.assertRaisesRegex(SystemExit, "outside.html"):
            check(self.root, require_pdf=True)


if __name__ == "__main__":
    unittest.main()
