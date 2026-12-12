"""Exercise the loopback companion against an in-process, non-billable provider."""
from contextlib import contextmanager
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
import threading
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import studio_ai as api

FAKE_KEY = "example-credential-not-real"


class Provider(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.calls.append((self.path, self.headers.get("Authorization"), data))
        if data["model"] == "denied":
            self.send_response(401)
            self.end_headers()
            self.wfile.write(b"Private provider error details")
            return
        if data["model"] == "redirect":
            self.send_response(307)
            self.send_header("Location", "/forbidden")
            self.end_headers()
            return
        system = data["messages"][0]["content"]
        if data["model"] == "malformed":
            result = "Not valid JSON"
        elif system.startswith("Analyze"):
            result = {"role": "译文助手", "goal": "保留约数", "risks": "没有说明使用入口"}
        elif system.startswith("Write"):
            result = {"name": "双语编辑", "summary": "核对数字", "input": "两段文字",
                      "output": "问题清单", "steps": "输入两段文字\n核对约 20% 的增幅"}
        elif system.startswith("Translate"):
            source = json.loads(data["messages"][1]["content"])["material"]
            if "Answer in English" in system:
                result = {k: "English: " + v for k, v in source.items()}
                result.update(name="Bilingual editor", steps="Enter both passages\nReview the increase of about 22%",
                              summary="Check numbers", input="Two passages", output="List of issues")
            else:
                result = {k: "译文示例" for k in source}
                result.update(name="示例新标题", entry="工作台入口")
        else:
            result = "OK"
        content = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False)
        self.send_response(200)
        self.end_headers()
        payload = {"choices": [{"message": {"content": content}, "finish_reason": "stop"}]}
        self.wfile.write(json.dumps(payload).encode())


@contextmanager
def fixture():
    with ThreadingHTTPServer(("127.0.0.1", 0), Provider) as provider, api.LocalStudio(0) as server:
        provider.calls = []
        provider.url = f"http://127.0.0.1:{provider.server_port}/v1"
        for service in (provider, server):
            threading.Thread(target=service.serve_forever, args=(0.05,), daemon=True).start()
        try:
            yield server, provider
        finally:
            server.shutdown()
            provider.shutdown()


class AiTests(unittest.TestCase):
    def setUp(self):
        context = fixture()
        self.server, self.provider = context.__enter__()
        self.addCleanup(context.__exit__, None, None, None)
        self.config = {"url": self.provider.url, "key": FAKE_KEY, "model": "demo"}

    def post(self, path, body, **extra):
        conn = http.client.HTTPConnection(self.server.host, timeout=4)
        headers = {"Origin": self.server.origin, "Content-Type": "application/json", "X-Studio-Session": "a"*64}
        headers.update(extra)
        conn.request("POST", "/api/" + path, json.dumps(body), headers)
        res = conn.getresponse()
        data = res.read().decode()
        conn.close()
        self.assertNotIn(FAKE_KEY, data)
        return res.status, json.loads(data)

    def test_endpoint_normalization(self):
        for url in ["https://example.org/v1", "https://example.org/v1/chat/completions/",
                    "https://example.org"]:
            self.assertEqual(api.endpoint(url)[0].path, "/v1/chat/completions")
        for url in ["http://example.org", "https://me:key@example.org", "https://example.org?key=bad",
                    "ftp://localhost", "http://127.0.0.1.example.org", "https://example.org:0", "http://[::1"]:
            with self.assertRaises(api.Problem):
                api.endpoint(url)
        self.assertEqual(api.configure({**self.config, "key": ""})[2], "")
        with self.assertRaises(api.Problem):
            api.configure({**self.config, "url": "https://example.org", "key": ""})

    def test_only_same_origin_json(self):
        for overrides in [{"Origin": "null"}, {"Host": "unrelated.invalid"}, {"Content-Type": "text/plain"},
                          {"X-Studio-Session": ""}] * 3:
            self.assertEqual(self.post("configure", self.config, **overrides)[0], 403)
        self.assertFalse(self.server.sessions)

    def test_setup_is_local_isolated_and_revocable(self):
        self.assertEqual(self.post("configure", self.config)[0], 200)
        self.assertFalse(self.provider.calls)
        body = {"action": "test"}
        self.assertEqual(self.post("run", body, **{"X-Studio-Session": "b"*64})[0], 401)
        self.assertEqual(self.post("run", body), (200, {"ok": True}))
        path, auth, data = self.provider.calls[0]
        self.assertEqual(path, "/v1/chat/completions")
        self.assertEqual(auth, "Bearer " + FAKE_KEY)
        self.assertNotIn(FAKE_KEY, str(data))
        self.assertEqual(self.post("disconnect", {})[0], 200)
        self.assertEqual(self.post("run", body)[0], 401)

    def test_idle_expiry(self):
        self.post("configure", self.config)
        with self.server.lock:
            self.server.sessions["a"*64] = (float("-inf"), None)
        self.server.service_actions()
        self.assertEqual(self.post("run", {"action": "test"})[0], 401)

    def test_refuses_redirects_and_does_not_echo_errors(self):
        for model in ("denied", "redirect", "malformed"):
            self.post("configure", {**self.config, "model": model})
            code, body = self.post("run", {"action": "write", "lang": "zh", "material": "素材"})
            self.assertEqual(code, 502)
            self.assertNotIn("Private provider", str(body))
        self.assertEqual(len(self.provider.calls), 3)

    def test_invalid_inputs_do_not_leave_service(self):
        self.post("configure", self.config)
        for material in ["API_KEY: test", "x"*32001, "", {"unknown": "value"}]:
            status, _ = self.post("run", {"action": "write", "lang": "en", "material": material})
            self.assertEqual(status, 400)
        self.assertFalse(self.provider.calls)

    def test_partial_translations_and_untrusted_status_rejected(self):
        schema = {"name": "", "steps": ""}
        for fields in [{"name": "A"}, {"name": "B", "steps": [], "status": "已验证"}]:
            response = {"choices": [{"message": {"content": json.dumps(fields)}}]}
            with self.assertRaises(api.Problem):
                api.read_result(response, "translate", schema)
        response = {"choices": [{"message": {"content": "\x60\x60\x60json\n{\"name\":\"A\"}\n\x60\x60\x60"}}]}
        self.assertEqual(api.read_result(response, "translate", {"name": ""}), {"name": "A"})
