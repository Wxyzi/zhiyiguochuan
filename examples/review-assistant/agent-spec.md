# 功能事实表：科技新闻译文审校助手

版本：教学设计 1.0。材料日期：2026-12-03。

| 项目 | 本案例的写作依据 |
| --- | --- |
| 用户 | 对照中文原文审校英文科技新闻的译者或编辑 |
| 输入 | 一段中文原文及对应英文待审稿 |
| 任务约定 | 检查数字、限定语、消息来源和研发阶段 |
| 预期输出 | 问题表、参考修订稿、人工复核提示 |
| 已确认材料 | 本目录的源文件、编写者自拟输入与参考答案 |
| 平台、模型、参数 | 尚未配置，部署者需要按实际情况填写 |
| 提示词、知识库、工具 | 尚未部署，本文档不作已实现声明 |
| 运行证据 | 无模型运行结果；示例表格为教学参考 |
| 验证范围 | XML、文件引用、DITA 构建及网页链接 |
| 使用边界 | 不核实新闻是否真实，不替代编辑对原文与权威资料的检查 |

## 自拟材料与检查点

中文原文：

> 某研究团队表示，一款电池样机的测试续航时间提高约20%，目前仍处于实验室测试阶段。

英文待审稿：

> Researchers have confirmed that a new battery increases endurance by 20 percent and is ready for commercial use.

| 检查点 | 文档需要解释的问题 |
| --- | --- |
| 数字限定 | `20 percent` 丢失“约” |
| 消息来源 | “团队表示”被加强为 `have confirmed` |
| 研发阶段 | 实验室样机被写成可商业使用 |
| 结果边界 | 参考修订应保留测试属性，不能补充电池型号或使用场景 |

编写者参考修订：

> A research team said that a battery prototype achieved an approximately 20 percent increase in endurance during testing. It is still undergoing laboratory tests.

这段修订用于说明信息保留要求，其他忠实、自然的表达也可接受。不能把它当作模型实际输出、唯一标准答案或性能提升的证据。
