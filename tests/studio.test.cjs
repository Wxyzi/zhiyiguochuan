const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../studio/document.js");
const examples = require("../studio/examples.js");
const lib = require("../studio/vendor/lib.js");

test("all teaching examples round-trip with complete chapters", () => {
  for (const {data} of examples) {
    assert.deepEqual(D.parse(D.serialize(data)), data);
    assert.deepEqual(D.gaps(data), []);
    const doc = D.documentModel(data);
    assert.equal(doc.status, "教学示例");
    assert.equal(D.markdown(doc).match(/^## /gm).length, 4);
    assert.equal(Object.keys(D.dita(doc)).length, 5);
    assert.equal(D.archive(doc, lib)[0], 0x50);
  }
});

test("invalid drafts fail without loading arbitrary keys", () => {
  assert.throws(() => D.parse("{}"));
  assert.throws(() => D.parse(D.serialize({status: "教学示例"})));
  assert.throws(() => D.parse(D.serialize({...D.blank(), steps: []})));
  assert.throws(() => D.parse(D.serialize({...D.blank(), name: "a".repeat(8001)})));
  assert.deepEqual(D.parse(D.serialize({...D.blank(), extra: "ignore"})), D.blank());
});

test("a claim of verification must have evidence", () => {
  const draft = {...examples[0].data, status: "已验证", evidence: " "};
  assert.equal(D.gaps(draft)[0].key, "evidence");
  assert.equal(D.documentModel(draft).status, "待验证");
  assert.equal(D.documentModel({...draft, evidence: "run 17"}).status, "已验证");
});

test("XML escapes text and steps and preserves multiline samples", () => {
  const doc = D.documentModel({
    ...D.blank(), name: "A & <B>", steps: "开 & 始\n\n提交。\n", sampleOut: "<p>\n</codeblock>\x03"
  });
  const files = D.dita(doc);
  assert.match(files["agent.ditamap"], /A &amp; &lt;B&gt;/);
  assert.equal(files["topics/t-quick-start.dita"].match(/<step>/g).length, 2);
  assert.match(files["topics/r-input-output.dita"], /<codeblock>&lt;p&gt;\n&lt;\/codeblock&gt;<\/codeblock>/);
  assert.match(D.markdown(doc), /^    <p>\n    <\/codeblock>/m);
});

test("Markdown keeps markup typed in prose literal", () => {
  const doc = D.documentModel({...D.blank(), summary: "<img> [x](link) # 标题"});
  assert.ok(D.markdown(doc).includes("&lt;img&gt; \\[x\\](link) \\# 标题"));
});
