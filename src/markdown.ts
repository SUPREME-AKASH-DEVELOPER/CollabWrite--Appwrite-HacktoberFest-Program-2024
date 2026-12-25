/** Turns the page into Markdown for downloading. */
export type Node = { type?: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[]; content?: Node[] };
const WRAP: Record<string, [string, string]> = { bold: ["**", "**"], italic: ["*", "*"], strike: ["~~", "~~"], code: ["`", "`"], underline: ["<u>", "</u>"], highlight: ["<mark>", "</mark>"] };

function text(n: Node): string {
  if (n.type === "hardBreak") return "  \n"; if (n.type !== "text") return (n.content ?? []).map(text).join("");
  const marks = n.marks ?? [], code = marks.some((m) => m.type === "code"), [, a, mid, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.text ?? "")!; if (!mid) return n.text ?? "";
  let s = code ? mid : mid.replace(/([\\`*_[\]<>])/g, "\\$1");
  for (const m of [...marks].sort((x) => (x.type === "link" ? 1 : x.type === "code" ? -1 : 0))) s = m.type === "link" ? `[${s}](${m.attrs?.href})` : WRAP[m.type] ? WRAP[m.type][0] + s + WRAP[m.type][1] : s;
  return a + s + b;
}
const inset = (s: string, first: string, rest: string) => s.split("\n").map((l, i) => (i ? (l ? rest + l : l) : first + l)).join("\n");
function block(n: Node): string {
  const kids = n.content ?? [], join = (sep: string) => kids.map(block).join(sep);
  switch (n.type) {
    case "heading": return `${"#".repeat(Number(n.attrs?.level) || 1)} ${text(n)}`;
    case "blockquote": return join("\n\n").split("\n").map((l) => `> ${l}`.trimEnd()).join("\n");
    case "codeBlock": return `\`\`\`${n.attrs?.language ?? ""}\n${kids.map((k) => k.text ?? "").join("")}\n\`\`\``;
    case "horizontalRule": return "---";
    case "bulletList": return kids.map((k) => inset(block(k), "- ", "  ")).join("\n");
    case "orderedList": return kids.map((k, i) => { const m = `${(Number(n.attrs?.start) || 1) + i}. `; return inset(block(k), m, " ".repeat(m.length)); }).join("\n");
    case "taskList": return kids.map((k) => inset(block(k), k.attrs?.checked ? "- [x] " : "- [ ] ", "  ")).join("\n");
    case "listItem": case "taskItem": return kids.map((k, i) => (i && /List$/.test(k.type ?? "") ? "\n" : i ? "\n\n" : "") + block(k)).join("");
    case "doc": return join("\n\n");
    default: return text(n).replace(/^(#{1,6} |[-+>] |\d+[.)] )/, "\\$1");
  }
}
export const toMarkdown = (doc: Node, title = "") => `${title ? `# ${title}\n\n` : ""}${block(doc)}`.trimEnd() + "\n";
export const countWords = (s: string) => s.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu)?.length ?? 0;
export const fileName = (title: string) => title.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "page";
