// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { countWords, fileName, toMarkdown } from "./markdown";
import { begin } from "./begin";
import { isId, newId } from "./id";
import { keepVersion, openRoom, versions, type Room } from "./room";
import { STARTS } from "./starts";

const memory = () => { const m = new Map<string, Uint8Array>(); return { m, get: async (id: string) => m.get(id), put: async (id: string, u: Uint8Array) => void m.set(id, m.has(id) ? Y.mergeUpdates([m.get(id)!, u]) : u), remove: async (id: string) => void m.delete(id) }; };
const until = async (f: () => boolean) => { for (let i = 0; i < 200; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 10)); } throw new Error("Waited too long"); };
let open: Room[] = []; const room = async (id: string, store = memory(), more = {}) => { const r = openRoom(id, { store, ...more }); open.push(r); await r.ready; return r; }; afterEach(async () => { await Promise.all(open.map((r) => r.close())); open = []; });
const t = (r: Room) => r.doc.getText("t"), p = (...content: object[]) => ({ type: "paragraph", content }), w = (text: string, ...marks: string[]) => ({ type: "text", text, marks: marks.map((type) => ({ type })) });

describe("a page open in two tabs", () => {
  it("keeps both people's words when they type in the same spot", async () => {
    const id = newId(), a = await room(id), b = await room(id); t(a).insert(0, "tea"); await until(() => t(b).toString() === "tea");
    t(a).insert(3, " and biscuits"); t(b).insert(0, "hot "); await until(() => t(a).toString() === "hot tea and biscuits" && t(b).toString() === t(a).toString());
  });
  it("gives a late tab everything written before", async () => { const id = newId(), a = await room(id); t(a).insert(0, "early"); const b = await room(id); await until(() => t(b).toString() === "early"); });
  it("shows who is here, and notices when they leave", async () => { const id = newId(), a = await room(id), b = await room(id); b.people.setLocalStateField("user", { name: "Ravi" }); await until(() => [...a.people.getStates().values()].some((s) => s.user?.name === "Ravi")); await b.close(); await until(() => ![...a.people.getStates().values()].some((s) => s.user?.name === "Ravi")); });
  it("doesn't mix up different pages", async () => { const a = await room(newId()), b = await room(newId()); t(a).insert(0, "x"); await new Promise((r) => setTimeout(r, 40)); expect(t(b).toString()).toBe(""); });
});
describe("saving", () => {
  it("comes back after closing", async () => { const id = newId(), s = memory(), a = await room(id, s); t(a).insert(0, "still here"); expect(a.saved()).toBe(false); await a.close(); const b = await room(id, s); expect(t(b).toString()).toBe("still here"); });
  it("only uses a starting text on a new page", async () => { const id = newId(), s = memory(), fresh = (d: Y.Doc) => d.getText("t").insert(0, "start"); const a = await room(id, s, { fresh }); await a.close(); const b = await room(id, s, { fresh }); expect(t(b).toString()).toBe("start"); });
});
describe("versions", () => {
  it("keeps the newest first, skips repeats and stops at forty", () => { const d = new Y.Doc(), v = (body: string) => ({ by: "Asha", name: "", words: 1, body }); expect(keepVersion(d, v("a"), 1)).toBe(true); expect(keepVersion(d, v("a"), 2)).toBe(false); for (let i = 0; i < 50; i++) keepVersion(d, v(`b${i}`), 10 + i); expect(versions(d)).toHaveLength(40); expect(versions(d)[0].body).toBe("b49"); });
});
describe("markdown", () => {
  it("writes headings, marks, links and lists", () => {
    const li = (...c: object[]) => ({ type: "listItem", content: c });
    expect(toMarkdown({ type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [w("Plan")] }, p(w("Be "), w("bold ", "bold"), w("and quick")), p({ type: "text", text: "here", marks: [{ type: "link", attrs: { href: "https://a.com" } }] }), { type: "bulletList", content: [li(p(w("one")), { type: "bulletList", content: [li(p(w("inside")))] }), li(p(w("two")))] }, { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [p(w("done"))] }] }] }, "Trip")).toBe("# Trip\n\n## Plan\n\nBe **bold** and quick\n\n[here](https://a.com)\n\n- one\n  - inside\n- two\n\n- [x] done\n");
  });
  it("doesn't let plain text turn into formatting", () => expect(toMarkdown({ type: "doc", content: [p(w("# not a heading")), p(w("2 * 3 * 4 <b>")), { type: "codeBlock", content: [w("a*b")] }] })).toBe("\\# not a heading\n\n2 \\* 3 \\* 4 \\<b\\>\n\n```\na*b\n```\n"));
  it("counts words in any script", () => { expect(countWords("it’s a well-known  fact, 42")).toBe(5); expect(countWords("नमस्ते दुनिया")).toBe(2); expect(countWords(" ")).toBe(0); expect(fileName("  Saturday: Varanasi!  ")).toBe("saturday-varanasi"); expect(fileName("???")).toBe("page"); });
});
it("addresses are long and random", () => { const s = new Set(Array.from({ length: 500 }, newId)); expect(s.size).toBe(500); expect([...s].every(isId)).toBe(true); for (const x of ["", "short", "../etc/passwd", "A".repeat(16)]) expect(isId(x)).toBe(false); });
it("every start fits the editor", () => { for (const s of STARTS) { const d = new Y.Doc(); begin(s.key)(d); expect(d.getMap("page").get("title")).toBe(s.title); expect(d.getXmlFragment("body").toString()).not.toMatch(/undefined/); } });
