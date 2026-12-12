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
  let data = {...examples[0].data};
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
      if (lastSaved !== null) data = D.parse(lastSaved);
      storageMessage(lastSaved === null ? "本地编辑 · 内容不上传" : "已恢复本机草稿");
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
      const serialized = D.serialize(data);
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

  function render() {
    const doc = D.documentModel(data);
    $("#title").textContent = doc.name;
    $("#abstract").textContent = doc.summary;
    $("#meta").textContent = "版本 " + doc.version + "  ·  " + doc.status;
    const chapters = $("#chapters");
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
    $("#markdown").textContent = D.markdown(doc);
    const missing = D.gaps(data).length;
    $("#check").classList.toggle("incomplete", !!missing);
    $("#progress").textContent = missing ? missing + " 项待补充" : "填写完整";
    $("#count").textContent = "共 " + doc.chapters.length + " 节 · " +
      $("#paper").textContent.replace(/\s/g, "").length + " 字符";
  }

  function showSection(index) {
    active = index;
    [...$("#tabs").children].forEach((button, i) => toggle(button, i === index));
    const wrap = $("#fields");
    wrap.replaceChildren();
    const grid = el("div", null, wrap);
    D.sections[index].fields.forEach(([key, label, hint, rows]) => {
      const field = el("label", label, grid);
      field.htmlFor = key;
      if (key === "steps") el("small", "每行一步", field);
      const input = el(key === "status" ? "select" : rows ? "textarea" : "input", null, field);
      input.id = key;
      if (key === "status") {
        D.statuses.forEach(value => el("option", value, input));
      } else {
        input.maxLength = 8000;
        input.placeholder = hint;
        if (rows) input.rows = rows;
      }
      input.value = data[key];
      input.oninput = () => {
        data[key] = input.value;
        if (key === "status" && input.value === "已验证" &&
            examples.some(example => example.data.evidence === data.evidence)) {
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
    const heading = $("#chapters").children[active];
    desk.scrollTop = 0;
    if (active && !$("#paper").hidden) {
      desk.scrollTop = heading.getBoundingClientRect().top - desk.getBoundingClientRect().top - 18;
    }
  }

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
    for (const {key, label, index} of gaps) {
      const btn = el("button", D.sections[index].title + " · " + label, $("#missing"));
      btn.onclick = () => {
        dialog.close();
        expand(false);
        previewMode(false);
        showSection(index);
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

  function replace(next, label) {
    const apply = () => {
      notify("");
      data = {...next};
      save();
      sourceMode(false);
      previewMode(false);
      render();
      showSection(0);
      $("#name").focus();
    };
    if (lastSaved !== null || dirty) {
      ask(label + "？", "当前浏览器只保留一份草稿。替换后原稿将不可恢复，如需保留请先导出 JSON 备份。", "替换草稿", apply);
    } else apply();
  }
  $("#new").onclick = () => replace(D.blank(), "新建空白文档");
  $("#open").onclick = () => $("#file").click();
  $("#file").onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > D.maxSize) return notify("草稿超过 1 MB，未导入");
    try {
      const parsed = D.parse(await file.text());
      replace(parsed, "导入草稿");
    } catch {
      notify("无法读取，请选用文档工坊导出的 JSON 草稿");
    }
  };

  function download(kind) {
    if (kind === "print") {
      window.print();
      return;
    }
    const doc = D.documentModel(data);
    const formats = {
      md: ["md", "text/markdown;charset=utf-8", () => D.markdown(doc)],
      json: ["json", "application/json", () => D.serialize(data)],
      dita: ["zip", "application/zip", () => D.archive(doc, StudioLib)]
    };
    const [extension, type, content] = formats[kind];
    const name = Array.from(doc.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")).slice(0, 56).join("");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content()], {type}));
    a.download = name + (kind === "json" ? "-草稿." : "-使用手册.") + extension;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  function review(kind) {
    const gaps = D.gaps(data);
    if (kind === "json" || (!gaps.length && kind)) return download(kind);
    if (!gaps.length) {
      ask("四节已填写完整", "此检查只判断字段是否填写。发布前请核对示例、版本和验证依据，删除敏感信息。");
      return;
    }
    const message = data.status === "已验证" && !data.evidence.trim()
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
    if (e.key !== "Escape" || dialog.open) return;
    if (trigger) {
      trigger.focus();
      closeMenu();
    } else if (document.body.classList.contains("expanded")) expand(false);
  });

  examples.forEach(({icon: symbol, title, data}) => {
    const btn = el("button", null, $("#choices"));
    icon(symbol, btn);
    btn.append(title);
    btn.onclick = () => replace(data, "选用“" + title + "”模板");
  });
  const empty = el("button", null, $("#choices"));
  icon("file-plus-2", empty);
  empty.append("空白文档");
  empty.onclick = $("#new").onclick;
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
  render();
  showSection(0);
})();
