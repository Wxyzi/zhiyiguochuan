// Build an editable A4 document from the same model as the live preview.
function exportWord(manuals) {
  const { Document, Packer, Paragraph, TextRun, Footer, PageNumber, AlignmentType, HeadingLevel } = WordLib;
  const accent = "067569";
  const font = { ascii: "Calibri", hAnsi: "Calibri", eastAsia: "Microsoft YaHei" };
  const contents = [];
  function paragraph(text, style = {}, run = {}) {
    const children = text.split("\n").map((line, index) =>
      new TextRun({ text: line, font, ...run, break: index ? 1 : undefined }));
    contents.push(new Paragraph({ children, style: style.heading ? undefined : "Normal", ...style }));
  }
  manuals.forEach((doc, i) => {
    paragraph(doc.manual + "   |   " + AgentDocs.metaLine(doc),
      {pageBreakBefore: i > 0, keepNext: true}, {color: accent, size: 19, bold: true});
    paragraph(doc.name, {heading: HeadingLevel.TITLE, keepNext: true},
      {bold: true, size: 40, color: "163936"});
    paragraph(doc.summary, {}, {size: 23, color: "465D62"});
    doc.chapters.forEach((chapter, index) => {
      paragraph("0" + (index + 1) + "   " + chapter.title, {
        heading: HeadingLevel.HEADING_1, keepNext: true, spacing: {before: 280, after: 80}
      }, {size: 30, color: accent, bold: true});
      for (const item of chapter.items) {
        paragraph(item.label, {
          heading: HeadingLevel.HEADING_2, keepNext: true, spacing: {before: 140, after: 50}
        }, {size: 22, color: "163936", bold: true});
        if (item.lines) {
          item.lines.forEach((line, n) => paragraph((n + 1) + ".  " + line,
            {indent: {left: 360, hanging: 360}}));
        } else if (item.sample) {
          paragraph(item.text, {shading: {fill: "F0F6F5"}, indent: {left: 150, right: 150}}, {size: 20});
        } else paragraph(item.text);
      }
    });
  });

  const footer = new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [new TextRun({children: [PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES],
        font, size: 18, color: "576D70"})]
    })]
  });
  return Packer.toBlob(new Document({
    title: manuals.map(m => m.name).join(" / "),
    creator: "Agent Docs Studio",
    styles: {
      paragraphStyles: [{id: "Normal", name: "Normal", quickFormat: true}],
      default: {document: {
        run: {font, size: 22, color: "26393F"},
        paragraph: {spacing: {line: 340, after: 100}, widowControl: true}
      }}
    },
    sections: [{
      properties: {page: {size: {width: 11906, height: 16838},
        margin: {top: 1100, bottom: 1100, left: 1220, right: 1220}}},
      footers: {default: footer}, children: contents
    }]
  }));
}
