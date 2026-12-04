# 完整示例：科技新闻译文审校助手

这是一套已经填写内容的 DITA 教学案例，用来演示如何把智能体的功能约定写成用户可操作的文档。这里没有部署在线智能体，也没有调用模型进行效果评测。中文句子、英文待审稿和参考修订均为编写者自拟。

先看 [功能事实表](agent-spec.md)，再在 Oxygen 的 DITA Maps Manager 中打开 [agent.ditamap](agent.ditamap)。

| 文件 | 写作重点 |
| --- | --- |
| `agent-spec.md` | 区分设计要求、已确认材料、未验证的运行配置 |
| `topics/c-overview.dita` | 说明为谁服务、任务范围、使用边界 |
| `topics/t-quick-start.dita` | 组织前提、操作、预期结果和后续审校 |
| `topics/r-input-output.dita` | 给出完整输入、参考修订和问题表 |
| `topics/r-troubleshooting.dita` | 用现象、原因、动作和恢复检查解释问题 |

## 本地生成示例网页

使用已安装的 DITA-OT，在本文件夹执行：

```powershell
dita -i agent.ditamap -f html5 -o build/html5
```

如果 `dita` 未加入 PATH，可以在 Oxygen 中使用 HTML5 转换场景，或指定 DITA-OT 可执行文件的完整路径。生成后打开 `build/html5/index.html`。

本项目的 CI 会独立构建此地图并检查网页链接。正式网站提供[示例阅读入口](https://wxyzi.github.io/zhiyiguochuan/examples/review-assistant/)。源文件构建成功只证明文档可以发布，不证明示例智能体已实现或通过测试。

## 如何改成自己的案例

1. 复制整个 `review-assistant` 文件夹到自己的项目。
2. 修改事实表，补充实际平台、模型、提示词版本和验证记录。
3. 替换产品名称、输入输出示例和访问前提。
4. 让新用户照任务主题操作，把实际遇到的问题补到参考主题。
5. 验证地图并检查生成页面，保留适用版本和修订日期。

空白起步模板位于 [templates/agent-docs](../../templates/agent-docs/)，迁移步骤见[复用案例教程](../../topics/t-adapt-documentation-example.dita)。
