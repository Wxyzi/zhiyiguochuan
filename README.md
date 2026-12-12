# 智译国传 · 智能体文档工坊

**[在线编写手册](https://wxyzi.github.io/zhiyiguochuan/studio/)** · [免费离线版](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio.zip) · [AI 本机版](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio-ai.zip) · [接入自己的 API](AI_GUIDE.md) · [写作教程](https://wxyzi.github.io/zhiyiguochuan/topics/t-write-agent-documentation.html) · [智译国传文档](https://wxyzi.github.io/zhiyiguochuan/) · [English](#english-summary)

[![文档构建](https://github.com/Wxyzi/zhiyiguochuan/actions/workflows/docs.yml/badge.svg)](https://github.com/Wxyzi/zhiyiguochuan/actions/workflows/docs.yml)
[![文档许可: CC BY 4.0](https://img.shields.io/badge/docs-CC%20BY%204.0-lightgrey.svg)](LICENSE)
[![代码许可: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)

从一段提示词或行业模板开始，编写并导出 **Word、Markdown、PDF 或 DITA** 手册。默认免费编辑，无需账号或密钥。也可直接在网页接入自己的模型，分析提示词、撰写技术文档和中英互译。

**无需安装的 AI 接入**：[打开工坊](https://wxyzi.github.io/zhiyiguochuan/studio/) →「AI 助手」→ 填写 HTTPS 接口、模型 ID 和临时令牌 → 核对接收域名 →「启用网页直连」→「测试连接」。需要服务商允许浏览器跨域访问。请使用可撤销、限额的短期令牌，不要输入长期密钥。

| 选择 | 使用方式 | 模型调用 |
| --- | --- | --- |
| [网页版](https://wxyzi.github.io/zhiyiguochuan/studio/) | 浏览器打开即可，无需下载和 Python | 默认关闭 AI。可选网页直连，服务商须支持 CORS，按次确认，可能收费 |
| [免费离线版](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio.zip) | 解压后打开 `index.html` | 不调用模型。支持规则提取、八份双语模板、独立编辑和全部导出 |
| [AI 本机版](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio-ai.zip) | 解压后运行 `python studio_ai.py --open`，点击「AI 助手」 | 自选 Chat Completions 兼容接口，按次确认发送，服务商可能收费 |

接口不支持跨域时可选本机版。从仓库启动本机版请运行 `python scripts/studio_ai.py --open`（Python 3.10+，无第三方依赖）。**不要把密钥写入仓库、公开文档、提示词或 Issue。** [配置示例、数据范围与常见错误](AI_GUIDE.md)

[![智能体文档工坊：中英双语模式下编辑译文审校助手的英文手册](.github/assets/studio-bilingual-preview.png)](https://wxyzi.github.io/zhiyiguochuan/studio/)

## 做出第一份手册

1. [浏览社区模板库](https://wxyzi.github.io/zhiyiguochuan/studio/#templates)，选择一个案例或空白文档。也可从「导入提示词」开始。离线使用请先解压整个 ZIP，再打开其中的 `index.html`。仓库本地副本可以直接打开 `studio/index.html`。
2. 在顶栏选**中文、English 或中英双语**。双语模式下用「当前编辑」切换，分别填写基本信息、快速开始、输入输出和问题处理。切换语言不会自动发起请求。配置 AI 后可在「AI 助手 → 翻译手册」生成另一种语言的初稿。改写后请检查两套手册的数字、步骤和限制是否一致。
3. 点击编辑区下方的「待补充」跳到缺项；写完后把手册交给一位没用过这个智能体的人，看看他能否独立完成任务。
4. 在「导出文档」选择交付格式。手机上用「编辑 / 预览」切换视图。

| 需要交给谁 | 选择 | 得到什么 |
| --- | --- | --- |
| 需要继续审阅或排版的同事 | Word 文档 | 可编辑的 A4 `.docx`，有分级标题、示例区和页码。双语时英文另起一页 |
| 同学、用户或导师 | 打印 / 另存为 PDF | 浏览器打印窗口中的使用手册，不含表单和工具栏 |
| GitHub 或 Obsidian 用户 | Markdown 文档 | 一份可继续编辑的 `.md` 文件，也可直接复制 Markdown |
| 技术写作者 | DITA 工程 | 解压后用 Oxygen 打开 `agent.ditamap`。双语工程包含中英文子地图，可单独发布 |
| 以后继续填写的自己 | 备份草稿 | 用上传图标导入 JSON。新版备份保留两套字段和语言选择，旧版会作为中文草稿打开 |

**草稿与隐私**：不使用 AI 时，工坊不会上传编辑内容。开启 AI 后按需发送经你确认的材料。网页直连令牌不写入草稿或浏览器存储，断开、刷新或闲置 15 分钟后需重新配置。网页版与本机版不共享草稿；切换前请备份 JSON，在新页面用上传图标导入。

“填写完整”只表示字段齐全，不会核实智能体的功能。缺项导出时标为“待补充”；没有验证依据时，“已验证”会按“待验证”导出。

## 从提示词生成初稿

**AI 模式**：在网页或本机配置后，先「分析提示词」核对目标、限制和缺失信息，再「据此撰写」。也可以直接基于当前正文撰写。生成和翻译都先预览，可选择只补空白或替换目标语言，并重置为待验证。下一步编辑前可撤销。详细步骤见[接入指南](AI_GUIDE.md)。

**免费模式**：

在[工坊](https://wxyzi.github.io/zhiyiguochuan/studio/)选择「导入提示词」，粘贴已脱敏的扣子「人设与回复逻辑」或选择 UTF-8 的 TXT、Markdown 文件。选择提示词使用的语言，核对提取预览，再点「使用初稿」。也可以先试「载入示例」。

```text
角色：你是科技新闻审校助手。
任务：检查数字和信息来源是否与原文一致。
输入：中文原稿和英文译稿。
工作流程：
1. 标出原稿中的数字和限定词。
2. 对照译文，列出差异及建议。
输出：问题清单与建议修改稿。
限制：不查证外部事实，不替代编辑复核。
```

本地规则提取常见中英标题、编号步骤和部分自然语言描述，不运行提示词或调用模型。输入上限 32,000 个字符，每个字段最多 8,000 个字符。初稿为**待验证**，未提供的入口、真实示例和测试记录需要另行补充。提示词中的文字可能进入手册，导入前请先移除敏感信息。使用初稿将替换整个项目，不会与另一语言的旧稿合并。

## 社区模板库

| 翻译与学习 | 工作与服务 |
| --- | --- |
| [科技新闻译文审校](https://wxyzi.github.io/zhiyiguochuan/studio/?template=translation-review) | [会议纪要](https://wxyzi.github.io/zhiyiguochuan/studio/?template=meeting-notes) |
| [课程答疑](https://wxyzi.github.io/zhiyiguochuan/studio/?template=course-qa) | [电商客服](https://wxyzi.github.io/zhiyiguochuan/studio/?template=store-support) |
| [科研阅读](https://wxyzi.github.io/zhiyiguochuan/studio/?template=research-reader) | [软件缺陷报告](https://wxyzi.github.io/zhiyiguochuan/studio/?template=bug-report) |
| [博物馆导览](https://wxyzi.github.io/zhiyiguochuan/studio/?template=museum-guide) | [图书馆咨询](https://wxyzi.github.io/zhiyiguochuan/studio/?template=library-help) |

按行业或关键词筛选模板，可单独下载双语 JSON。链接图标只分享已公开模板，不包含你的修改。[投稿须知](templates/community/README.md) · [提交模板或新场景](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=template_submission.yml)。投稿在 GitHub 公开，由维护者审核后收录。

## 这个仓库能帮你做什么

| 你想要的 | 仓库里现成的东西 |
| --- | --- |
| 从浏览器生成一份自己的使用手册 | [文档工坊](https://wxyzi.github.io/zhiyiguochuan/studio/)：实时预览、缺项定位、草稿备份和多格式导出 |
| 看一份完整的智能体技术文档长什么样 | 智译国传主文档：概念 → 任务 → 参考，共 26 篇主题 |
| 学会自己写 | 写作教程、章节模板、改写对照、试读方法、版本维护方法 |
| 直接开写 | `templates/agent-docs/` 四篇空白模板，复制即可用 |
| 对照参考答案 | “译文审校助手”完整案例，附功能事实表 |
| 自动发布成网站和 PDF | GitHub Actions + Pages 工作流、本地一键预览脚本 |

## 我应该从哪里开始

本项目源自“智译国传”中文科技新闻汉译英智能体的 [DITA 技术文档](https://wxyzi.github.io/zhiyiguochuan/)（[下载原手册 PDF](https://wxyzi.github.io/zhiyiguochuan/pdf/zhiya-guochuan-agent.pdf)）。文档工坊也适用于其他平台的智能体。编写文档不会修改扣子中的提示词、知识库或模型设置。

| 你的目标 | 阅读入口 |
| --- | --- |
| 使用“智译国传”完成一次翻译 | [快速开始](topics/t-quick-start.dita) |
| 学习为自己的智能体写文档 | [从零编写智能体技术文档](topics/t-write-agent-documentation.dita) |
| 查看各章节写什么、如何证明功能 | [智能体文档结构与填写模板](topics/r-agent-documentation-template.dita) |
| 直接创建自己的 DITA 文档集 | [最小示例地图](templates/agent-docs/agent.ditamap) |
| 对照已经写好的完整案例学习 | [科技新闻译文审校助手](examples/review-assistant/README.md) · [在线阅读](https://wxyzi.github.io/zhiyiguochuan/examples/review-assistant/) |
| 把案例迁移到自己的智能体 | [案例改写步骤](topics/t-adapt-documentation-example.dita) |
| 把“精准”“智能”等空话改成可核对的描述 | [常见写法改写对照](topics/r-writing-before-after.dita) · [在线阅读](https://wxyzi.github.io/zhiyiguochuan/topics/r-writing-before-after.html) |
| 请同学试读，检验文档能否独立使用 | [组织新用户试读](topics/t-run-reader-test.dita) · [在线阅读](https://wxyzi.github.io/zhiyiguochuan/topics/t-run-reader-test.html) |
| 改了提示词或模型后更新文档、写版本说明 | [更新后的文档维护](topics/t-maintain-docs-after-updates.dita) · [在线阅读](https://wxyzi.github.io/zhiyiguochuan/topics/t-maintain-docs-after-updates.html) |
| 解答提示词、模型、知识库与文档的区别 | [写作常见问答](topics/r-authoring-faq.dita) |
| 在 Oxygen 中修改并检查文档 | [编辑、验证和发布](topics/t-author-and-validate-in-oxygen.dita) |
| 把修改同步到 GitHub 和 Pages | [同步与发布步骤](topics/t-sync-github-pages.dita) |

GitHub 上的 `.dita` 文件是 XML 源文件，排版后的阅读版本请从上方“在线阅读”进入。

## 建议学习路线

- **第一次接触智能体文档**：写作教程 → 完整案例 → 四篇空白模板 → 改写对照自查 → 新用户试读。
- **已有自己的智能体**：整理配置与运行依据 → 对照章节模板填写 → 按案例改写步骤补充示例与问题处理。
- **智能体已经上线**：每次改配置后按“更新后的文档维护”修订主题并写版本说明。
- **维护现有仓库**：运行源文件检查 → 本地预览 → 提交推送 → 核对 Actions 与 Pages。

## 完整案例：从功能事实表到四篇主题

新增的 [review-assistant](examples/review-assistant/) 演示“科技新闻译文审校助手”的文档写法：

1. [功能事实表](examples/review-assistant/agent-spec.md)记录任务、输入输出、材料依据和待确认配置。
2. [概述](examples/review-assistant/topics/c-overview.dita)交代目标用户、功能约定和范围。
3. [快速开始](examples/review-assistant/topics/t-quick-start.dita)说明用户动作与可观察结果。
4. [输入输出](examples/review-assistant/topics/r-input-output.dita)给出自拟双语材料、问题表和参考修订。
5. [问题处理](examples/review-assistant/topics/r-troubleshooting.dita)说明现象、原因、动作和恢复检查。

案例中“约20%”“团队表示”“实验室测试阶段”的处理，展示如何把抽象翻译规则变成检查点。**它是完整文档示范，没有部署智能体，也没有生成模型评测结果。**

## 如何为自己的智能体写文档

[![写作教程：左侧为目录，右侧为从零编写技术文档的步骤](.github/assets/site-preview.png)](https://wxyzi.github.io/zhiyiguochuan/topics/t-write-agent-documentation.html)

1. **整理事实**：记录名称、读者、任务、入口、实际功能和限制。用平台配置与运行记录核对；未验证的功能标为“待验证”。
2. **先写一次成功操作**：从准备输入、提交请求、查看结果写到保存成果。每步写明操作和可观察结果。
3. **拆分内容**：概念说明用 `concept`，操作步骤用 `task`，参数、格式和问题列表用 `reference`。每篇解决一个问题。
4. **补齐技术信息**：为提示词、知识库、模型和工具记录版本、用途及使用条件。知识库命中要有对应运行记录，挂载知识文件不等于模型训练。
5. **加入示例和问题处理**：标明真实材料来源或“教学示例”，说明预期结构、人工复核点以及输出不符时的处理方法。
6. **验证并维护**：让新用户照文档操作，修复遗漏；在 Oxygen 验证地图，预览网页和 PDF，再提交和发布。

建议先完成“概述、快速开始、输入输出、常见问题”四篇，再按实际需要扩展。完整步骤见[写作教程](topics/t-write-agent-documentation.dita)。

## 复用最小模板

`templates/agent-docs/` 包含四篇带填写提示的主题和一张地图，不依赖本项目的产品变量。

1. 将 `templates/agent-docs/` 整个文件夹复制到自己的新项目目录。
2. 在 Oxygen 中打开复制后根目录的 `agent.ditamap`，选择在 **DITA Maps Manager** 中管理。
3. 按 `topics/` 中的 `[填写...]` 提示补充实际内容，更新产品名、版本和示例。
4. 验证地图并生成 HTML5 或 PDF。

模板不会自动为新项目配置 Pages。本仓库的发布入口仍是 `maps/zhiya-guochuan-agent.ditamap`。

## 文件结构

```text
zhiya-guochuan-agent-doc/
  studio/                          # 可直接离线打开的文档工坊
    index.html                     # 工作台入口
    examples.js                    # 从 templates/community/ 生成的离线目录
    prompt.js                      # 本地提取中英文提示词字段
    word.js                        # 可编辑的 A4 Word 手册
    document.js                    # 章节字段、缺项检查与导出逻辑
    studio.js                      # 表单、预览和草稿恢复
    vendor/                        # 本地图标、ZIP 和 Word 库，附第三方许可
  maps/
    zhiya-guochuan-agent.ditamap   # 主地图，组织阅读顺序、发布结构和关系表
    keys.ditamap                    # key 定义，统一管理产品名、平台名、输出部分名等变量
  topics/
    c-overview.dita                 # 智能体概述（含架构图）
    c-audience-and-scenarios.dita   # 目标用户和使用场景
    c-agent-persona-and-principles.dita  # 智能体定位与工作原则
    c-workflow-model.dita           # 六步工作流模型（含工作流图）
    c-documentation-model.dita      # 维护者说明：DITA 文档开发模型
    t-quick-start.dita              # 快速开始
    t-configure-profile.dita        # 配置翻译任务参数
    t-run-translation-workflow.dita # 运行翻译工作流
    t-review-and-export.dita        # 审校和导出结果
    t-author-and-validate-in-oxygen.dita  # 维护者说明：在 Oxygen 中编辑、验证和发布
    t-write-agent-documentation.dita     # 从零为自己的智能体写文档
    r-agent-documentation-template.dita  # 章节结构和填写模板
    r-writing-before-after.dita          # 常见写法改写前后对照
    t-run-reader-test.dita               # 组织新用户试读并修订
    t-maintain-docs-after-updates.dita   # 配置更新后的文档维护与版本说明
    t-sync-github-pages.dita             # 本地编辑后的同步与发布
    r-input-output-formats.dita     # 输入和输出格式
    r-configuration-reference.dita  # 配置项参考
    r-error-messages.dita           # 常见问题和处理方法
    r-response-format-and-rules.dita # 回复格式与质量规则（含输出结构图）
    r-style-guide.dita              # 写作风格规范
    r-quality-checklist.dita        # 文档发布前质量检查清单
    r-glossary.dita                 # 术语表
    common-reuse.dita               # 公共复用内容（conref 源，resource-only）
    images/
      agent-architecture.svg        # 智能体架构图
      workflow-six-steps.svg        # 六步工作流图
      output-five-parts.svg         # 五部分输出结构图
  styles/
    site.css                        # 网页版样式：顶栏、侧边目录、表格与提示框
    zh-cn-pdf.css                   # PDF Chemistry 中文字体定制
  templates/agent-docs/              # 可独立复制的最小 DITA 文档集
  examples/review-assistant/         # 已填写内容的教学案例及功能事实表
  scripts/build_docs.ps1             # Windows 本地预览，支持可选 PDF
  scripts/check_docs.py              # XML、元数据、ID 和本地引用快速检查
  scripts/prepare_site.py            # 整理链接，加入顶栏、侧边目录和样式，并检查站点本地引用
  tests/                            # 文档检查与网页链接处理的回归测试
  CONTRIBUTING.md                   # 贡献流程与验证要求
  CHANGELOG.md                      # 按日期记录内容变化
  ditaval/customer-release.ditaval   # 对外构建过滤规则
  .github/workflows/docs.yml         # 自动构建 HTML5/PDF 并部署 Pages
```

## 信息架构

本文档采用 DITA 三类型划分：

- **concept**（概念型）：说明「是什么」和「为什么」。
- **task**（任务型）：说明「怎么做」，按用户目标组织步骤。
- **reference**（参考型）：提供可查询的规则、表格、参数和清单。

主地图通过 `topichead` 分章节、`collection-type="sequence"` 标记有序任务流、`reltable` 建立「概念 ↔ 任务 ↔ 参考」三向关联，并在 WebHelp 中自动生成「相关主题」链接。`维护者说明` 章节面向文档维护者，用于说明 DITA 模型、Oxygen 编辑、验证和发布流程，不属于智能体终端用户的操作路径。

## 复用机制

- **conref（内容引用）**：`common-reuse.dita` 存放公共警告和规则段落（人工审校、事实核查、限定语保留、标题克制等），各 topic 通过 `conref` 引用，单源维护、改一处多处更新。
- **keyref（变量引用）**：`keys.ditamap` 定义产品名、平台名、输出部分名等 key，修改 key 定义即可全局生效，避免散落在各 topic 的硬编码变量。
- **conkeyref（基于 key 的内容引用）**：通过 key 和片段 id 定位复用文本。修改 key 影响文档引用，不会切换智能体实际运行模式。

## 在 Oxygen XML Editor 28.1 中打开

1. 在 Oxygen 中打开 `maps/zhiya-guochuan-agent.ditamap`，选择在 **DITA Maps Manager** 中打开。
2. 在地图树中双击需要修改的主题并保存；新增主题后要把引用加入地图。
3. 使用 `Validate and Check for Completeness` 检查完整性，修复无效 XML、断链和缺失资源。
4. 使用 `Configure Transformation Scenario(s)` 选择 HTML5、WebHelp 或 PDF 发布场景，再执行转换。WebHelp 和 Chemistry PDF 需要相应 Oxygen 组件。

本项目以 Oxygen 28.1 为写作环境，本机另使用 Oxygen 27 自带的 DITA-OT 验证。独立版、Eclipse 插件版和不同界面的菜单可能不同。创建主题与地图的官方说明见 [Oxygen 28.1 DITA 入门](https://www.oxygenxml.com/doc/versions/28.1/ug-editor/topics/eppo-first-dita-topic.html)。

中文界面中，重点查找以下功能名称：

- `DITA Maps Manager`：DITA 映射管理器。
- `Validate and Check for Completeness`：验证并检查完整性。
- `Configure Transformation Scenario(s)`：配置转换场景。
- `Apply Transformation Scenario(s)`：应用转换场景。

## 推荐编辑流程

1. 从 `maps/zhiya-guochuan-agent.ditamap` 打开整个文档集。
2. 先检查概念类 topic，确认产品定位、受众和工作流是否准确。
3. 再检查 task topic，确认步骤能否从快速开始走到配置、运行、审校和导出。
4. 最后检查 reference topic，确认格式、配置项、问题、回复规则和术语是否完整。
5. 如需维护 DITA 源文件，再检查 `维护者说明` 章节中的文档模型、Oxygen 操作和发布前质量清单。
6. 在发布前运行 `Validate and Check for Completeness`。
7. 发布 PDF 或 WebHelp 后，按照 `r-quality-checklist.dita` 逐项检查输出效果。

## 修改后同步到 GitHub 和 Pages

先保存并验证，在 PowerShell 中进入本地仓库：

```powershell
cd "C:\Users\Administrator\Desktop\codex project\zhiya-guochuan-agent-doc"
git status
git diff
```

按实际修改选择文件，以下示例提交地图和主题：

```powershell
git add -- maps topics
git diff --cached
git commit -m "docs: update agent documentation"
git push origin main
```

修改 README、模板、样式或工作流时，把相应路径加入 `git add --`。本地 `build/` 和生成的 PDF 不需要提交。如果提示远程有新提交，先 `git fetch origin` 并查看分支状态，保留本地修改并处理差异后再推送；不要强制覆盖远程历史。

推送后，打开 [Actions](https://github.com/Wxyzi/zhiyiguochuan/actions)，确认**对应新提交**的构建和部署成功，再查看[在线文档](https://wxyzi.github.io/zhiyiguochuan/)。页面未更新时按 `Ctrl + F5` 刷新。保存、提交、推送和在线发布是四个不同状态。完整排查见[同步与发布步骤](topics/t-sync-github-pages.dita)。

## GitHub Actions CI/CD

本仓库配置了 `.github/workflows/docs.yml`，用于实现 Docs-as-Code 流程：

- **CI**：检查文档源文件并运行 Python 与 Node.js 测试。用 Chrome 离线编辑文档，下载真实 ZIP，解压后用 DITA-OT 严格模式构建，并检查网页链接。
- **构建**：使用 DITA-OT 4.2.4 生成主文档 HTML5 和中文 PDF，检查 PDF 字体及中文文本；构建产物 `zhiya-guochuan-agent-site` 保留 30 天。
- **CD**：主分支的推送或手动运行会部署 Pages；拉取请求只构建，不发布。

云端使用开源 DITA-OT HTML5 和 PDF/FOP 转换。本地精排 PDF 使用 Oxygen PDF Chemistry，两者排版可能不同。线上 PDF 入口是 `pdf/zhiya-guochuan-agent.pdf`。

对外构建应用 `ditaval/customer-release.ditaval`，排除 `audience="internal"` 内容。过滤只控制生成结果；公开仓库中的源文件仍可阅读。

## 本地预览与快速检查

Python 3.10 或更新版本即可运行以下检查，无需安装额外 Python 库：

```powershell
python scripts/check_docs.py
python -m unittest discover -s tests -v
```

源文件检查会发现 XML 格式错误、缺失标题或摘要、重复 ID、本地文件和片段断链。它不执行完整 DITA DTD 校验、key 解析或网络检查；发布前仍需 Oxygen 或 DITA-OT 构建。

在 Windows PowerShell 中使用现有 Oxygen/DITA-OT 一次构建主文档和完整案例：

```powershell
.\scripts\build_docs.ps1
```

默认结果为 `build/local-site/index.html`，可以直接用浏览器打开。只生成 HTML 时不会插入失效的 PDF 链接。需要 Oxygen Chemistry PDF 时：

```powershell
.\scripts\build_docs.ps1 -Pdf
```

自动定位失败时传入实际安装路径：

```powershell
.\scripts\build_docs.ps1 -DitaPath "C:\Program Files\Oxygen XML Editor 27\frameworks\dita\DITA-OT\bin\dita.bat"
```

`-OutputDirectory` 可改为 `build/` 内的其他目录。完整案例也可独立在 Oxygen 打开 `examples/review-assistant/agent.ditamap` 发布。脚本不会安装 Oxygen、Java 或 DITA-OT，也不会调用翻译模型。

## 命令行验证与发布

如果需要在 Oxygen 外部复现验证和发布流程，可以使用 Oxygen 自带的 Java 与 DITA-OT：

```powershell
$oxygenDir = 'C:\Program Files\Oxygen XML Editor 27'  # 改为实际安装目录
$env:JAVA_HOME = Join-Path $oxygenDir 'jre'
$env:PATH="$env:JAVA_HOME\bin;$env:PATH"
$dita = Join-Path $oxygenDir 'frameworks\dita\DITA-OT\bin\dita.bat'
& $dita validate -i 'maps\zhiya-guochuan-agent.ditamap' --outer.control=quiet
```

生成 PDF 时建议增加 `outer.control=quiet` 参数。当前主 map 位于 `maps` 目录，topic 位于同级 `topics` 目录，DITA-OT 会把这些 topic 识别为输入 map 目录之外的资源；该参数用于避免重复显示不影响发布结果的目录范围提示。

为了避免不同 Oxygen 版本对相对路径的解析差异，`--args.css` 使用原生绝对文件路径，不使用 `file:/` URI。沿用上方 `$dita` 变量，在仓库根目录执行：

```powershell
& $dita -i 'maps\zhiya-guochuan-agent.ditamap' -f pdf-css-html5 -o 'build\pdf-css-html5' --args.output.base='zhiya-guochuan-agent' --args.css="$PWD\styles\zh-cn-pdf.css" --filter='ditaval\customer-release.ditaval' --outer.control=quiet
```

> 注：上述命令需在 `zhiya-guochuan-agent-doc` 目录下运行，并按实际 Oxygen 安装路径调整。发布产物位于 `build/pdf-css-html5/zhiya-guochuan-agent.pdf`。

## 参与和维护

改进前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。可以反馈错字、断链、操作问题，补充新案例或提交修订；[Issues](https://github.com/Wxyzi/zhiyiguochuan/issues/new/choose) 提供相应模板。

近期变更见 [CHANGELOG.md](CHANGELOG.md)。当前重点是让教程、模板和完整案例能够独立阅读、复制与构建，并保持功能描述有依据。

## 许可

- **文档内容**（`maps/`、`topics/`、`templates/`、`examples/` 等）采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)：可以复制、改写、商用，需署名并注明修改。
- **原创代码与配置**（含 `studio/`）采用 MIT 许可证。工坊示例文字沿用 CC BY 4.0；图标和压缩库见[第三方许可](studio/vendor/NOTICE.txt)。

详见 [LICENSE](LICENSE)。使用示例改写时可注明：“改编自 Wxyzi 的[智译国传智能体技术文档](https://github.com/Wxyzi/zhiyiguochuan)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），已替换示例和操作步骤。”

## English summary

**[Open Agent Docs Studio](https://wxyzi.github.io/zhiyiguochuan/studio/)** or [download the offline ZIP](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio.zip), extract it and open `index.html`. Choose **English** for an English manual. Start from a [bilingual template](https://wxyzi.github.io/zhiyiguochuan/studio/#templates), a plain-text or Markdown prompt, or a blank document. Export Word, Markdown, DITA or print to PDF.

AI is off by default. On Pages, open **AI 助手** to connect directly to a CORS-enabled HTTPS Chat Completions endpoint. Use a short-lived, scoped token approved for browser use, never a long-lived secret. No Python or installation required. If your provider does not allow CORS, extract the [AI desktop ZIP](https://wxyzi.github.io/zhiyiguochuan/agent-docs-studio-ai.zip) and run `python studio_ai.py --open` (Python 3.10+). Provider fees may apply.

This repository is the DITA source for the user documentation of **Zhiyi Guochuan**, a Coze-based agent that translates Chinese science and technology news into English. It also works as a **hands-on kit for documenting your own AI agent**:

- a complete concept / task / reference documentation set ([read online](https://wxyzi.github.io/zhiyiguochuan/));
- tutorials on writing agent docs, before-and-after rewriting patterns, reader testing, and keeping docs in step with prompt or model changes;
- a copy-ready starter template (`templates/agent-docs/`) and a fully worked example (`examples/review-assistant/`);
- a GitHub Actions pipeline that validates the sources, builds HTML5 and a Chinese PDF with DITA-OT, and deploys to GitHub Pages.

The content is written in Simplified Chinese. Run `python scripts/check_docs.py` and `python -m unittest discover -s tests` for quick checks, or `scripts/build_docs.ps1` for a local preview with Oxygen's DITA-OT.
