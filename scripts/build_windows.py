"""Build the portable Windows x64 release from a clean PyInstaller environment."""
import hashlib
from pathlib import Path
import sys
import platform
import subprocess

from studio_ai import STUDIO, STUDIO_FILES

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
BUILD = ROOT / "build" / "windows"
DIST = BUILD / "dist"


def main():
    if sys.platform != "win32" or sys.maxsize <= 2**32 or platform.machine().lower() not in ("amd64", "x86_64"):
        raise SystemExit("Build on Windows x64 with 64-bit Python.")
    BUILD.mkdir(parents=True, exist_ok=True)
    icon = SCRIPTS / "studio.ico"
    command = [
        sys.executable, "-m", "PyInstaller", "--noconfirm", "--clean", "--noupx",
        "--onefile", "--windowed", "--name", "AgentDocsStudio", "--icon", str(icon),
        "--specpath", str(BUILD), "--workpath", str(BUILD / "work"), "--distpath", str(DIST),
    ]
    # Do not include developer files, generated drafts or a whole working directory.
    for name in STUDIO_FILES:
        dest = (Path("studio") / name).parent.as_posix()
        command.extend(["--add-data", f"{STUDIO / name}:{dest}"])
    for path in [icon, ROOT / "LICENSE", Path(sys.base_prefix) / "LICENSE.txt"]:
        command.extend(["--add-data", f"{path}:."])
    subprocess.run([*command, str(SCRIPTS / "desktop.py")], cwd=ROOT, check=True)
    exe = DIST / "AgentDocsStudio.exe"
    digest = hashlib.sha256(exe.read_bytes()).hexdigest()
    exe.with_suffix(".exe.sha256").write_text(f"{digest}  {exe.name}\n", encoding="ascii")
    print(f"{exe}  SHA256: {digest}")


if __name__ == "__main__":
    main()
