// Exercises the actual local files, including Chrome downloads; no live accounts or model calls.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.argv[2] || "../build/studio-check/node_modules/playwright-core");
const { sections } = require("../studio/document.js");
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
    assert.equal(await text("#title"), examples[0].data.name);
    for (const [i, section] of sections.entries()) {
      await click("#tabs button:nth-child(" + (i + 1) + ")");
      for (const [key] of section.fields) {
        if (key === "status") continue;
        const marker = key + " & <示例>";
        await page.fill("#" + key, marker);
        assert.ok((await text("#paper")).includes(marker), key + " is missing from preview");
        await page.fill("#" + key, examples[0].data[key]);
      }
    }
    await click("#tabs button");
    const title = "测试 & <审校>";
    await page.fill("#name", title);
    await page.reload();
    assert.equal(await text("#title"), title);
    await download("json", "draft.json");
    await download("dita", "export.zip");
    await download("md", "manual.md");
    assert.match(fs.readFileSync(path.join(folder, "manual.md"), "utf8"), /测试 &amp; &lt;审校&gt;/);
    await click("#new");
    await click("#cancel");
    assert.equal(await text("#title"), title);
    await click("#templates");
    await click("#choices button:nth-child(2)");
    await click("#confirm");
    assert.equal(await text("#abstract"), examples[1].data.summary);
    await page.setInputFiles("#file", {name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{}")});
    assert.match(await text("#toast"), /无法读取/);
    assert.equal(await text("#title"), examples[1].data.name);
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
    assert.deepEqual(errors, []);
    console.log("Passed: live fields, drafts, imports, downloads, mobile, print and missing-field navigation.");
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
