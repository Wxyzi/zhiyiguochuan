const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../studio/document.js");
const examples = require("../studio/examples.js");
const lib = require("../studio/vendor/lib.js");
const Prompt = require("../studio/prompt.js");

test("all teaching examples round-trip with complete chapters", () => {
  for (const data of examples.flatMap(e => [e.zh, e.en])) {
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
  const draft = {...examples[0].zh, status: "已验证", evidence: " "};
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

test("old drafts open without inventing English; new drafts preserve both sides", () => {
  const original = examples[1].zh;
  const project = D.parseProject(D.serialize(original));
  assert.deepEqual(project.zh, original);
  assert.deepEqual(project.en, D.blank());
  assert.equal(project.mode, "zh");
  project.mode = "both";
  assert.ok(D.missing(project).every(gap => gap.lang === "en"));
  project.en = examples[1].en;
  assert.deepEqual(D.parseProject(JSON.stringify(project)), project);
  assert.throws(() => D.parseProject(JSON.stringify({...project, mode: "unknown"})));
  assert.throws(() => D.parseProject(JSON.stringify({...project, en: {}})));
});

test("gallery entries generate complete English and bilingual manuals", () => {
  for (const item of examples) {
    const p = D.parseProject(JSON.stringify(item));
    assert.deepEqual(D.missing(p), []);
    const pair = D.documents(p);
    assert.equal(D.markdown(pair).match(/^## /gm).length, 8);
    const files = D.dita(pair);
    assert.equal(Object.keys(files).length, 11);
    assert.match(files["en/topics/t-quick-start.dita"], /xml:lang="en"/);
    assert.match(files["zh/topics/t-quick-start.dita"], /xml:lang="zh-CN"/);
    p.mode = "en";
    const md = D.markdown(D.documents(p));
    assert.match(md, /## Troubleshooting/);
    assert.doesNotMatch(md, /## 基本信息|版本 |教学示例/);
  }
});

test("extract Chinese Markdown, preserving steps and refusing claims of verification", () => {
  const p = Prompt.extract("# 角色\n你是一名会议助手。\n**输入：**会议记录\n# 工作流程\n1. 提取决定\n2. 列出问题\n【输出】清单\n# 验证状态\n已验证", "zh");
  assert.equal(p.zh.name, "会议助手");
  assert.equal(p.zh.steps, "提取决定\n列出问题");
  assert.equal(p.zh.input, "会议记录");
  assert.equal(p.zh.output, "清单");
  assert.equal(p.zh.status, "待验证");
  assert.equal(p.zh.entry, "");
  assert.equal(p.zh.evidence, "");
});

test("English outlines and unstructured paragraphs do not fill the other language", () => {
  const p = Prompt.extract("You are a Support Assistant. Do not send replies.\nInput: question\nOutput: draft", "en");
  assert.equal(p.en.name, "Support Assistant");
  assert.equal(p.en.limits, "Do not send replies.");
  assert.equal(p.en.output, "draft");
  assert.deepEqual(p.zh, D.blank());
  assert.equal(D.documents(p)[0].status, "Unverified");
});

test("reject high-risk prompt contents and overlong or empty fields", () => {
  for (const s of ["", "API_KEY: sensitive-example", "密码：示例", "角色：" + "a".repeat(8100), "x".repeat(32001)]) {
    assert.throws(() => Prompt.extract(s, "zh"));
  }
});
