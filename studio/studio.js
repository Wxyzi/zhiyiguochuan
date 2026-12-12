"use strict";
(() => {
  const D = AgentDocs;
  const $ = (selector) => document.querySelector(selector);
  const el = (tag, text, parent) => {
    const item = document.createElement(tag);
    if (text !== null) item.textContent = text;
    parent.append(item);
    return item;
  };
  const icon = (name, parent) => el("i", null, parent).setAttribute("data-lucide", name);
  const toggle = (element, on) => element.setAttribute("aria-pressed", String(on));
  const storageKey = "zhiyiguochuan.studio.v1";
  const small = matchMedia("(max-width: 900px)");
  const dialog = $("#review");
  let active = 0;
  let project = D.project(examples[0].zh, examples[0].en);
  let editing = "zh";
  let data = project[editing];
  let lastSaved = null;
  let dirty = false;
  let timer;
  function notify(text) {
    $("#toast").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => $("#toast").textContent = "", 3500);
  }
  function storageMessage(text) {
    $("#saved").textContent = text;
  }
  function restore() {
    try {
      lastSaved = localStorage.getItem(storageKey);
      if (lastSaved !== null) project = D.parseProject(lastSaved);
      storageMessage(lastSaved === null ? "本地编辑 · 未修改" : "已恢复本机草稿");
    } catch {
      storageMessage("无法恢复本机草稿，请使用 JSON 备份");
    }
  }
  function save() {
    dirty = true;
    try {
      if (localStorage.getItem(storageKey) !== lastSaved) {
        storageMessage("另一页面已修改草稿，当前内容请导出 JSON");
        return;
      }
      const serialized = JSON.stringify(project);
      localStorage.setItem(storageKey, serialized);
      lastSaved = serialized;
      dirty = false;
      storageMessage("已保存到此浏览器");
    } catch {
      storageMessage("未能保存到本机，请导出 JSON 备份");
    }
  }
  window.addEventListener("beforeunload", e => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = true;
    }
  });

  function renderManual(doc, paper) {
    paper.lang = doc.lang === "en" ? "en" : "zh-CN";
    paper.querySelector(".title").textContent = doc.name;
    paper.querySelector(".kind").textContent = doc.manual;
    paper.querySelector(".abstract").textContent = doc.summary;
    paper.querySelector(".meta").textContent = D.metaLine(doc);
    const chapters = paper.querySelector(".chapters");
    chapters.replaceChildren();
    doc.chapters.forEach(({title, items}, index) => {
      const section = el("section", null, chapters);
      const h2 = el("h2", null, section);
      el("span", String(index + 1).padStart(2, "0"), h2);
      h2.append(title);
      for (const { label, text, lines, sample } of items) {
        el("h3", label, section);
        if (lines) {
          const list = el("ol", null, section);
          lines.forEach(line => el("li", line, list));
        } else {
          el(sample ? "pre" : "p", text, section);
        }
      }
    });
  }
  function render() {
    const docs = D.documents(project);
    const paper = $("#paper");
    if (paper.childElementCount !== docs.length) {
      paper.replaceChildren();
      docs.forEach((doc, i) => {
        const section = $("#manual").content.firstElementChild.cloneNode(true);
        for (const name of ["title", "abstract", "chapters", "meta"]) {
          section.querySelector("." + name).id = name + (i ? "-en" : "");
        }
        paper.append(section);
      });
      StudioLib.draw();
    }
    docs.forEach((doc, i) => renderManual(doc, paper.children[i]));
    $("#markdown").textContent = D.markdown(docs);
    const missing = D.missing(project).length;
    $("#check").classList.toggle("incomplete", !!missing);
    $("#progress").textContent = missing ? missing + " 项待补充" : "填写完整";
    $("#count").textContent = "共 " + docs.length * D.sections.length + " 节 · " +
      $("#paper").textContent.replace(/\s/g, "").length + " 字符";
  }

  function showSection(index) {
    active = index;
    [...$("#tabs").children].forEach((button, i) => toggle(button, i === index));
    const wrap = $("#fields");
    wrap.replaceChildren();
    const grid = el("div", null, wrap);
    D.sections[index].fields.forEach(([key, label, hint, rows]) => {
      const en = editing === "en";
      const field = el("label", D.fieldLabel(key, label, editing), grid);
      field.htmlFor = key;
      if (key === "steps") el("small", en ? "One step per line" : "每行一步", field);
      const input = el(key === "status" ? "select" : rows ? "textarea" : "input", null, field);
      input.id = key;
      if (key === "status") {
        D.statuses.forEach((value, i) => el("option", en ? D.english.statuses[i] : value, input).value = value);
      } else {
        input.maxLength = 8000;
        input.placeholder = en ? D.english[key] : hint;
        if (rows) input.rows = rows;
      }
      input.value = data[key];
      input.oninput = () => {
        data[key] = input.value;
        if (key === "status" && input.value === "已验证" &&
            examples.some(example => example[editing].evidence === data.evidence)) {
          data.evidence = $("#evidence").value = "";
          notify("请补充实际验证依据，示例说明不能用作实测记录");
        }
        render();
        save();
      };
    });
    wrap.scrollTop = 0;
    $("#previous").hidden = index === 0;
    const next = D.sections[index + 1];
    $("#next span").textContent = next ? "下一节：" + next.title : "检查文档";
    scrollPreview();
  }
  function scrollPreview() {
    const desk = $(".desk");
    const sheet = $("#paper [lang=" + (editing === "en" ? "en" : "zh-CN") + "]");
    const heading = active ? sheet.querySelector(".chapters").children[active] : sheet;
    desk.scrollTop = 0;
    if ((active || sheet.previousElementSibling) && !$("#paper").hidden) {
      desk.scrollTop = heading.getBoundingClientRect().top - desk.getBoundingClientRect().top - 18;
    }
  }

  function editLanguage(lang) {
    editing = lang;
    data = project[editing];
    $("#language").value = project.mode;
    $("#editLanguages").hidden = project.mode !== "both";
    toggle($("#editZh"), editing === "zh");
    toggle($("#editEn"), editing === "en");
    render();
    showSection(active);
  }
  $("#language").onchange = event => {
    project.mode = event.target.value;
    editLanguage(project.mode === "both" ? editing : project.mode);
    save();
  };
  $("#editZh").onclick = () => editLanguage("zh");
  $("#editEn").onclick = () => editLanguage("en");

  function previewMode(show) {
    document.body.classList.toggle("viewing", show);
    toggle($("#edit"), !show);
    toggle($("#view"), show);
    if (show) scrollPreview();
  }
  function expand(on) {
    document.body.classList.toggle("expanded", on);
    const button = $("#expand");
    button.replaceChildren();
    icon(on ? "minimize-2" : "maximize-2", button);
    button.title = on ? "恢复编辑" : "展开预览";
    button.setAttribute("aria-label", button.title);
    StudioLib.draw();
  }
  function sourceMode(on) {
    $("#markdown").hidden = !on;
    $("#paper").hidden = on;
    toggle($("#rich"), !on);
    toggle($("#source"), on);
    scrollPreview();
  }

  function ask(title, message, action, onAccept, gaps = []) {
    $("#dialogTitle").textContent = title;
    $("#message").textContent = message;
    $("#missing").replaceChildren();
    for (const {key, label, index, lang} of gaps) {
      const chapter = lang === "en" ? D.english.titles[index] : D.sections[index].title;
      const btn = el("button", chapter + " · " + label, $("#missing"));
      btn.onclick = () => {
        dialog.close();
        expand(false);
        previewMode(false);
        active = index;
        editLanguage(lang);
        $("#" + key).focus();
      };
    }
    $("#cancel").textContent = action ? "取消" : "关闭";
    $("#confirm").hidden = !action;
    $("#confirm").textContent = action;
    $("#confirm").onclick = () => {
      dialog.close();
      onAccept();
    };
    dialog.showModal();
    $("#cancel").focus();
  }
  $("#cancel").onclick = () => dialog.close();

  function loadProject(next, lang = D.languages(next)[0]) {
    document.querySelectorAll("dialog[open]").forEach(item => item.close());
    notify("");
    project = next;
    active = 0;
    save();
    previewMode(false);
    editLanguage(lang);
    sourceMode(false);
    $("#name").focus();
  }
  function replace(next, label) {
    const apply = () => loadProject(next);
    if (lastSaved !== null || dirty) {
      ask(label + "？", "当前浏览器只保留一份草稿。替换后原稿将不可恢复，如需保留请先导出 JSON 备份。", "替换草稿", apply);
    } else apply();
  }
  $("#new").onclick = () => replace(D.project(undefined, undefined, project.mode), "新建空白文档");
  $("#open").onclick = () => $("#file").click();
  $("#file").onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > D.maxSize) return notify("草稿超过 2 MB，未导入");
    try {
      const parsed = D.parseProject(await file.text());
      replace(parsed, "导入草稿");
    } catch {
      notify("无法读取，请选用文档工坊导出的 JSON 草稿");
    }
  };

  async function download(kind) {
    if (kind === "print") {
      window.print();
      return;
    }
    const docs = D.documents(project);
    const formats = {
      docx: ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", () => exportWord(docs)],
      md: ["md", "text/markdown;charset=utf-8", () => D.markdown(docs)],
      json: ["json", "application/json", () => JSON.stringify(project, null, 2)],
      dita: ["zip", "application/zip", () => D.archive(docs, StudioLib)]
    };
    const [extension, type, content] = formats[kind];
    const name = Array.from(docs[0].name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")).slice(0, 56).join("");
    const suffix = { zh: "-使用手册.", en: "-user-guide.", both: "-中英双语." }[project.mode];
    try {
      const file = await content();
      saveFile(new Blob([file], {type}), name + (kind === "json" ? "-草稿." : suffix) + extension);
    } catch {
      notify("导出未完成，请先备份 JSON 草稿");
    }
  }
  function saveFile(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function review(kind) {
    const gaps = D.missing(project);
    if (kind === "json" || (!gaps.length && kind)) return download(kind);
    if (!gaps.length) {
      ask("已填写完整", "此检查只判断字段是否填写。发布前请核对示例、版本和验证依据，删除敏感信息。");
      return;
    }
    const message = gaps.some(({lang, key}) => key === "evidence" && project[lang].status === "已验证")
      ? "缺少验证依据，导出时按“待验证”处理。"
      : "未填项会标为“待补充”。";
    ask(gaps.length + " 项待补充", message, kind ? "继续导出" : "", () => download(kind), gaps);
  }
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#markdown").textContent);
      notify("已复制 Markdown");
    } catch {
      sourceMode(true);
      const range = document.createRange();
      range.selectNodeContents($("#markdown"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notify("浏览器未允许复制，已选中 Markdown，请手动复制");
    }
  };

  let trigger;
  function closeMenu() {
    if (trigger) {
      $("#" + trigger.getAttribute("aria-controls")).hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      trigger = null;
    }
  }
  document.addEventListener("click", e => {
    const button = e.target.closest("button[aria-controls]");
    const opening = button && button !== trigger;
    closeMenu();
    if (opening) {
      trigger = button;
      button.setAttribute("aria-expanded", "true");
      $("#" + button.getAttribute("aria-controls")).hidden = false;
    }
  });
  document.addEventListener("focusin", e => {
    if (trigger && !trigger.parentElement.contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || $("dialog[open]")) return;
    if (trigger) {
      trigger.focus();
      closeMenu();
    } else if (document.body.classList.contains("expanded")) expand(false);
  });

  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.onclick = () => btn.closest("dialog").close();
  });
  for (const category of new Set(examples.map(item => item.category))) {
    el("option", category, $("#category"));
  }
  function gallery() {
    const query = $("#search").value.trim().toLowerCase();
    const category = $("#category").value;
    const choices = $("#choices");
    choices.replaceChildren();
    const matches = examples.filter(item => (!category || item.category === category) &&
      [item.id, item.title, item.author, item.category, item.zh.name, item.en.name, item.zh.summary,
        item.en.summary, item.zh.audience, item.en.audience].join(" ").toLowerCase().includes(query));
    if (!matches.length) el("p", "没有匹配的模板", choices);
    for (const item of matches) {
      const row = el("div", null, choices);
      const main = el("button", null, row);
      main.className = "pick";
      icon(item.icon, main);
      const info = el("span", null, main);
      el("strong", item.title + " · " + item.en.name, info);
      el("span", project.mode === "en" ? item.en.summary : item.zh.summary, info);
      el("small", item.category + "  /  " + item.author, info);
      main.onclick = () => replace(D.project(item.zh, item.en, project.mode), "选用“" + item.title + "”模板");
      function tool(label, symbol, action) {
        const btn = el("button", null, row);
        btn.title = label;
        btn.setAttribute("aria-label", label + "：" + item.title);
        btn.className = "icon";
        icon(symbol, btn);
        btn.onclick = action;
      }
      tool("下载双语模板", "download", () =>
        saveFile(new Blob([JSON.stringify(item, null, 2)], {type: "application/json"}), item.id + ".json"));
      tool("分享模板链接", "link-2", async () => {
        const link = "https://github.com/Wxyzi/zhiyiguochuan/blob/main/templates/community/" + encodeURIComponent(item.file);
        try {
          await navigator.clipboard.writeText(link);
          $("#galleryStatus").textContent = "已复制「" + item.title + "」链接";
        } catch {
          $("#galleryStatus").textContent = link;
        }
      });
    }
    $("#galleryStatus").textContent = matches.length + " 份双语模板";
    StudioLib.draw();
  }
  function openGallery(query = "") {
    $("#search").value = query;
    $("#category").value = "";
    gallery();
    $("#gallery").showModal();
    $("#search").focus();
  }
  $("#templates").onclick = () => openGallery();
  $("#search").oninput = gallery;
  $("#category").onchange = gallery;
  $("#empty").onclick = $("#new").onclick;

  const promptDialog = $("#promptDialog");
  const promptText = $("#promptText");
  const promptLang = $("#promptLang");
  let extracted;
  function extract() {
    const preview = $("#extracted");
    preview.replaceChildren();
    extracted = null;
    $("#applyPrompt").disabled = true;
    if (!promptText.value.trim()) {
      $("#extractStatus").textContent = "本地提取 · 请先移除密钥和个人信息";
      return;
    }
    try {
      extracted = PromptDraft.extract(promptText.value, promptLang.value);
      const source = extracted[promptLang.value];
      for (const [key, label] of D.sections.flatMap(section => section.fields)) {
        if (key !== "status" && source[key]) {
          el("dt", D.fieldLabel(key, label, promptLang.value), preview);
          el("dd", source[key], preview);
        }
      }
      $("#extractStatus").textContent = "已提取 " + preview.childElementCount / 2 + " 项 · 待验证";
      $("#applyPrompt").disabled = false;
    } catch (err) {
      $("#extractStatus").textContent = err.message;
    }
  }
  $("#fromPrompt").onclick = () => {
    promptLang.value = editing;
    extract();
    promptDialog.showModal();
    promptText.focus();
  };
  promptDialog.onclose = () => {
    promptText.value = "";
    extract();
  };
  promptText.oninput = extract;
  promptLang.onchange = extract;
  $("#samplePrompt").onclick = () => {
    promptText.value = promptLang.value === "en"
      ? "Role: You are a meeting notes assistant.\nTask: Separate decisions from open questions.\nInput: Meeting transcript.\nSteps:\n1. Identify decisions.\n2. List unresolved issues.\nOutput: Decisions and open questions.\nLimits: Never invent deadlines."
      : "角色：你是会议纪要助手。\n目标：整理已作决定与未决事项。\n输入：脱敏会议记录。\n工作流程：\n1. 提取明确决定。\n2. 列出尚未解决的问题。\n输出：决定清单和未决事项。\n限制：不得虚构截止日期。";
    extract();
  };
  $("#promptFileButton").onclick = () => $("#promptFile").click();
  $("#promptFile").onchange = async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (!/\.(txt|md|markdown)$/i.test(file.name) || file.size > 128000) throw Error();
      const contents = new TextDecoder("utf-8", {fatal: true}).decode(await file.arrayBuffer());
      if (!promptDialog.open) return;
      if (contents.length > PromptDraft.maxLength) throw Error();
      promptText.value = contents;
      extract();
    } catch {
      promptText.value = "";
      extract();
      $("#extractStatus").textContent = "请选用 32,000 字符以内的 UTF-8 TXT 或 Markdown 文件";
    }
  };
  $("#applyPrompt").onclick = () => {
    if (extracted) replace(extracted, "使用提取的初稿");
  };
  D.sections.forEach(({title, icon: symbol}, index) => {
    const button = el("button", null, $("#tabs"));
    icon(symbol, button);
    button.append(title);
    button.onclick = () => showSection(index);
  });
  document.querySelectorAll("[data-export]").forEach(btn => btn.onclick = () => review(btn.dataset.export));
  $("#previous").onclick = () => showSection(active - 1);
  $("#next").onclick = () => active + 1 < D.sections.length ? showSection(active + 1) : review();
  $("#check").onclick = () => review();
  $("#rich").onclick = () => sourceMode(false);
  $("#source").onclick = () => sourceMode(true);
  $("#edit").onclick = () => previewMode(false);
  $("#view").onclick = () => previewMode(true);
  $("#expand").onclick = () => expand(!document.body.classList.contains("expanded"));
  small.onchange = () => expand(false);
  StudioLib.draw();
  restore();
  editLanguage(D.languages(project)[0]);
  installAssistant({project: () => project, editing: () => editing, loadProject, ask, notify});
  const shared = new URLSearchParams(location.search).get("template");
  if (shared) openGallery(shared);
  else if (location.hash === "#templates") openGallery();
})();
