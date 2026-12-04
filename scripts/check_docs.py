"""Check project XML, topic metadata, IDs, and local source references."""

import argparse
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET


PATTERNS = (
    "maps/**/*.ditamap", "topics/**/*.dita", "ditaval/**/*.ditaval",
    "templates/**/*.ditamap", "templates/**/*.dita",
    "examples/**/*.ditamap", "examples/**/*.dita",
)
GENERATED_DIRS = {"build", "temp", ".temp", ".out", "__pycache__"}


def inspect(root):
    root = Path(root).resolve()
    documents = {}
    errors = []
    paths = sorted({
        path.resolve() for pattern in PATTERNS for path in root.glob(pattern)
        if not GENERATED_DIRS.intersection(path.relative_to(root).parts)
    })
    for path in paths:
        label = path.relative_to(root).as_posix()
        try:
            tree = ET.parse(path).getroot()
        except ET.ParseError as exc:
            errors.append(f"{label}: invalid XML: {exc}")
            continue
        documents[path] = tree
        if tree.tag in ("concept", "task", "reference", "topic"):
            if not tree.get("id"):
                errors.append(f"{label}: missing topic id")
            title = tree.find("title")
            if title is None or not "".join(title.itertext()).strip():
                errors.append(f"{label}: missing title")
        if tree.tag in ("concept", "task", "reference"):
            summary = tree.find("shortdesc")
            if summary is None or not "".join(summary.itertext()).strip():
                errors.append(f"{label}: missing shortdesc")
        seen = set()
        for element in tree.iter():
            identity = element.get("id")
            if identity and identity in seen:
                errors.append(f"{label}: duplicate id: {identity}")
            if identity:
                seen.add(identity)

    for path, tree in documents.items():
        label = path.relative_to(root).as_posix()
        for element in tree.iter():
            for attribute in ("href", "conref"):
                value = element.get(attribute)
                if not value or element.get("scope") in ("external", "peer"):
                    continue
                parsed = urlsplit(value)
                if parsed.scheme or parsed.netloc:
                    continue
                target = (path.parent / unquote(parsed.path)).resolve() if parsed.path else path
                if not target.is_relative_to(root) or not target.is_file():
                    errors.append(f"{label}: missing local resource: {value}")
                    continue
                target_tree = documents.get(target)
                if parsed.fragment and target_tree is not None:
                    identifiers = {item.get("id") for item in target_tree.iter() if item.get("id")}
                    parts = unquote(parsed.fragment).split("/")
                    if any(part not in identifiers for part in parts if part):
                        errors.append(f"{label}: missing fragment: {value}")
    if not paths:
        errors.append("No project DITA/XML files found.")
    return len(paths), errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", nargs="?", type=Path, default=Path(__file__).resolve().parent.parent)
    args = parser.parse_args()
    count, errors = inspect(args.root)
    if errors:
        raise SystemExit("Source checks failed:\n" + "\n".join(errors))
    print(f"Checked XML, metadata, IDs, and local references in {count} files.")
    print("Full DITA grammar, key resolution, and publishing still require DITA-OT or Oxygen.")


if __name__ == "__main__":
    main()
