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
