# 参与改进

欢迎补充智能体文档案例、改进中文说明、修复 DITA 引用或完善构建工具。项目目前重点是帮助读者为自己的智能体撰写可执行、可验证的技术文档。

## 选择合适的入口

- 发现错字、断链或步骤不符：使用 [文档问题模板](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=documentation_bug.md)。
- 提议新案例、章节或工具：使用 [内容建议模板](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=content_proposal.md)。
- 已经有具体修订：从当前 `main` 新建分支，提交 Pull Request。拥有推送权限的维护者也可以按本项目现有流程更新主分支。

## 准备本地环境

```powershell
git clone https://github.com/Wxyzi/zhiyiguochuan.git
cd zhiyiguochuan
git switch -c docs/improve-quick-start
```

源文件检查和测试需要 Python 3.10 或更新版本，只使用标准库，无须安装 Python 依赖。完整发布还需要 Java 与 DITA-OT；Windows 用户可以使用 Oxygen 自带的运行环境。

## 写作约定

1. 每篇主题解决一个明确问题：概念用 `concept`，操作用 `task`，格式与查询信息用 `reference`。
2. 概述、任务和参考主题包含清晰的 `title`、`shortdesc` 和唯一主题 ID；文件名沿用 `c-`、`t-`、`r-` 前缀。
3. 新增主文档主题后更新 `maps/zhiya-guochuan-agent.ditamap`。独立案例放在 `examples/`，保留自己的根目录地图。
4. 写明功能依据和适用版本，区分设计目标、已配置功能与实际验证结果。
5. 示例标注真实来源、编写者自拟或实际运行状态；不要将参考答案和模型生成的解释作为实验结果。
6. 修订图片时保留原图，使用有含义的文件后缀，并补充替代文字。

知识库示例可以说明来源、提炼方法和使用规则；新增第三方材料时提供来源信息，并确认适合公开分享。不要把账号令牌、个人资料或未公开数据放入示例。

## 提交前验证

### 为文档工坊增加一种模板

1. 在 [模板源目录](templates/community/README.md) 复制一个 JSON 条目，修改元数据、中文和英文。用一条简短、自拟的输入贯穿任务、示例输出和问题处理。保留“教学示例”状态，写清示例来源，不用真实客户资料。
2. 执行 `node scripts/build_gallery.cjs` 重新生成静态目录。请勿直接修改 `studio/examples.js`。
3. 直接打开 `studio/index.html`，在「模板库」中搜索新条目，检查中英文数字、步骤、使用限制和示例是否一致，再检查手机预览、Word 和 DITA 导出。
4. 一并提交 JSON 源文件和生成目录。无需写代码的用户也可以使用[公开投稿表单](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=template_submission.yml)。

### 工坊测试

日常编辑和打开工坊无需安装依赖。修改生成器后可用 Node.js 22、已安装的 Chrome 和以下命令复现测试。测试产物仅写入已忽略的 `build/` 目录。

```powershell
node scripts/build_gallery.cjs --check
node --test tests/studio.test.cjs
npm install --no-audit --no-fund --ignore-scripts --prefix build/studio-check playwright-core@1.56.1
node tests/studio.browser.cjs
python tests/ai_browser.py
python tests/check_studio_docx.py
```

网页版另有专用的跨域回归测试。先运行 `scripts/build_docs.ps1` 生成站点，再执行 `node tests/pages_ai.browser.cjs build/local-site/studio`。需要本机 Chrome、上述 Playwright 和 OpenSSL（Windows 可用 Git 附带的版本）。测试在两个临时回环 HTTPS 端口上运行，不连接真实模型。仅测试浏览器上下文使用自签证书。

网页专用的 `studio/direct.worker.js` 由 `scripts/prepare_site.py` 注入共享模型指令后发布，不加入AI 本机版的文件清单。修改协议时请同时验证两种 AI 连接方式和不调用 API 的手动编辑流程。

浏览器测试在断网环境填写字段，检查草稿和导出。AI 测试使用一次性的本机模拟接口，不需要真实密钥或付费请求。不要在测试、截图或日志里使用真实凭据。CI 还会解压生成的 `build/studio-check/export.zip`，用 DITA-OT 实际构建。网页版和 AI 本机版共用的静态文件白名单在 `scripts/studio_ai.py` 的 `STUDIO_FILES` 中，增加静态文件时请同步调整。

只有升级图标、ZIP 或 Word 库时才需要重建 `studio/vendor/`，请同步检查第三方许可：

```powershell
npm install --no-save --ignore-scripts --prefix build/studio-lib esbuild@0.25.12 lucide@0.468.0 fflate@0.8.3 docx@9.6.1
node scripts/bundle_studio.cjs
```

### 文档构建

在仓库根目录执行：

```powershell
python scripts/check_docs.py
python -m unittest discover -s tests -v
```

在 Windows 本地生成主文档与完整案例：

```powershell
.\scripts\build_docs.ps1
```

脚本会查找已加入 PATH 的 DITA-OT，或 `Program Files` 下的 Oxygen。无法自动定位时使用：

```powershell
.\scripts\build_docs.ps1 -DitaPath "C:\Program Files\Oxygen XML Editor 27\frameworks\dita\DITA-OT\bin\dita.bat"
```

附加 `-Pdf` 使用 Oxygen 的 Chemistry 转换生成本地 PDF，需要已安装相应组件。自定义 `-OutputDirectory` 必须位于本仓库 `build/` 内。脚本不删除旧输出，构建产物不提交到 Git。

源文件快速检查不执行完整 DITA DTD 验证、key 解析或网络链接测试；完整性还需由 Oxygen 或 DITA-OT 构建确认。修改发布工具时运行测试，并检查生成页面中的目录、样式、图片和 PDF 链接。

## 提交说明

```powershell
git add -- topics/t-quick-start.dita
git commit -m "docs: clarify quick-start input requirements"
git push -u origin docs/improve-quick-start
```

Pull Request 中写清问题、修改内容与验证结果。文档修改使用 `docs:`，修复使用 `fix:`，工具功能使用 `feat:`，测试使用 `test:`。保持修改聚焦，避免同时更改无关章节。

主分支构建和部署通过后，维护者在 Pages 抽查对应修改。分支和 Pull Request 的构建不会更新正式网站。
