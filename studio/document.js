// Shared by the editor, printable preview and exporters.
const AgentDocs = (() => {
  const statuses = ["教学示例", "待验证", "已验证"];
  const sections = [
    { title: "基本信息", icon: "file-text", slug: "c-overview", fields: [
      ["name", "智能体名称", "例如：会议纪要助手"],
      ["version", "版本号", "1.0"],
      ["summary", "功能简介", "通过什么输入，完成什么任务，交付什么结果？", 3],
      ["audience", "适用人群", "例如：项目负责人和会议记录员"],
      ["entry", "使用入口", "在哪里找到它？需要哪些权限？", 2],
      ["limits", "使用限制", "哪些任务不支持？什么情况必须人工确认？", 3],
      ["status", "验证状态"],
      ["evidence", "示例来源与验证依据", "自拟示例，或已脱敏的测试记录编号、日期及配置版本", 2]
    ] },
    { title: "快速开始", icon: "list-checks", slug: "t-quick-start", fields: [
      ["prerequisites", "准备工作", "需要提前准备哪些资料？", 3],
      ["steps", "操作步骤", "粘贴会议文字稿。\n提交整理请求。\n核对并保存待办事项。", 7],
      ["success", "完成标准", "用户看到什么结果，才算完成任务？", 3]
    ] },
    { title: "输入输出", icon: "arrow-right-left", slug: "r-input-output", fields: [
      ["input", "输入要求", "格式、必要信息、缺少信息时的处理", 3],
      ["output", "输出结构", "按出现顺序列出输出的各部分", 3],
      ["sampleIn", "示例输入", "一条已脱敏或自拟的请求", 4],
      ["sampleOut", "示例输出", "与上面输入对应的输出，区分示例和实测记录", 5]
    ] },
    { title: "问题处理", icon: "circle-help", slug: "r-troubleshooting", fields: [
      ["symptom", "问题现象", "用户遇到了什么问题？", 2],
      ["reason", "可能原因", "有哪些可以核对的原因？", 3],
      ["fix", "处理方法", "用户可以尝试哪些操作？", 3],
      ["verify", "恢复检查", "如何判断问题已解决？", 2]
    ] }
  ];
  const fields = sections.flatMap(s => s.fields);
  const english = {
    titles: ["Overview", "Quick start", "Input and output", "Troubleshooting"],
    statuses: ["Teaching example", "Unverified", "Verified"],
    name: "Agent name", version: "Version", summary: "Summary", audience: "Intended users",
    entry: "Access", limits: "Limitations", status: "Verification status",
    evidence: "Sources and verification", prerequisites: "Before you start",
    steps: "Steps", success: "Expected result", input: "Input requirements",
    output: "Output format", sampleIn: "Example input", sampleOut: "Example output",
    symptom: "Problem", reason: "Possible cause", fix: "Resolution", verify: "Check the result"
  };
  const fieldLabel = (key, label, lang) => lang === "en" ? english[key] : label;
  const blank = () => Object.fromEntries(fields.map(([key]) => [key, key === "status" ? "待验证" : ""]));
  const schema = "zhiyiguochuan/agent-docs/1";
  const projectSchema = "zhiyiguochuan/agent-docs/2";
  const maxSize = 2 * 1024 * 1024;
  const serialize = data => JSON.stringify({ schema, data }, null, 2);
  const clean = s => s.toWellFormed ? s.toWellFormed() : Array.from(s, char => /^[\ud800-\udfff]$/.test(char) ? "�" : char).join("");
  const safeText = s => clean(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "");
  function parse(text) {
    const { schema: format, data } = JSON.parse(text);
    if (format !== schema) throw Error("无效的草稿格式");
    return readFields(data);
  }
  function readFields(data) {
    const result = blank();
    if (!data || !statuses.includes(data.status)) throw Error("无效的草稿格式");
    for (const [key, , , rows] of fields) {
      if (typeof data[key] !== "string" || data[key].length > 8000) throw Error("字段缺失或过长");
      const value = safeText(data[key]).replace(/\r\n?/g, "\n");
      result[key] = rows ? value : value.replaceAll("\n", " ");
    }
    return result;
  }

  function project(zh = blank(), en = blank(), mode = "zh") {
    if (!["zh", "en", "both"].includes(mode)) throw Error("无效的语言选项");
    return {schema: projectSchema, mode, zh: readFields(zh), en: readFields(en)};
  }
  function parseProject(text) {
    const file = JSON.parse(text);
    if (file.schema === schema) return project(file.data);
    if (file.schema !== projectSchema || !file.zh || !file.en || !file.mode) throw Error("无效的草稿格式");
    return project(file.zh, file.en, file.mode);
  }
  const languages = p => p.mode === "both" ? ["zh", "en"] : [p.mode];
  const documents = p => languages(p).map(lang => documentModel(p[lang], lang));
  const missing = p => languages(p).flatMap(lang => gaps(p[lang]).map(gap => ({
    ...gap, lang, label: fieldLabel(gap.key, gap.label, lang)
  })));

  function gaps(data) {
    return sections.flatMap(({ fields }, index) => fields
      .filter(([key]) => !data[key].trim() && !(key === "evidence" && data.status === "待验证"))
      .map(([key, label]) => ({ key, label, index })));
  }

  const xml = s => safeText(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  // Escape rich Markdown in plain text; keep examples verbatim in indented code blocks.
  const md = s => xml(s).replace(/([\\`*_[\]#!|~])/g, "\\$1")
    .replace(/^( *)([-+]|\d+[.)])(?=\s)/gm, (_, spaces, mark) => spaces + mark.slice(0,-1) + "\\" + mark.slice(-1))
    .replaceAll("\n", "  \n");

  function documentModel(data, lang = "zh") {
    const en = lang === "en";
    const value = key => safeText(data[key]).trim() || (en ? "To be completed" : "待补充");
    const chapters = sections.map(({title, slug, fields}, i) => {
      const items = fields.filter(([key]) => !["name", "version", "summary", "status"].includes(key))
        .filter(([key]) => key !== "evidence" || data.evidence.trim() || data.status !== "待验证")
        .map(([key, label]) => {
          label = fieldLabel(key, label, lang);
          const text = value(key);
          if (key === "steps") return { label, lines: text.split("\n").map(s => s.trim()).filter(Boolean) };
          return { label, text, sample: key === "sampleIn" || key === "sampleOut" };
        });
      return {title: en ? english.titles[i] : title, slug, items};
    });
    const status = data.status === "已验证" && !data.evidence.trim() ? "待验证" : data.status;
    return {
      lang, manual: en ? "User guide" : "使用手册",
      name: data.name.trim() ? value("name") : (en ? "Untitled agent" : "未命名智能体"),
      summary: value("summary"), version: value("version"), chapters,
      status: en ? english.statuses[statuses.indexOf(status)] : status
    };
  }

  const metaLine = doc => (doc.lang === "en" ? "Version " : "版本 ") + doc.version + " · " + doc.status;
  function markdown(doc) {
    if (Array.isArray(doc)) return doc.map(markdown).join("\n---\n\n");
    const parts = ["# " + md(doc.name), md(metaLine(doc)), md(doc.summary)];
    for (const {title, items} of doc.chapters) {
      parts.push("## " + title);
      for (const {label, text, lines, sample} of items) {
        parts.push("### " + label);
        if (lines) parts.push(lines.map((s, i) => (i + 1) + ". " + md(s)).join("\n"));
        else if (sample) parts.push(text.split("\n").map(s => "    " + s).join("\n"));
        else parts.push(md(text));
      }
    }
    return parts.join("\n\n") + "\n";
  }

  function dita(doc) {
    if (Array.isArray(doc)) {
      if (doc.length === 1) return dita(doc[0]);
      const files = {};
      const refs = doc.map(item => {
        for (const [name, body] of Object.entries(dita(item))) files[item.lang + "/" + name] = body;
        return `<mapref href="${item.lang}/agent.ditamap" format="ditamap"/>`;
      });
      files["agent.ditamap"] = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE map PUBLIC "-//OASIS//DTD DITA Map//EN" "map.dtd">
<map id="bilingual" xml:lang="zh-CN"><title>${doc.map(d => xml(d.name)).join(" / ")}</title>
  ${refs.join("\n  ")}
</map>`;
      return files;
    }
    const en = doc.lang === "en";
    const types = {map: "Map", concept: "Concept", task: "Task", reference: "Reference"};
    function wrap(type, id, title, body) {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ${type} PUBLIC "-//OASIS//DTD DITA ${types[type]}//EN" "${type}.dtd">
<${type} id="${id}" xml:lang="${en ? "en" : "zh-CN"}">
  <title>${xml(title)}</title>
  ${body}
</${type}>
`;
    }
    const files = {};
    const meta = doc.name + " · " + metaLine(doc);
    const paragraph = text => text.split(/\n+/).map(line => `<p>${xml(line)}</p>`).join("");
    const refs = doc.chapters.map(({title, slug, items}, i) => {
      const type = ["concept", "task", "reference", "reference"][i];
      let body;
      if (type === "task") {
        const [prereq, steps, result] = items;
        const commands = steps.lines.map(line => `<step><cmd>${xml(line)}</cmd></step>`).join("\n      ");
        body = `<taskbody>
    <prereq>${paragraph(prereq.text)}</prereq>
    <steps>
      ${commands}
    </steps>
    <result>${paragraph(result.text)}</result>
    <postreq><p>${en ? "See " : "另见"}<xref href="r-input-output.dita">${doc.chapters[2].title}</xref>${en ? " and " : "和"}<xref href="r-troubleshooting.dita">${doc.chapters[3].title}</xref>${en ? "." : "。"}</p></postreq>
  </taskbody>`;
      } else {
        const tag = type === "concept" ? "conbody" : "refbody";
        const content = items.map(({label, text, sample}) => {
          const block = sample ? `<codeblock>${xml(text)}</codeblock>` : paragraph(text);
          return `<section><title>${label}</title>${block}</section>`;
        }).join("\n    ");
        body = `<${tag}>\n    ${content}\n  </${tag}>`;
      }
      const description = i === 0 ? meta + (en ? ". " : "。") + doc.summary : meta;
      const path = "topics/" + slug + ".dita";
      files[path] = wrap(type, slug, title, `<shortdesc>${xml(description)}</shortdesc>\n  ${body}`);
      return `<topicref href="${path}" type="${type}"/>`;
    });
    files["agent.ditamap"] = wrap("map", "agent-docs", doc.name + (en ? " " : "") + doc.manual, refs.join("\n  "));
    return files;
  }

  function archive(doc, lib) {
    const entries = Object.entries(dita(doc)).map(([file, content]) => [file, lib.strToU8(content)]);
    return lib.zipSync(Object.fromEntries(entries));
  }

  return {sections, statuses, blank, gaps, parse, serialize, maxSize, documentModel, markdown, dita, archive,
    project, parseProject, documents, languages, missing, fieldLabel, english, metaLine, safeText};
})();
if (typeof module !== "undefined") module.exports = AgentDocs;
