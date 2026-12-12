// End-to-end exercise of the optional local edition; no external model or API account.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium} = require("../build/studio-check/node_modules/playwright-core");
const [app, provider] = process.argv.slice(2);
assert.equal(new URL(app).hostname, "127.0.0.1");
assert.equal(new URL(provider).hostname, "127.0.0.1");
async function run() {
  const browser = await chromium.launch({channel: "chrome"});
  try {
    const page = await browser.newPage({viewport: {width: 1360, height: 850}});
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    page.setDefaultTimeout(4000);
    const click = selector => page.locator(selector).first().click();
    const text = selector => page.locator(selector).textContent();
    const send = async () => {
      assert.ok(await page.isDisabled("#aiSend"));
      await page.check("#aiConsent");
      await click("#aiSend");
      await page.waitForSelector("#aiReview");
    };
    await page.route("**/*", route => {
      if (new URL(route.request().url()).origin === app) return route.continue();
      errors.push("Unexpected external browser request");
      return route.abort();
    });
    await page.goto(app);
    const old = await text("#title");
    await click("#aiOpen");
    await page.fill("#aiUrl", provider);
    await page.fill("#aiModel", "demo");
    const key = "example-credential-not-real";
    await page.fill("#aiKey", key);
    await click("#aiConnect");
    await page.waitForSelector("#aiEditor");
    assert.equal(await page.inputValue("#aiKey"), "");
    await click("#aiTest");
    await click("#confirm");
    await page.waitForFunction(() => document.querySelector("#aiNotice").textContent.includes("连接成功"));
    await page.fill("#aiPrompt", "请核对原文与译文，保留约数。");
    await send();
    assert.match(await text("#aiResults"), /保留约数/);
    assert.equal(await text("#title"), old);
    await click("#aiApply");
    assert.match(await text("#aiPayload"), /analysis/);
    await send();
    assert.equal(await text("#title"), old);
    await click("#aiApply");
    await click("#cancel");
    assert.equal(await text("#title"), old);
    await click("#aiApply");
    await click("#confirm");
    assert.equal(await text("#title"), "双语编辑");
    assert.match(await text("#meta"), /待验证/);
    await click("#aiOpen");
    await click('[data-task="translate"]');
    assert.doesNotMatch(await text("#aiPayload"), /evidence|status/);
    await send();
    assert.match(await text("#aiAdvice"), /重点核对/);
    fs.mkdirSync("build/studio-check", {recursive: true});
    await page.screenshot({path: "build/studio-check/ai-results.png"});
    await click("#aiApply");
    await click("#confirm");
    assert.equal(await text("#title-en"), "Bilingual editor");
    assert.equal(await text("#title"), "双语编辑");
    assert.equal(await page.inputValue("#language"), "both");
    await click("#aiOpen");
    await click("#aiUndo");
    assert.equal(await page.inputValue("#language"), "zh");
    assert.equal(await text("#title"), "双语编辑");
    await click("#aiOpen");
    await click('[data-task="translate"]');
    await page.selectOption("#aiLang", "zh");
    await send();
    await click("#aiFill");
    await click("#confirm");
    assert.equal(await text("#title"), "双语编辑");
    assert.equal(await page.inputValue("#entry"), "工作台入口");
    assert.equal(await text("#title-en"), "Science News Translation Reviewer");
    await click("#aiOpen");
    for (const width of [320, 375, 540, 600, 768, 901, 1024, 1360]) {
      await page.setViewportSize({width, height: 750});
      const tooWide = await page.evaluate(() => [...document.querySelectorAll("body,.top,#assistant,#aiActions")]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.className));
      assert.deepEqual(tooWide, [], width + " overflow: " + tooWide);
      if (width === 375) await page.screenshot({path: "build/studio-check/ai-mobile.png"});
    }
    await click("#aiOff");
    await page.waitForSelector("#aiSetup");
    assert.ok(!(await page.isVisible("#aiEditor")));
    await click("#assistant [data-close]");
    const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
    assert.ok(!stored.includes(key) && !stored.includes(provider));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch(err => {console.error(err); process.exitCode = 1;});
