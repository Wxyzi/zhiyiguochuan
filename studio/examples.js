// All examples are illustrative. They are not execution records.
const examples = [
  {
    icon: "languages",
    title: "译文审校",
    data: {
      name: "科技新闻译文审校助手",
      version: "1.0",
      summary: "对照中文科技新闻和英文译稿，找出数字、信息来源和研发阶段的偏差，给出可供编辑复核的修改建议。",
      audience: "科技新闻编辑、译者及翻译专业学生",
      entry: "在翻译工作区选择「译文审校」，新建对话。",
      limits: "只核对所提供的原文和译文，不查证外部事实。修改稿须经编辑确认后再发布。",
      status: "教学示例",
      evidence: "自拟中英对照片段，未接入实际模型。",
      prerequisites: "准备同一则新闻的中文原文和英文译稿，保留数字、引语及上下文。",
      steps: "将原文和译稿分别标为「中文」和「英文」。\n提交两段文本，要求逐项对照数字、归因和研发阶段。\n对照原文复核每项建议，保存采纳后的译稿。",
      success: "能逐项定位差异，修订后保留原文中的约数、发言主体和测试阶段。",
      input: "同一新闻的中文原文和英文译稿，缺少任一项时先补齐材料。",
      output: "问题清单（原文、译文、差异、建议），随后给出参考修订稿。",
      sampleIn: "中文：某研究团队表示，一款电池样机的测试续航时间提高约20%，目前仍处于实验室测试阶段。\n英文：Researchers have confirmed that a new battery increases endurance by 20 percent and is ready for commercial use.",
      sampleOut: "数字：20 percent 漏译了“约”。\n归因：confirmed 强化了“表示”。\n阶段：原文未说已经可以商用。\n参考修订：A research team said that a battery prototype achieved an approximately 20 percent increase in endurance during testing. It is still undergoing laboratory tests.",
      symptom: "结果只有润色后的英文，没有指出事实偏差。",
      reason: "两段文本未区分语言，或请求只提到了润色。",
      fix: "标明中英文段落，并要求先逐项对照原文，再提供修订稿。",
      verify: "确认约数、信息来源和测试阶段分别有对应的核对结果。"
    }
  },
  {
    icon: "clipboard-list",
    title: "会议纪要",
    data: {
      name: "会议纪要助手",
      version: "1.0",
      summary: "把会议记录整理成已作决定、待办事项和未决问题，便于团队会后逐条确认。",
      audience: "项目负责人和会议记录员",
      entry: "打开团队工作台，进入「会议纪要」对话。",
      limits: "不录音、不自动发送通知。未明确的负责人和期限标为“待确认”。",
      status: "教学示例",
      evidence: "虚构的例会记录，仅用于演示。",
      prerequisites: "准备已获准使用且去除敏感信息的会议文字稿。",
      steps: "输入会议主题和文字稿。\n要求区分决定、待办和未决事项。\n与参会人核对负责人和期限后，保存纪要。",
      success: "每条待办都能追溯到原记录，未决问题没有被误写成决定。",
      input: "会议主题及带发言人标记的纯文本记录。",
      output: "决定、待办（事项、负责人、期限）、未决问题。",
      sampleIn: "选题会：决定保留现有栏目。小林周五前发来样稿。下次会议时间还未定。",
      sampleOut: "决定：保留现有栏目。\n待办：发送样稿｜小林｜周五前。\n未决：下次会议时间。",
      symptom: "纪要里多出具体日期。",
      reason: "记录中只出现了相对时间，缺少会议日期。",
      fix: "保留“周五前”等原始表达，并向参会人确认具体日期。",
      verify: "每个具体日期都有原文或参会人确认记录。"
    }
  },
  {
    icon: "graduation-cap",
    title: "课程答疑",
    data: {
      name: "课程答疑助手",
      version: "1.0",
      summary: "依据课程材料回答学生的问题，并指出可以回到教材核对的位置。",
      audience: "选课学生和助教",
      entry: "进入课程主页，在「答疑」中发起提问。",
      limits: "不代写作业。材料没有答案时说明缺少的依据，不虚构页码或课程要求。",
      status: "教学示例",
      evidence: "自拟课程大纲片段，未连接教学平台。",
      prerequisites: "准备课程名称、最新大纲中与问题相关的段落和章节号。",
      steps: "粘贴章节号与大纲原文。\n提出一个具体问题并要求标明依据。\n回到对应章节核对答案，记录仍需向助教确认的内容。",
      success: "答案可定位到提供的章节，未说明的要求保留为待确认。",
      input: "带章节号的课程材料和一个问题。",
      output: "简答、依据、待确认事项。",
      sampleIn: "大纲第 3 节：期末项目以小组形式提交。\n问题：可以组队吗？每组几人？",
      sampleOut: "简答：以小组形式提交。\n依据：大纲第 3 节。\n待确认：每组人数未说明，请咨询助教。",
      symptom: "答案提到了材料中不存在的规则。",
      reason: "提问缺少相关章节或混入了其他课程的材料。",
      fix: "新建对话，只提供本门课程的最新大纲片段并重新提问。",
      verify: "逐句核对引用，材料未说明的规则均标为待确认。"
    }
  }
];

if (typeof module !== "undefined") module.exports = examples;
