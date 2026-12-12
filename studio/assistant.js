"use strict";

// One worker per configured tab. The editor exchanges only explicit jobs and their results.
function directTransport(expired) {
  let worker, idleTimer;
  let sequence = 0;
  function clear() {
    clearTimeout(idleTimer);
    worker?.terminate();
    worker = null;
  }
  return function post(route, body, {signal} = {}) {
    if (route === "disconnect") {
      clear();
      return Promise.resolve({status: 200, value: {ok: true}});
    }
    return new Promise((resolve, reject) => {
      if (route === "configure") {
        clear();
        worker = new Worker("direct.worker.js");
      }
      if (!worker) {
        resolve({status: 401, value: {error: "直连已断开，请重新配置。"}});
        return;
      }
      const id = ++sequence;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        clear();
        expired();
      }, 15 * 60 * 1000);
      const abort = () => {
        if (route === "configure") clear();
        else worker?.postMessage({id, route: "cancel"});
        reject(new Error("Cancelled"));
      };
      signal.addEventListener("abort", abort, {once: true});
      worker.onerror = event => {
        event.preventDefault();
        signal.removeEventListener("abort", abort);
        clear();
        resolve({status: 401, value: {error: "无法启动网页直连。请刷新页面或改用本机版。"}});
      };
      worker.onmessage = ({data}) => {
        if (data.id !== id) return;
        signal.removeEventListener("abort", abort);
        if (data.status === 401 || (route === "configure" && data.status !== 200)) clear();
        resolve(data);
      };
      worker.postMessage({id, route, body});
    });
  };
}

