# 社区模板库

[在线浏览模板](https://wxyzi.github.io/zhiyiguochuan/studio/#templates) · [投稿或建议](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=template_submission.yml)

以下是项目提供的首批教学案例，均为自拟内容，不是实际部署或评测结果。选择下方链接会打开相应模板，不会直接覆盖浏览器中的草稿。

| 行业 | 打开模板 | 使用时重点核对 |
| --- | --- | --- |
| 翻译出版 | [译文审校](https://wxyzi.github.io/zhiyiguochuan/studio/?template=translation-review) | 约数、消息来源与测试阶段 |
| 办公协作 | [会议纪要](https://wxyzi.github.io/zhiyiguochuan/studio/?template=meeting-notes) | 决定和未决事项分开 |
| 教育教学 | [课程答疑](https://wxyzi.github.io/zhiyiguochuan/studio/?template=course-qa) | 能否回到课程材料核对 |
| 零售服务 | [电商客服](https://wxyzi.github.io/zhiyiguochuan/studio/?template=store-support) | 不承诺未知库存或时效 |
| 软件开发 | [缺陷报告](https://wxyzi.github.io/zhiyiguochuan/studio/?template=bug-report) | 复现步骤与预期、实际结果 |
| 文化服务 | [图书馆咨询](https://wxyzi.github.io/zhiyiguochuan/studio/?template=library-help) | 区域和开放时段一致 |
| 文化服务 | [博物馆导览](https://wxyzi.github.io/zhiyiguochuan/studio/?template=museum-guide) | 没有虚构确切年代 |
| 科研写作 | [科研阅读](https://wxyzi.github.io/zhiyiguochuan/studio/?template=research-reader) | 相关不等于因果 |

## 不写代码也能投稿

1. 在工坊选「中英双语」，从空白文档或已有模板开始。分别切换编辑中文和英文，以一组自拟材料贯穿输入、操作、预期结果和异常处理。
2. 两种语言的验证状态都选「教学示例」，注明材料来源。英文版应与中文版的数字、约束、否定和示例一致。
3. 选择「导出文档 → 备份草稿」。打开 JSON 检查两套文字，删除个人资料、内部信息和不适合公开的内容。**备份包含两种语言，即使编辑时仅显示一种。**
4. 在[公开投稿表单](https://github.com/Wxyzi/zhiyiguochuan/issues/new?template=template_submission.yml)里填写场景和署名，粘贴脱敏后的 JSON 或公开链接。没有完整模板也可以只建议场景。
5. 维护者检查材料来源、授权、双语一致性和可操作性，再通过 Pull Request 合入。工坊从已审核的静态目录加载模板，不显示未经审核的 Issue 内容。

## 以 Pull Request 投稿

参考 [01-translation-review.json](01-translation-review.json)。文件名使用两位顺序号和稳定的英文短名，例如 `09-event-brief.json`，短名是公开链接中的标识，发布后请勿随意更改。

| 字段 | 含义 |
| --- | --- |
| `schema`、`mode` | 使用工坊导出的 `zhiyiguochuan/agent-docs/2` 和 `both` |
| `title`、`category`、`author` | 模板简称、行业和公开署名，每项最多 48 字符 |
| `icon` | 已打包的图标名，可使用通用的 `file-text` 或 `book-open` |
| `zh`、`en` | 中英文两组完整字段。状态在两组数据中均存为 `教学示例`，英文显示时自动转换 |

在仓库根目录执行 `node scripts/build_gallery.cjs` 生成离线目录，再运行 `node scripts/build_gallery.cjs --check` 和 `node --test tests/studio.test.cjs`。浏览器检查方法见[贡献指南](../../CONTRIBUTING.md)。提交新 JSON 和生成的 `studio/examples.js`，不要改生成文件中的内容。
