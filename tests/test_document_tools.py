"""Regression tests for source validation and published local links."""

from contextlib import redirect_stdout
import io
from pathlib import Path
import sys
import tempfile
import unittest
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from check_docs import inspect
from prepare_site import check, parse_link, prepare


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


class SiteChromeChecks(unittest.TestCase):
    """The header, sidebar and stylesheet that prepare_site adds to DITA-OT pages."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        (self.root / "topics").mkdir()
        (self.root / "commonltr.css").write_text("body {}", encoding="utf-8")
        (self.root / "index.html").write_text(
            '<html><head><title>Docs</title></head><body id="map"><h1>Docs</h1>'
            '<nav><ul class="map"><li><a href="../topics/a.html">A</a></li>'
            '<li><a href="../topics/b.html">B</a></li></ul></nav></body></html>',
            encoding="utf-8",
        )
        for name in ("a", "b"):
            (self.root / f"topics/{name}.html").write_text(
                f'<html><head><link rel="stylesheet" href="../commonltr.css"></head>'
                f'<body id="{name}"><main><h1>{name}</h1></main></body></html>',
                encoding="utf-8",
            )

    def build(self, **options):
        with redirect_stdout(io.StringIO()):
            prepare(self.root, include_pdf=False, **options)
            check(self.root, require_pdf=False)

    def test_topic_gets_header_sidebar_and_current_marker(self):
        self.build(links=[("GitHub", "https://example.org/repo")])
        page = (self.root / "topics/a.html").read_text(encoding="utf-8")
        self.assertIn('href="../index.html">Docs</a>', page)
        self.assertIn('href="../topics/a.html" aria-current="page"', page)
        self.assertIn('href="../topics/b.html">B', page)
        self.assertIn('href="../site.css"', page)
        self.assertIn('href="https://example.org/repo"', page)
        self.assertTrue((self.root / "site.css").exists())

    def test_pdf_header_link_waits_for_pdf_build(self):
        with redirect_stdout(io.StringIO()):
            prepare(self.root)
            check(self.root, require_pdf=False)
        self.assertIn('href="../pdf/zhiya-guochuan-agent.pdf"', (self.root / "topics/a.html").read_text(encoding="utf-8"))
        with self.assertRaisesRegex(SystemExit, "zhiya-guochuan-agent.pdf"):
            check(self.root, require_pdf=True)

    def test_index_has_header_without_sidebar(self):
        self.build()
        index = (self.root / "index.html").read_text(encoding="utf-8")
        self.assertIn("site-header", index)
        self.assertNotIn("site-toc", index)
        self.assertIn('href="topics/a.html"', index)

    def test_running_twice_does_not_duplicate_chrome(self):
        self.build()
        self.build()
        page = (self.root / "topics/a.html").read_text(encoding="utf-8")
        self.assertEqual(page.count("site-header"), 1)
        self.assertEqual(page.count("site.css"), 1)

    def test_nested_site_is_left_for_its_own_run(self):
        nested = self.root / "examples/demo"
        nested.mkdir(parents=True)
        (nested / "index.html").write_text(
            "<html><head><title>Demo</title></head><body><nav><ul></ul></nav></body></html>",
            encoding="utf-8",
        )
        self.build()
        self.assertNotIn("site-header", (nested / "index.html").read_text(encoding="utf-8"))
        with redirect_stdout(io.StringIO()):
            prepare(nested, include_pdf=False, parent=("Main", "../../index.html"))
            check(nested, require_pdf=False)
        self.assertIn('data-parent-site href="../../index.html"', (nested / "index.html").read_text(encoding="utf-8"))

    def test_parent_link_is_relative_to_each_page(self):
        with redirect_stdout(io.StringIO()):
            prepare(self.root, include_pdf=False, parent=("Main", "../index.html"))
        page = (self.root / "topics/a.html").read_text(encoding="utf-8")
        self.assertIn('data-parent-site href="../../index.html"', page)

    def test_named_links_and_labels(self):
        self.assertEqual(parse_link("github")[0], "GitHub")
        self.assertEqual(parse_link("../../index.html", default_label="主文档"), ("主文档", "../../index.html"))
        self.assertEqual(parse_link("Home=../index.html"), ("Home", "../index.html"))
        with self.assertRaises(SystemExit):
            parse_link("unknown")

    def test_studio_publishes_web_editor_and_only_ai_bundle(self):
        prepare(self.root, include_pdf=False, studio=True)
        with redirect_stdout(io.StringIO()):
            check(self.root, require_pdf=False)
        page = (self.root / "topics/a.html").read_text(encoding="utf-8")
        self.assertIn('href="../studio/index.html"', page)
        self.assertFalse((self.root / "agent-docs-studio.zip").exists())
        home = (self.root / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="agent-docs-studio-ai.zip"', home)
        self.assertNotIn("agent-docs-studio.zip", home)
        hosted = (self.root / "studio/index.html").read_text(encoding="utf-8")
        self.assertNotIn("data-site-chrome", hosted)
        self.assertIn('name="studio-direct"', hosted)
        self.assertIn("worker-src 'self'", hosted)
        self.assertIn("connect-src 'none'", hosted)
        self.assertTrue((self.root / "studio/direct.worker.js").is_file())
        with ZipFile(self.root / "agent-docs-studio-ai.zip") as bundle:
            self.assertIn("studio_ai.py", bundle.namelist())
            self.assertIn("AI_GUIDE.md", bundle.namelist())
            self.assertIn("LICENSE", bundle.namelist())
            self.assertIn("studio/vendor/NOTICE.txt", bundle.namelist())
            self.assertIn("studio/assistant.js", bundle.namelist())
            self.assertIn(b"connect-src 'none';", bundle.read("studio/index.html"))
            for name in bundle.namelist():
                if name.startswith("studio/") and name != "studio/index.html":
                    self.assertEqual(bundle.read(name), (self.root / name).read_bytes())
            self.assertNotIn(b"studio-local", bundle.read("studio/index.html"))
            self.assertNotIn(b"studio-direct", bundle.read("studio/index.html"))
            self.assertNotIn("studio/direct.worker.js", bundle.namelist())

    def test_republishing_removes_retired_download_and_updates_existing_link(self):
        old = self.root / "agent-docs-studio.zip"
        old.write_bytes(b"previous output")
        index = self.root / "index.html"
        index.write_text(index.read_text(encoding="utf-8").replace(
            "</h1>", '</h1><p class="studio-start"><a href="agent-docs-studio.zip">ZIP</a></p>'
        ), encoding="utf-8")
        prepare(self.root, include_pdf=False, studio=True)
        self.assertFalse(old.exists())
        home = index.read_text(encoding="utf-8")
        self.assertEqual(home.count('class="studio-start"'), 1)
        self.assertIn('href="agent-docs-studio-ai.zip"', home)
        self.assertNotIn(old.name, home)


if __name__ == "__main__":
    unittest.main()
