// Exercises the actual local files, including Chrome downloads; no live accounts or model calls.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.argv[2] || "../build/studio-check/node_modules/playwright-core");
const { sections, serialize } = require("../studio/document.js");
const examples = require("../studio/examples.js");
const folder = path.resolve(__dirname, "../build/studio-check");

async function run() {
  fs.mkdirSync(folder, {recursive: true});
  const browser = await chromium.launch({channel: "chrome"});
  try {
    const page = await browser.newPage({offline: true});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    const click = selector => page.locator(selector).first().click();
    const text = selector => page.locator(selector).textContent();
    async function download(kind, name) {
      await click("#export");
      const result = page.waitForEvent("download");
      await click("#formats [data-export=" + kind + "]");
      await (await result).saveAs(path.join(folder, name));
    }
    await page.goto(pathToFileURL(path.resolve(__dirname, "../studio/index.html")).href);
    assert.equal(await text("#title"), examples[0].zh.name);
    await click("#aiOpen");
    assert.ok(await page.isVisible("#aiGuide"));
    assert.equal(await page.locator("#aiKey").count(), 0);
    await click("#assistant [data-close]");
    for (const [i, section] of sections.entries()) {
      await click("#tabs button:nth-child(" + (i + 1) + ")");
      for (const [key] of section.fields) {
        if (key === "status") continue;
        const marker = key + " & <示例>";
        await page.fill("#" + key, marker);
        assert.ok((await text("#paper")).includes(marker), key + " is missing from preview");
        await page.fill("#" + key, examples[0].zh[key]);
      }
    }
    await click("#tabs button");
    const title = "测试 & <审校>";
    await page.fill("#name", title);
    await page.reload();
    assert.equal(await text("#title"), title);
    await download("json", "draft.json");
    await page.selectOption("#language", "both");
    await click("#editEn");
    await page.fill("#name", "Review & Notes");
    assert.equal(await text("#title-en"), "Review & Notes");
    assert.equal(await text("#title"), title);
    await download("docx", "guide.docx");
    await download("dita", "export.zip");
    await download("md", "manual.md");
    assert.match(fs.readFileSync(path.join(folder, "manual.md"), "utf8"), /测试 &amp; &lt;审校&gt;/);
    await click("#new");
    await click("#cancel");
    assert.equal(await text("#title"), title);
    await click("#templates");
    await page.selectOption("#category", "办公协作");
    await page.fill("#search", "Meeting");
    assert.equal(await page.locator(".pick").count(), 1);
    await click(".pick");
    await click("#confirm");
    assert.equal(await text("#abstract"), examples[1].zh.summary);
    assert.equal(await text("#title-en"), examples[1].en.name);
    await page.setInputFiles("#file", {name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{}")});
    assert.match(await text("#toast"), /无法读取/);
    assert.equal(await text("#title"), examples[1].zh.name);
    await page.setInputFiles("#file", path.join(folder, "draft.json"));
    await click("#confirm");
    assert.equal(await text("#title"), title);
    await page.setViewportSize({width: 360, height: 730});
    await click("#view");
    await click("#source");
    assert.ok((await text("#markdown")).includes("## 问题处理"));
    await page.emulateMedia({media: "print"});
    assert.ok(await page.isVisible("#paper"));
    assert.equal(await page.isVisible("#markdown"), false);
    await page.emulateMedia({media: "screen"});
    await click("#edit");
    await click("#new");
    await click("#confirm");
    await click("#check");
    await click("#missing button");
    assert.equal(await page.evaluate(() => document.activeElement.id), "name");
    await click("#fromPrompt");
    await page.setInputFiles("#promptFile", {name: "role.md", mimeType: "text/markdown",
      buffer: Buffer.from("角色：你是课程助手。\n输出：<b>问答</b>")});
    await click("#applyPrompt");
    await click("#confirm");
    assert.equal(await text("#title"), "课程助手");
    assert.equal(await page.locator("#paper b").count(), 0);
    assert.ok((await text("#paper")).includes("<b>问答</b>"));
    await page.setInputFiles("#file", {name: "v1.json", mimeType: "application/json",
      buffer: Buffer.from(serialize(examples[2].zh))});
    await click("#confirm");
    assert.equal(await text("#title"), examples[2].zh.name);
    await page.goto(page.url() + "?template=bug-report");
    await page.waitForSelector("#gallery[open]");
    assert.equal(await page.locator(".pick").count(), 1);
    assert.match(await text(".pick"), /缺陷报告/);
    await click("#gallery [data-close]");
    assert.equal(await text("#title"), examples[2].zh.name);
    assert.deepEqual(errors, []);
    console.log("Passed: fields, drafts, gallery, prompts, bilingual downloads, mobile, print and navigation.");
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
