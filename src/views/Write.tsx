import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import { generateHTML } from "@tiptap/core";
import { Clip, Mark } from "../Clip";
import { countWords, fileName, toMarkdown, type Node } from "../markdown";
import { isId, newId } from "../id";
import { keepVersion, openRoom, versions, type Line, type Room, type Version } from "../room";
import { ago, INKS, me as mine, NOBODY, remember, type Me } from "../shelf";
import { begin } from "../begin";
import { browserStore } from "../store";
import { Dialog } from "../ui";
import "@fontsource-variable/literata/wght-italic.css";

/** The page asks its own server for a live line only when that server says it has one. */
const liveAt = () => (import.meta.env.VITE_LIVE_URL as string | undefined) || (document.querySelector('meta[name="live"]') ? `${location.origin.replace(/^http/, "ws")}/live` : undefined);
const BASE = [StarterKit.configure({ undoRedo: false, link: { openOnClick: false, defaultProtocol: "https" }, heading: { levels: [1, 2, 3] } }), Highlight, TaskList, TaskItem.configure({ nested: true })];

const I = ({ d, fill }: { d: string; fill?: boolean }) => <svg viewBox="0 0 24 24" className="h-[1.35rem] w-[1.35rem]" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
function Tools({ editor, link }: { editor: Editor; link: () => void }) {
  const on = useEditorState({ editor, selector: ({ editor: e }) => ({ bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"), highlight: e.isActive("highlight"), h1: e.isActive("heading", { level: 1 }), h2: e.isActive("heading", { level: 2 }), bullet: e.isActive("bulletList"), number: e.isActive("orderedList"), task: e.isActive("taskList"), quote: e.isActive("blockquote"), code: e.isActive("codeBlock"), link: e.isActive("link"), undo: e.can().undo(), redo: e.can().redo() }) });
  const c = () => editor.chain().focus();
  const B = ({ name, active, off, run, children }: { name: string; active?: boolean; off?: boolean; run: () => void; children: ReactNode }) => <button type="button" title={name} aria-label={name} aria-pressed={active} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={run} className="tool">{children}</button>;
  const Gap = () => <span className="mx-1 h-7 w-px shrink-0 bg-white/25" />;
  return (
    <div role="toolbar" aria-label="Formatting" className="paper p-black on-dark no-print sticky top-2 z-20 mx-auto flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl p-1.5 shadow-sheet [scrollbar-width:none]">
      <B name="Undo" off={!on.undo} run={() => c().undo().run()}><I d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6" /></B><B name="Redo" off={!on.redo} run={() => c().redo().run()}><I d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6" /></B><Gap />
      <B name="Big heading" active={on.h1} run={() => c().toggleHeading({ level: 1 }).run()}><b className="font-serif text-[1.35rem] leading-none">H</b></B><B name="Small heading" active={on.h2} run={() => c().toggleHeading({ level: 2 }).run()}><b className="font-serif text-base leading-none">H</b></B><Gap />
      <B name="Bold" active={on.bold} run={() => c().toggleBold().run()}><b className="font-serif text-xl leading-none">B</b></B><B name="Italic" active={on.italic} run={() => c().toggleItalic().run()}><i className="font-serif text-xl leading-none">i</i></B><B name="Underline" active={on.underline} run={() => c().toggleUnderline().run()}><u className="font-serif text-lg leading-none">U</u></B><B name="Strike through" active={on.strike} run={() => c().toggleStrike().run()}><s className="font-serif text-lg leading-none">S</s></B><B name="Highlight" active={on.highlight} run={() => c().toggleHighlight().run()}><I d="M14 4l6 6-9 9H5v-6ZM4 21h16" /></B><B name="Link" active={on.link} run={link}><I d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1.500 1.500M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6L12.500 17" /></B><Gap />
      <B name="List" active={on.bullet} run={() => c().toggleBulletList().run()}><I d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" /></B><B name="Numbered list" active={on.number} run={() => c().toggleOrderedList().run()}><I d="M10 6h10M10 12h10M10 18h10M4 4.500l1.500-1V9M4 15.500c0-1.500 2.500-1.500 2.500 0 0 1.200-2.500 2-2.500 4h2.700" /></B><B name="Checklist" active={on.task} run={() => c().toggleTaskList().run()}><I d="M12 7h8M12 17h8M3.500 7l2 2 3.500-4M3.500 17l2 2 3.500-4" /></B><B name="Quote" active={on.quote} run={() => c().toggleBlockquote().run()}><I fill d="M5 17c3 0 5-2.500 5-6V7H5v5h2.500c0 1.500-1 2.500-2.500 2.500ZM14 17c3 0 5-2.500 5-6V7h-5v5h2.500c0 1.500-1 2.500-2.500 2.500Z" /></B><B name="Code" active={on.code} run={() => c().toggleCodeBlock().run()}><I d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></B>
    </div>
  );
}
type Person = Me & { key: number; you: boolean };
const LINES: Record<Line, string> = { browser: "In this browser", joining: "Joining…", live: "Live", lost: "Offline, still saving here" };
const first = (s: string) => (s.trim()[0] ?? "?").toUpperCase();
const save = (name: string, type: string, body: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

function Sheet({ room, id }: { room: Room; id: string }) {
  const { doc, people } = room, saved = mine.use(NOBODY), [other, setOther] = useState<string | null>(null), chose = useRef(false), who = useMemo(() => ({ ...saved, ink: other ?? saved.ink }), [saved, other]), page = useMemo(() => doc.getMap<string>("page"), [doc]);
  const [title, setTitle] = useState(page.get("title") ?? ""), [here, setHere] = useState<Person[]>([]), [, turn] = useState(0), [open, setOpen] = useState<"share" | "you" | "versions" | "link" | null>(null), [words, setWords] = useState(0), [past, setPast] = useState<Version[]>([]), [look, setLook] = useState<Version | null>(null), [said, setSaid] = useState(""), [href, setHref] = useState("");
  const whoRef = useRef(who); whoRef.current = who; const hush = useRef<ReturnType<typeof setTimeout>>();
  const say = (s: string) => { setSaid(s); clearTimeout(hush.current); hush.current = setTimeout(() => setSaid(""), 3500); };
  const editor = useEditor({
    extensions: [...BASE, Placeholder.configure({ placeholder: "Start anywhere" }), Collaboration.configure({ fragment: doc.getXmlFragment("body") }), CollaborationCaret.configure({ provider: { awareness: people }, user: { name: who.name, color: who.ink }, render: (u) => { const c = document.createElement("span"), b = document.createElement("b"); c.className = "pen"; c.style.setProperty("--pen", INKS.some(([, h]) => h === u.color) ? u.color : INKS[0][1]); b.textContent = String(u.name ?? "Guest").slice(0, 24); c.append(b); return c; }, selectionRender: (u) => ({ style: `background-color: ${INKS.some(([, h]) => h === u.color) ? u.color : INKS[0][1]}38` }) })],
    editorProps: { attributes: { "aria-label": "Page", role: "textbox", "aria-multiline": "true", class: "page-text", spellcheck: "true" } },
  }, [room]);

  useEffect(() => { editor?.commands.updateUser({ name: who.name, color: who.ink }); }, [editor, who.name, who.ink]);
  // Two people with the same ink: the later one gets a free colour for this visit, unless they picked it themselves.
  useEffect(() => { if (chose.current || !here.some((p) => !p.you && p.ink === who.ink && p.key < doc.clientID)) return; const free = INKS.find(([, h]) => !here.some((p) => p.ink === h)); if (free) setOther(free[1]); }, [here, who.ink, doc]);
  useEffect(() => {
    const list = () => setHere([...people.getStates()].filter(([, s]) => s.user).map(([key, s]) => ({ key, you: key === doc.clientID, name: String(s.user.name ?? "Guest").slice(0, 24), ink: INKS.some(([, h]) => h === s.user.color) ? s.user.color : INKS[0][1] })).sort((a, b) => Number(b.you) - Number(a.you)));
    const name = () => setTitle(String(page.get("title") ?? "")), old = () => setPast(versions(doc)); list(); name(); old();
    people.on("change", list); page.observe(name); doc.getArray("versions").observe(old); const off = room.watch(() => turn((n) => n + 1));
    return () => { people.off("change", list); page.unobserve(name); doc.getArray("versions").unobserve(old); off(); };
  }, [room, doc, people, page]);
  useEffect(() => {
    if (!editor) return; let t: ReturnType<typeof setTimeout>;
    const note = () => { const text = editor.getText({ blockSeparator: " " }).replace(/\s+/g, " ").trim(), n = countWords(text), name = String(page.get("title") ?? ""); setWords(n); if (text || name) remember({ id, title: name.slice(0, 120), start: text.slice(0, 220), words: n, at: Date.now() }); };
    const soon = () => { clearTimeout(t); t = setTimeout(note, 300); }; setWords(countWords(editor.getText({ blockSeparator: " " }))); const local = (tr: { transaction: { docChanged: boolean } }) => tr.transaction.docChanged && soon();
    editor.on("transaction", local); page.observe(soon); return () => { clearTimeout(t); editor.off("transaction", local); page.unobserve(soon); };
  }, [editor, id, page]);
  useEffect(() => { document.title = `${title || "Untitled"} | CollabWrite`; }, [title]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); say("Saved already. It saves as you type."); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  if (!editor) return null;

  const keep = (name: string) => keepVersion(doc, { by: whoRef.current.name, name, words, body: JSON.stringify(editor.getJSON()) });
  const back = (v: Version) => { keep("Before going back"); editor.commands.setContent(JSON.parse(v.body)); setLook(null); setOpen(null); say("Back to the older version. The newer one is kept too."); };
  const url = location.href, line = room.line(), live = line !== "browser";
  const copy = async () => { try { await navigator.clipboard.writeText(url); say("Link copied."); } catch { say("Your browser didn’t allow copying. Copy it from the address bar."); } setOpen(null); };
  const askLink = () => { setHref(editor.getAttributes("link").href ?? ""); setOpen("link"); };
  const old = (v: Version) => { try { return generateHTML(JSON.parse(v.body), BASE); } catch { return "<p>This version can’t be read.</p>"; } };
  const name = fileName(title), html = () => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${(title || "Untitled").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title><style>body{max-width:42rem;margin:3rem auto;padding:0 1rem;font:1.1rem/1.6 Georgia,serif}</style><h1>${(title || "Untitled").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</h1>${editor.getHTML()}</html>`;
  return (
    <>
      <header className="wrap no-print flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <Link to="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight"><Mark /><span className="hidden sm:inline">Your desk</span><span className="sr-only sm:hidden">Your desk</span></Link>
        <div className="flex items-center gap-3">
          <button className="flex min-h-11 items-center rounded-full pr-1" onClick={() => setOpen("you")} aria-label={`${here.length} here: ${here.map((p) => (p.you ? `${p.name} (you)` : p.name)).join(", ")}. Change your name`}>{here.slice(0, 5).map((p, i) => <span key={p.key} title={p.name} className="grid h-10 w-10 place-items-center rounded-full border-2 border-[#1e1c22] font-bold text-white" style={{ background: p.ink === "#e58bab" ? "#b8557b" : p.ink, marginLeft: i ? "-0.6rem" : 0 }}>{first(p.name)}</span>)}{here.length > 5 && <span className="ml-1 font-semibold">+{here.length - 5}</span>}</button>
          <button className="btn !min-h-[2.75rem] !px-5" onClick={() => setOpen("share")}>Share</button>
        </div>
      </header>
      <main id="main" className="wrap flex-1 pb-16">
        <Tools editor={editor} link={askLink} />
        <div className="relative mx-auto mt-12 max-w-[54rem]">
          <div className="paper p-plum no-print absolute inset-0 rotate-[0.7deg] rounded-[3px] shadow-sheet" /><div className="paper p-tan no-print absolute inset-0 -rotate-[0.5deg] rounded-[3px] shadow-sheet" />
          <article className="sheet-in paper p-beige on-paper relative min-h-[70vh] rounded-[3px] px-5 pb-20 pt-16 shadow-sheet sm:px-16 sm:pt-20">
            <Clip className="no-print absolute -top-7 left-1/2 w-40 -translate-x-1/2 sm:w-48" />
            <h1 className="sr-only">{title || "Untitled page"}</h1>
            <textarea rows={1} value={title} maxLength={120} placeholder="Untitled" aria-label="Title" className="title" onChange={(e) => page.set("title", e.target.value.replace(/\n/g, " "))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); editor.commands.focus("start"); } }} ref={(t) => { if (t) { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; } }} />
            <EditorContent editor={editor} />
          </article>
        </div>
        <div className="no-print mx-auto mt-6 flex max-w-[54rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 text-soft">
          <p>{words} {words === 1 ? "word" : "words"}. {LINES[line]}. {room.saved() ? "Saved." : "Saving…"}</p>
          <div className="flex flex-wrap gap-x-6"><button className="link" onClick={() => { setLook(null); setOpen("versions"); }}>Versions</button><button className="link" onClick={() => save(`${name}.md`, "text/markdown", toMarkdown(editor.getJSON() as Node, title))}>Markdown</button><button className="link" onClick={() => save(`${name}.html`, "text/html", html())}>Web page</button><button className="link" onClick={() => print()}>Print</button></div>
        </div>
      </main>
      <p role="status" className="no-print fixed inset-x-0 bottom-5 z-30 mx-auto w-fit max-w-[calc(100vw-2rem)]">{said && <span className="paper p-pink on-paper block rounded-xl px-5 py-3 font-semibold shadow-sheet">{said}</span>}</p>

      {open === "share" && <Dialog title="Write together" onClose={() => setOpen(null)}>
        {live ? <p className="text-lg">Anyone with this link can read and change the page, so only send it to people you trust.</p> : <p className="text-lg">This copy of CollabWrite has no server, so a page lives in one browser. Open it in a second window to see both sides write. To write with someone on another computer, run the server that comes with the code.</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">{live ? <button className="btn" onClick={copy}>Copy the link</button> : <button className="btn" onClick={() => { window.open(url, "_blank", "popup,width=720,height=820"); setOpen(null); }}>Open a second window</button>}{!live && <a className="link" href="https://github.com/SUPREME-AKASH-DEVELOPER/CollabWrite--Appwrite-HacktoberFest-Program-2024#run-it">How to run the server</a>}</div>
      </Dialog>}
      {open === "you" && <Dialog title="Your pen" onClose={() => setOpen(null)}>
        <label className="block font-semibold" htmlFor="n">Name on your cursor</label><input id="n" className="field mt-2" maxLength={24} defaultValue={who.name} onChange={(e) => mine.set({ ...saved, name: e.target.value.trim() || "Guest" })} />
        <fieldset className="mt-6"><legend className="font-semibold">Ink</legend><div className="mt-2 flex flex-wrap gap-2">{INKS.map(([n, h]) => <label key={h} className="relative grid h-12 w-12 cursor-pointer place-items-center" title={n}><input type="radio" name="ink" aria-label={n} className="peer absolute inset-0 cursor-pointer opacity-0" checked={who.ink === h} onChange={() => { chose.current = true; setOther(null); mine.set({ ...saved, ink: h }); }} /><span className="h-9 w-9 rounded-full ring-offset-4 ring-offset-[#e9dcc6] peer-checked:ring-[3px] peer-checked:ring-night peer-focus-visible:ring-[3px] peer-focus-visible:ring-violet" style={{ background: h }} /></label>)}</div></fieldset>
        {here.length > 1 && <><h3 className="mt-6 font-semibold">Also here</h3><ul className="mt-2 space-y-1.5">{here.filter((p) => !p.you).map((p) => <li key={p.key} className="flex items-center gap-3"><span className="h-3.5 w-3.5 rounded-full" style={{ background: p.ink }} />{p.name}</li>)}</ul></>}
      </Dialog>}
      {open === "link" && <Dialog title="Link" onClose={() => setOpen(null)}>
        <form onSubmit={(e) => { e.preventDefault(); const h = href.trim(), full = !h || /^[a-z][a-z\d+.-]*:/i.test(h) ? h : `https://${h}`; setOpen(null); if (!full) { editor.chain().focus().extendMarkRange("link").unsetLink().run(); return; } if (!/^(https?|mailto|tel):/i.test(full)) { say("That address can’t be used as a link."); return; } if (editor.state.selection.empty && !editor.isActive("link")) editor.chain().focus().insertContent({ type: "text", text: h, marks: [{ type: "link", attrs: { href: full } }] }).run(); else editor.chain().focus().extendMarkRange("link").setLink({ href: full }).run(); }}>
          <label className="block font-semibold" htmlFor="h">Address</label><input id="h" autoFocus className="field mt-2" value={href} onChange={(e) => setHref(e.target.value)} placeholder="example.com" inputMode="url" autoComplete="off" /><div className="mt-5 flex items-center gap-6"><button className="btn">Add link</button>{editor.isActive("link") && <button type="button" className="link" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setOpen(null); }}>Remove it</button>}</div>
        </form>
      </Dialog>}
      {open === "versions" && <Dialog title={look ? look.name || "Older version" : "Versions"} onClose={() => setOpen(null)}>
        {look ? <><p>{look.by}, {ago(look.at)}, {look.words} {look.words === 1 ? "word" : "words"}</p><div className="page-text mt-4 max-h-[45vh] overflow-y-auto border-y border-rule py-4" tabIndex={0} role="region" aria-label="Older version" dangerouslySetInnerHTML={{ __html: old(look) }} /><div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><button className="btn" onClick={() => back(look)}>Go back to this</button><button className="link" onClick={() => setLook(null)}>All versions</button></div></>
          : <><form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, v = new FormData(f).get("v") as string; if (keep(v.trim().slice(0, 60))) f.reset(); else say("Nothing has changed since the last version."); }}><input name="v" aria-label="Name for this version" className="field min-w-0 flex-1" placeholder="First draft" maxLength={60} /><button className="btn">Keep this version</button></form>
            {past.length ? <ul className="mt-5">{past.map((v) => <li key={v.id} className="border-t border-rule"><button className="flex min-h-[3.5rem] w-full items-center justify-between gap-4 py-2 text-left hover:text-violet" onClick={() => setLook(v)}><span><b className="block leading-tight">{v.name || "Untitled version"}</b><span className="text-soft">{v.by}, {ago(v.at)}</span></span><span className="shrink-0 text-soft">{v.words} words</span></button></li>)}</ul> : <p className="mt-5 text-lg">Keep a version before a big change, and you can always come back to it. Everyone on the page sees the same list.</p>}</>}
      </Dialog>}
    </>
  );
}
export default function Write({ id }: { id: string }) {
  const { state } = useLocation() as { state: { start?: string } | null }, [room, setRoom] = useState<Room | null>(null), good = isId(id), start = useRef(state?.start);
  useEffect(() => {
    if (!good) return; let off = false; const r = openRoom(id, { store: browserStore, server: liveAt(), fresh: start.current ? begin(start.current) : undefined });
    void r.ready.then(() => { if (!off) setRoom(r); }); const leave = () => void r.close(); addEventListener("pagehide", leave);
    const back = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); }; addEventListener("pageshow", back);
    return () => { off = true; removeEventListener("pagehide", leave); removeEventListener("pageshow", back); setRoom(null); setTimeout(() => void r.close(), 0); };
  }, [id, good]);
  if (!good) return <main id="main" className="wrap grid flex-1 place-content-center justify-items-start gap-5 py-20"><h1 className="big">That link is torn</h1><p className="max-w-[40ch] text-xl text-soft">Part of the page’s address is missing. Ask for the link again, or start a new page.</p><div className="flex flex-wrap items-center gap-6"><Link className="btn" to={{ pathname: "/write", hash: newId() }} state={{ start: "blank" }}>Start a page</Link><Link className="link" to="/">Your desk</Link></div></main>;
  return room ? <Sheet room={room} id={id} /> : <main id="main" className="wrap flex-1 py-10"><h1 className="sr-only">A page</h1><p className="text-soft" role="status">Getting your page…</p></main>;
}
