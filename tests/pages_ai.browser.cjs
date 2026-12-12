// Exercise the published files with two disposable HTTPS origins and a real CORS preflight.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const https = require("node:https");
const {execFileSync} = require("node:child_process");
const {chromium} = require("../build/studio-check/node_modules/playwright-core");

const root = path.resolve(process.argv[2] || "site/studio");
const token = "temporary-demo-token-not-real";
const calls = [];
const preflight = [];
let origin, provider;

function serve(req, res) {
  const name = req.url === "/" ? "index.html" : req.url.slice(1);
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  const types = {".js": "text/javascript", ".css": "text/css", ".html": "text/html"};
  res.writeHead(200, {"Content-Type": types[path.extname(file)] + "; charset=utf-8"});
  res.end(fs.readFileSync(file));
}

function mock(req, res) {
  if (req.url.startsWith("/deny")) return res.writeHead(403).end();
  res.setHeader("Access-Control-Allow-Origin", origin);
  if (req.method === "OPTIONS") {
    preflight.push(req.headers);
    res.setHeader("Access-Control-Allow-Methods", "POST");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    return res.writeHead(204).end();
  }
  let raw = "";
  req.setEncoding("utf8");
  req.on("data", s => raw += s);
  req.on("end", () => {
    const data = JSON.parse(raw);
    calls.push({url: req.url, auth: req.headers.authorization === "Bearer " + token,
      cookie: req.headers.cookie, referer: req.headers.referer, data});
    if (req.url.startsWith("/redirect")) return res.writeHead(307, {Location: provider + "/forbidden"}).end();
    if (req.url.startsWith("/badkey")) return res.writeHead(401).end("sensitive-error-detail");
    const task = data.messages[0].content;
    let answer = "OK";
    if (task.startsWith("Analyze")) answer = {role: "翻译助手", goal: "中英互译"};
    if (task.startsWith("Write")) {
      answer = {name: "新闻翻译", summary: "翻译新闻", input: "新闻原稿", output: "新闻译稿", steps: "提交原文"};
    }
    if (task.startsWith("Translate")) {
      const values = JSON.parse(data.messages[1].content).material;
      answer = Object.fromEntries(Object.keys(values).map(k => [k, "Translated"]));
      answer.name = "News translator";
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({choices: [{message: {content: typeof answer === "string" ? answer : JSON.stringify(answer)}}]}));
  });
}

async function exercise(browser) {
  const context = await browser.newContext({ignoreHTTPSErrors: true, viewport: {width: 1360, height: 850}});
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const click = sel => page.locator(sel).first().click();
  const text = sel => page.locator(sel).textContent();
  const notice = part => page.waitForFunction(part => document.querySelector("#aiNotice").textContent.includes(part), part);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await page.goto(origin);
  await click("#aiOpen");
  assert.ok(await page.isVisible("#aiDirectIntro"));
  assert.equal(calls.length, 0);
  fs.mkdirSync("build/studio-check", {recursive: true});
  await page.screenshot({path: "build/studio-check/direct-setup.png"});
  for (const width of [320, 375, 768, 1024]) {
    await page.setViewportSize({width, height: 740});
    assert.ok(await page.evaluate(() => ["body", ".top", "#assistant", "#aiSetup"].every(sel => {
      const el = document.querySelector(sel);
      return el.scrollWidth <= el.clientWidth + 1;
    })));
    if (width === 375) await page.screenshot({path: "build/studio-check/direct-mobile.png"});
  }
  await page.setViewportSize({width: 1360, height: 850});
  const configure = async url => {
    await page.fill("#aiUrl", url);
    await page.fill("#aiModel", "test-model");
    await page.fill("#aiKey", token);
    assert.ok(await page.isDisabled("#aiConnect"));
    await page.check("#aiTrust");
    await click("#aiConnect");
    assert.equal(await page.inputValue("#aiKey"), "");
  };
  const connect = async path => {
    await configure(provider + path);
    await page.waitForSelector("#aiWorkspace");
  };
  const test = async () => {
    await click("#aiTest");
    await click("#confirm");
  };
  const send = async () => {
    assert.ok(await page.isDisabled("#aiSend"));
    await page.check("#aiConsent");
    await click("#aiSend");
    await page.waitForSelector("#aiReview");
  };
  await configure("http://127.0.0.1/v1");
  await notice("HTTPS");
  await configure(provider + "/v1?key=wrong");
  await notice("HTTPS");
  await connect("/v1");
  assert.equal(await text("#aiEndpoint"), provider + "/v1/chat/completions");
  assert.equal(calls.length, 0);
  await test();
  await notice("连接成功");
  await page.fill("#aiPrompt", "你是翻译助手。");
  await send();
  assert.match(await text("#aiResults"), /中英互译/);
  await click("#aiApply");
  await send();
  await click("#aiApply");
  await click("#confirm");
  assert.equal(await text("#title"), "新闻翻译");
  await click("#aiOpen");
  await click('[data-task="translate"]');
  await send();
  await click("#aiApply");
  await click("#confirm");
  assert.equal(await text("#title-en"), "News translator");
  assert.equal(await text("#title"), "新闻翻译");
  assert.equal(calls.length, 4);
  assert.ok(preflight.length > 0);
  assert.ok(preflight.every(headers => !headers.authorization && headers.origin === origin));
  assert.ok(calls.every(c => c.auth && !c.cookie && !c.referer && !JSON.stringify(c.data).includes(token)));
  assert.ok(!JSON.stringify(calls[3].data.messages[1]).includes("evidence"));
  assert.ok(!(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).includes(token));
  await page.reload();
  await click("#aiOpen");
  assert.ok(await page.isVisible("#aiSetup"));
  assert.equal(await page.inputValue("#aiKey"), "");
  await connect("/deny");
  await test();
  await notice("CORS");
  assert.equal(calls.length, 4);
  await click("#aiOff");
  await connect("/redirect");
  await test();
  await notice("直连失败");
  assert.equal(calls.length, 5);
  await click("#aiOff");
  await connect("/badkey/chat/completions");
  await test();
  await notice("401");
  assert.ok(await page.isVisible("#aiSetup"));
  assert.doesNotMatch(await text("#aiNotice"), /sensitive-error-detail/);
  assert.equal(calls[5].url, "/badkey/chat/completions");
  assert.deepEqual(errors, []);
  console.log("Verified Pages direct mode: consent, CORS, all three tasks, redirects, errors, reload and viewport sizes.");
}

async function run() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "studio-tls-"));
  const key = path.join(temp, "key.pem"), cert = path.join(temp, "cert.pem");
  const winSSL = "C:/Program Files/Git/usr/bin/openssl.exe";
  const ssl = fs.existsSync(winSSL) ? winSSL : "openssl";
  const servers = [];
  let browser;
  try {
    execFileSync(ssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
      "-subj", "/CN=localhost", "-keyout", key, "-out", cert], {stdio: "pipe"});
    const tls = {key: fs.readFileSync(key), cert: fs.readFileSync(cert)};
    async function listen(handler) {
      const server = https.createServer(tls, handler);
      servers.push(server);
      await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
      return "https://127.0.0.1:" + server.address().port;
    }
    origin = await listen(serve);
    provider = await listen(mock);
    browser = await chromium.launch({channel: "chrome"});
    await exercise(browser);
  } finally {
    await browser?.close();
    servers.forEach(server => server.close());
    for (const file of [key, cert]) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(temp);
  }
}
run().catch(error => {console.error(error); process.exitCode = 1;});