function installAssistant(editor) {
  const $ = id => document.getElementById(id);
  const dialog = $("assistant");
  const D = AgentDocs;
  const local = location.protocol === "http:" && location.hostname === "127.0.0.1" &&
    document.querySelector('meta[name="studio-local"]');
  const web = location.protocol === "https:" && window.top === window && window.Worker &&
    document.querySelector('meta[name="studio-direct"]');
  $("aiOpen").onclick = () => dialog.showModal();
  if (!local && !web) return;

  $("aiLocal").hidden = false;
  $("aiGuide").hidden = true;
  $("aiSetup").append($("aiConnection").content.cloneNode(true));
  $("aiAnalyze").hidden = false;
  const labels = Object.fromEntries(D.sections.flatMap(s => s.fields.map(([key, label]) => [key, label])));
  const analysisLabels = {
    role: "角色定位", audience: "目标用户", goal: "目标与完成标准", input: "输入",
    output: "输出", steps: "工作流程", limits: "约束", risks: "风险与歧义", questions: "需要确认"
  };
  const names = {zh: "中文", en: "英文"};
  const opposite = lang => lang === "zh" ? "en" : "zh";
  const session = local && Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join("");
  let connection, pending, result, undo, analysis;
  let task = "analyze";
  const say = text => $("aiNotice").textContent = text;
  const show = (id, visible) => $(id).hidden = !visible;
  const prompt = $("aiPrompt");
  const language = $("aiLang");

  async function localPost(route, body, options = {}) {
    const response = await fetch("/api/" + route, {
      method: "POST", mode: "same-origin", redirect: "error", cache: "no-store",
      headers: {"Content-Type": "application/json", "X-Studio-Session": session},
      body: JSON.stringify(body), ...options
    });
    return {status: response.status, value: await response.json()};
  }
  const post = web ? directTransport(() => {
    displayConnection(null);
    say("闲置 15 分钟，网页直连已断开。");
  }) : localPost;

  if (web) {
    show("aiLocalInfo", false);
    for (const id of ["aiDirectIntro", "aiDirectState", "aiWebInfo"]) show(id, true);
    $("aiKey").placeholder = "短期访问令牌，不含 Bearer 前缀";
    $("aiConnect").textContent = "启用网页直连";
    $("aiUrl").oninput = () => {
      $("aiTrust").checked = false;
      $("aiConnect").disabled = true;
      let host;
      try {
        const url = new URL($("aiUrl").value);
        if (url.protocol === "https:" && !url.username && !url.password) host = url.host;
      } catch { /* Still typing. */ }
      $("aiHost").textContent = host || "所填 HTTPS 服务地址";
    };
    $("aiTrust").onchange = () => $("aiConnect").disabled = !$("aiTrust").checked;
    $("aiUrl").oninput();
  }
  function displayConnection(config) {
    connection = config;
    show("aiSetup", !config);
    show("aiWorkspace", !!config);
    $("aiModelName").textContent = config?.model || "";
    $("aiEndpoint").textContent = config?.endpoint || "";
    $("aiOpen").classList.toggle("configured", !!config);
    $("aiKey").value = "";
    if (web) $("aiUrl").oninput();
    $("aiOpen").title = config ? "已配置：" + config.model : "配置自己的 API";
  }
  function waiting(on) {
    show("aiBusy", on);
    $("aiLocal").setAttribute("aria-busy", String(on));
    $("aiWorkspace").inert = on;
    $("aiSetup").inert = on;
  }
  async function request(route, body, onSuccess) {
    if (pending) return;
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 100000);
    waiting(true);
    say("");
    try {
      const {status, value} = await post(route, body, {signal: controller.signal});
      if (controller !== pending) return;
      if (status !== 200) {
        if (status === 401) displayConnection(null);
        say(value.error || "请求失败，草稿未修改。");
      } else {
        onSuccess(value);
      }
    } catch {
      if (controller === pending) say("请求超时或服务不可用。请确认是否已计费，再决定是否重试。");
    } finally {
      clearTimeout(timer);
      if (controller === pending) {
        pending = null;
        waiting(false);
      }
    }
  }

  function stop() {
    if (!pending) return;
    pending.abort();
    pending = null;
    waiting(false);
    say("已停止等待，不会写入草稿。服务商可能仍在处理并计费。");
  }
  $("aiCancel").onclick = stop;
  $("aiConnect").onclick = () => {
    if (web && !$("aiTrust").checked) return;
    const config = {url: $("aiUrl").value.trim(), model: $("aiModel").value.trim(), key: $("aiKey").value.trim()};
    $("aiKey").value = "";
    request("configure", config, value => {
      displayConnection(value);
      refresh();
      say("已配置，尚未调用模型。");
    });
  };
  $("aiTest").onclick = () => editor.ask("测试连接？",
    "仅向 " + connection.endpoint + " 发送一条要求回复 OK 的测试消息，可能产生费用。",
    "发送测试", () => request("run", {action: "test"}, () => say("连接成功，模型已响应。")));
  $("aiOff").onclick = () => request("disconnect", {}, () => {
    displayConnection(null);
    resetResult();
    say(web ? "已断开网页直连并清除令牌。" : "已清除本机服务中的密钥。");
  });
  window.addEventListener("pagehide", () => {
    stop();
    if (connection) post("disconnect", {}, {keepalive: true}).catch(() => {});
    displayConnection(null);
  });

  function payload() {
    const lang = language.value;
    const source = task === "translate" ? opposite(lang) : editor.editing();
    const useDraft = task === "translate" || (task === "write" && $("aiSource").value === "draft");
    const request = { action: task, lang };
    if (useDraft) {
      // Verification notes may contain private references, never submit them.
      request.material = Object.fromEntries(Object.entries(editor.project()[source]).filter(
        ([k, v]) => !["status", "evidence"].includes(k) && v.trim()));
    } else {
      request.material = prompt.value.trim();
      if (task === "write" && analysis) request.analysis = analysis;
    }
    return request;
  }
  function refresh() {
    const body = payload();
    const fromPrompt = typeof body.material === "string";
    show("aiPromptLabel", fromPrompt);
    show("aiSourceLabel", task === "write");
    $("aiLangLabel").textContent = task === "translate" ? "翻译方向" : "结果语言";
    for (const option of language.options) {
      option.textContent = (task === "translate" ? names[opposite(option.value)] + " → " : "") + names[option.value];
    }
    const preview = JSON.stringify(body, null, 2);
    $("aiCount").textContent = "查看待发送材料 · " + preview.length + " 字符";
    $("aiPayload").textContent = preview;
    $("aiConsent").checked = false;
    $("aiSend").disabled = true;
    $("aiSend").textContent = {analyze: "发送并分析", write: "生成手册", translate: "翻译正文"}[task];
    show("aiUndo", !!undo && undo.after === JSON.stringify(editor.project()));
    say("");
  }
  $("aiConsent").onchange = () => $("aiSend").disabled = !$("aiConsent").checked;
  prompt.oninput = () => { analysis = null; refresh(); };
  language.onchange = refresh;
  $("aiSource").onchange = refresh;
  function selectTask(value, lang = editor.editing()) {
    task = value;
    language.value = task === "translate" ? opposite(lang) : lang;
    document.querySelectorAll("[data-task]").forEach(btn => {
      btn.setAttribute("aria-pressed", String(btn.dataset.task === task));
    });
    refresh();
  }
  document.querySelectorAll("[data-task]").forEach(btn => btn.onclick = () => selectTask(btn.dataset.task));

  function resetResult() {
    result = null;
    $("aiResults").replaceChildren();
    show("aiReview", false);
    show("aiEditor", true);
    $("aiTest").disabled = false;
    refresh();
  }
  function open(text = "", lang = editor.editing()) {
    analysis = null;
    prompt.value = text;
    $("aiSource").value = "prompt";
    resetResult();
    selectTask("analyze", lang);
    dialog.showModal();
  }
  $("aiOpen").onclick = () => open();
  $("aiAnalyze").onclick = () => open($("promptText").value, $("promptLang").value);
  dialog.onclose = () => {
    stop();
    $("aiKey").value = "";
    if (web) $("aiUrl").oninput();
    prompt.value = "";
    analysis = null;
    resetResult();
  };

  function review(fields, sent) {
    const analyzing = task === "analyze";
    const lang = sent.lang;
    const current = editor.project()[lang];
    result = {fields, lang};
    show("aiEditor", false);
    show("aiReview", true);
    show("aiFill", !analyzing);
    $("aiTest").disabled = true;
    $("aiResultTitle").textContent = analyzing ? "提示词分析" : names[lang] + "手册 · 写入前预览";
    $("aiApply").textContent = analyzing ? "据此撰写" : "替换" + names[lang] + "正文";
    const list = $("aiResults");
    list.replaceChildren();
    let warnings = 0;
    let blanks = 0;
    for (const [key, label] of Object.entries(analyzing ? analysisLabels : labels)) {
      if (!fields[key]) continue;
      const term = document.createElement("dt");
      const entry = document.createElement("dd");
      term.textContent = label;
      if (!analyzing && !current[key].trim()) blanks++;
      if (task === "translate") {
        const before = sent.material[key];
        const numbers = text => JSON.stringify((text.match(/\d+(?:\.\d+)?/g) || []).sort());
        if (numbers(before) !== numbers(fields[key]) ||
            (key === "steps" && before.split("\n").length !== fields[key].split("\n").length)) {
          term.textContent += " · 请核对数字或步骤数";
          term.className = "aiWarning";
          warnings++;
        }
        const source = document.createElement("small");
        source.textContent = before;
        entry.append(source);
      }
      entry.append(fields[key]);
      list.append(term, entry);
    }
    $("aiFill").disabled = !blanks;
    $("aiAdvice").textContent = analyzing ? "分析仅供复核，继续撰写需再次确认发送。" :
      (warnings ? warnings + " 项需要重点核对。" : "") +
      "写入后标记为待验证，并清空目标语言原有的验证依据。另一语言保留。";
    dialog.scrollTop = 0;
  }
  $("aiBack").onclick = resetResult;
  $("aiSend").onclick = () => {
    const sent = payload();
    if (!$("aiConsent").checked || JSON.stringify(sent, null, 2) !== $("aiPayload").textContent) {
      refresh();
      return;
    }
    if (typeof sent.material === "string" ? !sent.material : !Object.keys(sent.material).length) {
      say("没有可发送的内容，请先填写正文或提示词。");
      return;
    }
    $("aiConsent").checked = false;
    $("aiSend").disabled = true;
    request("run", sent, value => review(value, sent));
  };

  function apply(fillOnly) {
    const {fields, lang} = result;
    if (task === "analyze") {
      analysis = fields;
      $("aiSource").value = "prompt";
      resetResult();
      selectTask("write", lang);
      say("已加入分析结果。请检查待发送材料。");
      return;
    }
    const previous = editor.project();
    const target = fillOnly ? {...previous[lang]} : D.blank();
    for (const [key, value] of Object.entries(fields)) {
      if (!fillOnly || !target[key].trim()) target[key] = value;
    }
    target.status = "待验证";
    target.evidence = "";
    const next = D.project(lang === "zh" ? target : previous.zh, lang === "en" ? target : previous.en,
      task === "translate" || previous.mode !== lang ? "both" : lang);
    const message = fillOnly ? "保留目标语言已填正文，仅补齐空白项。" :
      "将替换目标语言全部字段，模型未提供的字段将留空。";
    editor.ask("写入" + names[lang] + "手册？", message + "验证状态将重置，需人工核对。", "确认写入", () => {
      undo = {before: previous, lang: editor.editing(), after: JSON.stringify(next)};
      editor.loadProject(next, lang);
      editor.notify("已写入待验证草稿。继续编辑前可在 AI 助手中撤销。");
    });
  }
  $("aiApply").onclick = () => apply(false);
  $("aiFill").onclick = () => apply(true);
  $("aiUndo").onclick = () => {
    if (!undo || undo.after !== JSON.stringify(editor.project())) return;
    editor.loadProject(undo.before, undo.lang);
    undo = null;
    editor.notify("已恢复写入前的草稿");
  };
}
