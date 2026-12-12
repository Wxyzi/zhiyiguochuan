// This is a local outline extractor, not a prompt runner. Never interpret embedded markup.
const PromptDraft = (() => {
  const D = typeof module !== "undefined" ? require("./document.js") : AgentDocs;
  const aliases = {
    name: "智能体名称|名称|名字|name|agent name",
    version: "版本|版本号|version",
    role: "角色|角色定位|身份|人设|role|persona",
    summary: "目标|任务|职责|功能|简介|功能简介|任务描述|目标与任务|任务目标|description|task|goal|purpose|objective",
    audience: "适用人群|适用对象|用户|目标用户|受众|服务对象|audience|users|target users",
    entry: "使用入口|入口|访问方式|access|entry",
    limits: "限制|使用限制|约束|规则|注意事项|边界|禁止事项|限制条件|constraints|rules|limits|limitations",
    prerequisites: "准备工作|前提条件|准备|prerequisites|before you start",
    steps: "步骤|流程|工作流|操作步骤|工作流程|处理步骤|技能|技能列表|回复逻辑|workflow|steps|process|skills",
    success: "验收标准|完成标准|预期结果|expected result|success criteria",
    input: "输入|输入要求|输入格式|用户输入|inputs|input|input format",
    output: "输出|输出结构|输出要求|输出格式|回复格式|outputs|output|output format",
    sampleIn: "示例输入|输入示例|样例输入|example input|sample input",
    sampleOut: "示例输出|输出示例|样例输出|example output|sample output",
    symptom: "问题现象|常见问题|问题|problem|symptom",
    reason: "可能原因|原因|cause|possible cause",
    fix: "解决方案|处理方法|解决办法|解决方法|fix|resolution",
    verify: "恢复检查|检查结果|check the result"
  };
  const keys = new Map(Object.entries(aliases).flatMap(([key, labels]) =>
    labels.split("|").map(label => [label, key])));
  const linePrefix = /^\s*(?:[-*+]\s+|\d+[.、)]\s*)/;
  const maxLength = 32000;
  function extract(raw, lang) {
    if (!raw.trim() || raw.length > maxLength) throw Error("请提供 1 至 32,000 个字符的提示词");
    if (/(?:api[-_ ]?key|access[-_ ]?token|password|密钥|密码)\s*[:=：]\s*\S+|sk-[a-zA-Z0-9_-]{20,}/i.test(raw)) {
      throw Error("文本可能包含凭据，请先脱敏再导入");
    }
    const fields = D.blank();
    const blocks = new Map();
    const prose = [];
    let current = "";
    for (const line of D.safeText(raw).replace(/\r\n?/g, "\n").split("\n")) {
      const plain = line.trim();
      if (!plain || /^~~~|^```/.test(plain)) continue;
      const heading = plain.replace(/^#+\s*/, "").replace(linePrefix, "")
        .replace(/\*\*/g, "").replace(/^【([^】]+)】\s*[:：]?/, "$1：");
      const match = heading.match(/^([^:：]{1,28})[:：](.*)$/);
      const key = keys.get((match ? match[1] : heading).toLowerCase().trim());
      if (key) {
        current = key;
        if (!blocks.has(current)) blocks.set(current, []);
        if (match && match[2].trim()) blocks.get(key).push(match[2].trim());
      } else if (/^#+\s*/.test(plain) && !/^技能\s*\d/.test(heading)) {
        current = "";
      } else if (current) {
        blocks.get(current).push(current === "steps" ? heading : plain);
      } else {
        prose.push(plain);
      }
    }
    const role = (blocks.get("role") || []).join(" ");
    blocks.delete("role");
    for (const [key, lines] of blocks) {
      fields[key] = lines.join(["name", "audience", "version"].includes(key) ? " " : "\n");
    }
    const free = [role, ...prose].filter(Boolean).join("\n");
    const identity = free.match(/(?:^|\n)(?:你是|你叫|你扮演|you are\b)\s*(?:(?:一个|一名|一位|an?\s+))?[「“"]?([^，。！？,;；\n”」".]{1,60})/i);
    if (!fields.name) fields.name = identity ? identity[1].trim() : role.split(/[，。,\n]/)[0].slice(0, 60);
    const summary = [];
    for (const sentence of free.split(/(?<=[。！？!])|\n|(?<=\.)\s+/).map(s => s.trim()).filter(Boolean)) {
      if (/^(禁止|不能|不得|不要|不可|严禁|仅限|never\b|do not\b|must not\b)/i.test(sentence)) {
        fields.limits = [fields.limits, sentence].filter(Boolean).join("\n");
      } else if (/^(用户(?:需要|须|应)?(?:输入|提供|上传)|user(?:s)? (?:provides?|enters?)\b)/i.test(sentence)) {
        fields.input ||= sentence;
      } else if (/^(输出|请输出|返回|output\b|return\b)/i.test(sentence)) {
        fields.output ||= sentence;
      } else {
        summary.push(sentence);
      }
    }
    if (!fields.summary && summary.length) fields.summary = summary.join(" ");
    if (!fields.audience) {
      const audience = free.match(/(?:面向|服务于|主要帮助)([^，。；、\n]{1,40})[，。；\n]/);
      if (audience) fields.audience = audience[1];
    }
    if (fields.steps) fields.steps = fields.steps.split("\n").map(s => s.replace(linePrefix, "")).join("\n");
    if (!Object.values({...fields, status: ""}).some(Boolean)) throw Error("未找到可用内容，请添加角色、任务或输入输出说明");
    if (Object.values(fields).some(value => value.length > 8000)) throw Error("单个章节超过 8,000 字符，请拆分或缩短");
    // Never treat prompt claims or invented examples as verification records.
    fields.status = "待验证";
    return lang === "en" ? D.project(D.blank(), fields, "en") : D.project(fields);
  }
  return { extract, maxLength };
})();
if (typeof module !== "undefined") module.exports = PromptDraft;
