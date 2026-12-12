// Keep the catalogue usable over file:// without fetching local JSON.
const fs = require("node:fs");
const path = require("node:path");
const D = require("../studio/document.js");
const source = path.resolve(__dirname, "../templates/community");
const target = path.resolve(__dirname, "../studio/examples.js");
const icons = new Set(["languages", "clipboard-list", "graduation-cap", "shopping-bag",
  "bug", "landmark", "microscope", "library", "file-text", "book-open"]);
const ids = new Set();
const entries = fs.readdirSync(source).filter(name => name.endsWith(".json")).sort().map(name => {
  const id = name.replace(/^\d+-/, "").slice(0, -5);
  const raw = fs.readFileSync(path.join(source, name), "utf8");
  const {title, author, category, icon} = JSON.parse(raw);
  const project = D.parseProject(raw);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || ids.has(id) ||
      [title, author, category].some(x => typeof x !== "string" || !x.trim() || x.length > 48) ||
      !icons.has(icon) || project.mode !== "both" || D.missing(project).length ||
      [project.zh, project.en].some(d => d.status !== "教学示例")) {
    throw Error("Invalid or incomplete bilingual template: " + name);
  }
  ids.add(id);
  return {id, file: name, title, author, category, icon, ...project};
});
if (!entries.length) throw Error("No templates found");
const output = "// Generated from templates/community by scripts/build_gallery.cjs.\n" +
  "const examples = " + JSON.stringify(entries, null, 2) + ";\n" +
  'if (typeof module !== "undefined") module.exports = examples;\n';
if (process.argv.includes("--check")) {
  if (fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n") !== output) {
    throw Error("Refresh the catalogue with node scripts/build_gallery.cjs");
  }
} else {
  fs.writeFileSync(target, output);
}
console.log(entries.length + " bilingual templates validated.");
