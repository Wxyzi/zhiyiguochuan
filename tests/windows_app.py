"""Launch only the packaged EXE, outside the repository and without Python on PATH."""
from contextlib import contextmanager
import ctypes
from ctypes import wintypes
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time
from urllib.request import urlopen

from desktop import start_server
from studio_ai import STUDIO_FILES


@contextmanager
def packaged_editor(exe):
    with socket.socket() as reserved:
        reserved.bind(("127.0.0.1", 0))
        reserved.listen()
        port = reserved.getsockname()[1]
        with start_server(port) as fallback:
            assert fallback.server_port != port
            assert fallback.server_address[0] == "127.0.0.1"
    host = f"127.0.0.1:{port}"
    origin = "http://" + host
    user32 = ctypes.windll.user32
    user32.FindWindowW.restype = wintypes.HWND
    user32.PostMessageW.argtypes = (wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM)
    with tempfile.TemporaryDirectory(prefix="工坊 test ") as temp:
        app = shutil.copyfile(exe, Path(temp) / exe.name)
        env = {k: v for k, v in os.environ.items() if not k.upper().startswith(("PYTHON", "TCL_", "TK_"))}
        env["PATH"] = str(Path(os.environ["SystemRoot"]) / "System32")
        args = [app, "--no-browser", "--port", str(port)]
        child = subprocess.Popen(args, cwd=temp, env=env)
        hwnd = None
        try:
            deadline = time.monotonic() + 40
            while time.monotonic() < deadline and child.poll() is None:
                hwnd = user32.FindWindowW(None, f"智能体文档工坊 · {host}")
                if hwnd:
                    break
                time.sleep(0.1)
            assert hwnd, f"Launcher failed to start: {child.poll()}"
            for name in STUDIO_FILES:
                with urlopen(origin + "/" + name, timeout=4) as response:
                    assert response.read(), name
            subprocess.run(args, cwd=temp, env=env, timeout=25, check=True)
            assert child.poll() is None
            yield origin
        finally:
            if hwnd:
                user32.PostMessageW(hwnd, 0x0010, 0, 0)  # WM_CLOSE
            try:
                child.wait(timeout=12)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait()
                raise
        assert child.returncode == 0
        with socket.socket() as probe:
            assert probe.connect_ex(("127.0.0.1", port)) != 0, "Server still running after exit"
        print("Passed: isolated EXE, occupied port, all assets, repeat launch and window close.")
