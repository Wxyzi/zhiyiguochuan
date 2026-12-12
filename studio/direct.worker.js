// The Pages build prepends the same task instructions and field schemas as the Python service.
// Credentials live only for this dedicated worker's lifetime. Do not log requests or responses.
const idleMs = 15 * 60 * 1000;
let session;
let running;

class Notice extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function configure({url, model, key}) {
  if (!/^https:\/\/[^/]/i.test(url) || url.length > 1024 || /[^\x21-\x7e]|[\\?#@]/.test(url)) {
    throw new Notice("请填写 HTTPS 接口地址，不含账号、查询参数或片段。");
  }
  let target;
  try {
    target = new URL(url);
  } catch {
    throw new Notice("请检查服务地址及端口。");
  }
  if (target.origin === self.location.origin || target.hostname.endsWith(".github.io") ||
      target.username || target.password || target.port === "0") {
    throw new Notice("请填写模型服务商的 HTTPS 地址，不能使用文档站点地址。");
  }
  const base = target.pathname.replace(/\/+$/, "") || "/v1";
  target.pathname = base.endsWith("/chat/completions") ? base : base + "/chat/completions";
  if (!model || model.length > 200 || /[\x00-\x1f\x7f]/.test(model)) {
    throw new Notice("请填写服务商提供的模型 ID。");
  }
  if (!/^[!-~]{1,4096}$/.test(key) || (key.length >= 8 && (model.includes(key) || url.includes(key)))) {
    throw new Notice("请仅在令牌栏填写有效的临时令牌，不含 Bearer 前缀。");
  }
  session = {endpoint: target.href, model, key, expires: Date.now() + idleMs};
  return {endpoint: target.href, model};
}

function checkValue(text, limit) {
  if (typeof text !== "string" || !text.trim() || text.length > limit ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]/u.test(text)) {
    throw new Notice("材料为空、过长或含无效字符。");
  }
  if (/(?:api[-_ ]?key|access[-_ ]?token|password|密钥|密码)\s*[:=：]\s*\S+|sk-[\w-]{20,}/i.test(text) ||
      (session.key.length >= 8 && text.includes(session.key))) {
    throw new Notice("检测到疑似凭据，请先从材料中移除。");
  }
}

function checkFields(fields, allowed) {
  if (!fields || typeof fields !== "object" || Array.isArray(fields) || !Object.keys(fields).length ||
      Object.keys(fields).some(key => !Object.hasOwn(allowed, key))) {
    throw new Notice("无法识别手册字段，请检查材料。");
  }
  Object.values(fields).forEach(value => checkValue(value, 8000));
}

function makeChat({action, lang, material, analysis}) {
  if (action === "test") return {messages: [{role: "user", content: "Reply with only OK."}]};
  if (!Object.hasOwn(rules.tasks, action) || !["zh", "en"].includes(lang)) {
    throw new Notice("未知任务或语言。");
  }
  if (typeof material === "string" && action !== "translate") checkValue(material, 32000);
  else if (action !== "analyze") checkFields(material, rules.fields);
  else throw new Notice("请先填写提示词。");
  const data = {material};
  if (action === "write" && analysis) {
    checkFields(analysis, rules.analysis);
    data.analysis = analysis;
  }
  let schema = action === "analyze" ? rules.analysis : rules.fields;
  if (action === "translate") {
    schema = Object.fromEntries(Object.keys(material).map(key => [key, rules.fields[key]]));
  }
  return {schema, messages: [
    {role: "system", content: rules.tasks[action][lang] + JSON.stringify(schema)},
    {role: "user", content: JSON.stringify(data)}
  ]};
}

async function readBody(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", {fatal: true});
  let size = 0, text = "";
  while (true) {
    const {done, value} = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > rules.limit) {
      await reader.cancel();
      throw new Notice("模型响应过长，请缩短材料。");
    }
    text += decoder.decode(value, {stream: true});
  }
}

function fieldsFrom(response, action, schema, key) {
  const choice = response?.choices?.[0];
  if (["length", "content_filter"].includes(choice?.finish_reason)) {
    throw new Notice("模型未完成输出，请缩短材料或检查提供商设置。");
  }
  const text = choice?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Notice("接口未返回有效的消息文本。");
  if (action === "test") return {ok: true};
  const fields = JSON.parse(text.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ""));
  const invalid = new Notice("返回字段不符合手册格式，未写入草稿。");
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw invalid;
  const output = {};
  for (const [name, value] of Object.entries(fields)) {
    if (!Object.hasOwn(schema, name) || typeof value !== "string" || value.length > 8000 ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]/u.test(value)) throw invalid;
    if (value.includes(key)) throw new Notice("响应疑似包含令牌，已阻止显示。");
    if (value.trim()) output[name] = value.trim();
  }
  if (!Object.keys(output).length ||
      (action === "translate" && Object.keys(schema).some(name => !output[name])) ||
      (action === "write" && ["summary", "input", "output", "steps"].some(name => !output[name]))) {
    throw invalid;
  }
  return output;
}

async function run(body, signal) {
  if (!session || Date.now() >= session.expires) {
    session = null;
    throw new Notice("直连已过期，请重新配置。", 401);
  }
  const {schema, messages} = makeChat(body);
  const {key, model, endpoint} = session;
  session.expires = Date.now() + idleMs;
  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST", mode: "cors", credentials: "omit", redirect: "error",
      cache: "no-store", referrerPolicy: "no-referrer", signal,
      headers: {"Content-Type": "application/json", Authorization: "Bearer " + key},
      body: JSON.stringify({model, messages, stream: false})
    });
  } catch {
    throw new Notice("直连失败。请检查网络、HTTPS 地址和服务商 CORS 设置。请先核实用量再重试。");
  }
  if (!response.ok) {
    const hint = {401: "令牌无效或已过期", 403: "没有访问权限", 404: "检查接口地址和模型 ID",
      429: "请检查配额或稍后重试"}[response.status] || "请检查服务商设置";
    throw new Notice("服务商返回 HTTP " + response.status + "，" + hint + "。", response.status);
  }
  return fieldsFrom(await readBody(response), body.action, schema, key);
}

self.onmessage = async ({data: {id, route, body}}) => {
  if (route === "cancel") {
    if (running?.id === id) running.controller.abort();
    return;
  }
  const controller = new AbortController();
  running = {id, controller};
  try {
    const value = route === "configure" ? configure(body) : await run(body, controller.signal);
    if (!controller.signal.aborted) self.postMessage({id, status: 200, value});
  } catch (error) {
    if (controller.signal.aborted) return;
    const known = error instanceof Notice;
    self.postMessage({id, status: known ? error.status : 502, value: {
      error: known ? error.message : "没有收到合规的 JSON。请确认接口支持非流式 Chat Completions。"
    }});
  } finally {
    if (running?.id === id) running = null;
  }
};
