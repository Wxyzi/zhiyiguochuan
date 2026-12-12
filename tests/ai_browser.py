"""Use only the disposable loopback fixture. Never read real credentials."""
from pathlib import Path
import json
import subprocess
import sys
from contextlib import nullcontext

from test_studio_ai import fixture

with fixture() as (server, provider):
    editor = nullcontext(server.origin)
    if len(sys.argv) == 2:
        from windows_app import packaged_editor
        editor = packaged_editor(Path(sys.argv[1]).resolve())
    with editor as origin:
        subprocess.run(["node", "tests/ai.browser.cjs", origin, provider.url],
                       check=True, cwd=Path(__file__).resolve().parents[1], timeout=90)
    calls = provider.calls
    assert len(calls) == 5, "Unexpected model invocation"
    assert len(calls[0][2]["messages"]) == 1
    payloads = [json.loads(call[2]["messages"][1]["content"]) for call in calls[1:]]
    assert payloads[0] == {"material": "请核对原文与译文，保留约数。"}
    assert payloads[1]["analysis"]["goal"] == "保留约数"
    assert set(payloads[2]["material"]) == {"name", "steps", "input", "output", "summary"}
    assert "Answer in Simplified Chinese" in calls[4][2]["messages"][0]["content"]
    assert "evidence" not in payloads[3]["material"]
    if origin == server.origin:
        assert not server.sessions
print("Verified: five intentional calls, both directions, minimal payloads, disconnected session.")
