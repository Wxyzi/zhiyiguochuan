// Shared by the editor, the printable preview and the two document exporters.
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
  const blank = () => Object.fromEntries(fields.map(([key]) => [key, key === "status" ? "待验证" : ""]));
  const schema = "zhiyiguochuan/agent-docs/1";
  const maxSize = 1024 * 1024;
  const serialize = data => JSON.stringify({ schema, data }, null, 2);
  const clean = s => s.toWellFormed ? s.toWellFormed() : Array.from(s, char => /^[\ud800-\udfff]$/.test(char) ? "�" : char).join("");
  const safeText = s => clean(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "");
  function parse(text) {
    const { schema: format, data } = JSON.parse(text);
    const result = blank();
    if (format !== schema || !data || !statuses.includes(data.status)) throw Error("无效的草稿格式");
    for (const key of Object.keys(result)) {
      if (typeof data[key] !== "string" || data[key].length > 8000) throw Error("字段缺失或过长");
      const value = safeText(data[key]).replace(/\r\n?/g, "\n");
      result[key] = fields.find(([id]) => id === key)[3] ? value : value.replaceAll("\n", " ");
    }
    return result;
  }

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

  function documentModel(data) {
    const value = key => safeText(data[key]).trim() || "待补充";
    const chapters = sections.map(({title, slug, fields}) => {
      const items = fields.filter(([key]) => !["name", "version", "summary", "status"].includes(key))
        .filter(([key]) => key !== "evidence" || data.evidence.trim() || data.status !== "待验证")
        .map(([key, label]) => {
          const text = value(key);
          if (key === "steps") return { label, lines: text.split("\n").map(s => s.trim()).filter(Boolean) };
          return { label, text, sample: key === "sampleIn" || key === "sampleOut" };
        });
      return {title, slug, items};
    });
    const status = data.status === "已验证" && !data.evidence.trim() ? "待验证" : data.status;
    return {
      name: data.name.trim() ? value("name") : "未命名智能体",
      summary: value("summary"), version: value("version"), status, chapters
    };
  }

  function markdown(doc) {
    const parts = ["# " + md(doc.name), "版本：" + md(doc.version) + " · " + doc.status, md(doc.summary)];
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
    const types = {map: "Map", concept: "Concept", task: "Task", reference: "Reference"};
    function wrap(type, id, title, body) {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ${type} PUBLIC "-//OASIS//DTD DITA ${types[type]}//EN" "${type}.dtd">
<${type} id="${id}" xml:lang="zh-CN">
  <title>${xml(title)}</title>
  ${body}
</${type}>
`;
    }
    const files = {};
    const meta = doc.name + " · 版本：" + doc.version + " · " + doc.status;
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
    <postreq><p>另见<xref href="r-input-output.dita">输入输出</xref>和<xref href="r-troubleshooting.dita">问题处理</xref>。</p></postreq>
  </taskbody>`;
      } else {
        const tag = type === "concept" ? "conbody" : "refbody";
        const content = items.map(({label, text, sample}) => {
          const block = sample ? `<codeblock>${xml(text)}</codeblock>` : paragraph(text);
          return `<section><title>${label}</title>${block}</section>`;
        }).join("\n    ");
        body = `<${tag}>\n    ${content}\n  </${tag}>`;
      }
      const description = i === 0 ? meta + "。" + doc.summary : meta;
      const path = "topics/" + slug + ".dita";
      files[path] = wrap(type, slug, title, `<shortdesc>${xml(description)}</shortdesc>\n  ${body}`);
      return `<topicref href="${path}" type="${type}"/>`;
    });
    files["agent.ditamap"] = wrap("map", "agent-docs", doc.name + "使用手册", refs.join("\n  "));
    return files;
  }

  function archive(doc, lib) {
    const entries = Object.entries(dita(doc)).map(([file, content]) => [file, lib.strToU8(content)]);
    return lib.zipSync(Object.fromEntries(entries));
  }

  return {sections, statuses, blank, gaps, parse, serialize, maxSize, documentModel, markdown, dita, archive};
})();
if (typeof module !== "undefined") module.exports = AgentDocs;
