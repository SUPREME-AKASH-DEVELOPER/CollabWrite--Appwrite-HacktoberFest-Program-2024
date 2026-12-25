import * as Y from "yjs";
import { STARTS } from "./starts";

/** Writes the chosen starting lines into a new page. */
export function begin(key: string) {
  const s = STARTS.find((x) => x.key === key);
  return (doc: Y.Doc) => {
    if (!s) return;
    doc.transact(() => {
      doc.getMap("page").set("title", s.title); const page = doc.getXmlFragment("body");
      const el = (type: string, text: string) => { const e = new Y.XmlElement(type); if (text) e.insert(0, [new Y.XmlText(text)]); return e; };
      for (const [kind, text] of s.lines) {
        if (kind === "heading") { const h = el("heading", text); h.setAttribute("level", 2 as unknown as string); page.push([h]); }
        else if (kind === "task") { const item = new Y.XmlElement("taskItem"), list = new Y.XmlElement("taskList"); item.setAttribute("checked", false as unknown as string); item.insert(0, [el("paragraph", text)]); const last = page.length ? page.get(page.length - 1) : null; if (last instanceof Y.XmlElement && last.nodeName === "taskList") last.push([item]); else { list.insert(0, [item]); page.push([list]); } }
        else page.push([el("paragraph", text)]);
      }
    });
  };
}
