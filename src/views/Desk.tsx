import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clip, Mark } from "../Clip";
import { newId } from "../id";
import { ago, forget, NONE, remember, sheets, type Sheet } from "../shelf";
import { STARTS } from "../starts";

// The storage code comes with the editor, so it is only fetched when it is needed.
const shred = (id: string) => void import("../store").then((s) => s.browserStore.remove(id));
const A = "We should leave before six, so we catch the light on the ghats.", B = "I’ll bring the tea. And the good umbrella, just in case.";
/** Two people writing at once, played one time and then left alone. */
function Demo() {
  const [n, setN] = useState(200);
  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; let i = 0; setN(0); const t = setInterval(() => { i++; setN(i); if (i > 100) clearInterval(t); }, 62); return () => clearInterval(t); }, []);
  const pen = (text: string, at: number, name: string, ink: string) => { const k = Math.max(0, Math.min(text.length, at)); return <p className="min-h-[3.2em]"><span aria-hidden="true">{text.slice(0, k)}<span className="pen" style={{ "--pen": ink } as React.CSSProperties}><b>{name}</b></span><span className="opacity-0">{text.slice(k)}</span></span><span className="sr-only">{name}: {text}</span></p>; };
  return (
    <div className="relative mx-auto w-full max-w-[34rem] lg:mr-0">
      <div className="paper p-purple absolute inset-0 rotate-[3deg] rounded-[3px] shadow-sheet" /><div className="paper p-pink absolute inset-0 -rotate-[2deg] rounded-[3px] shadow-sheet" />
      <div className="paper p-beige on-paper relative rounded-[3px] px-7 pb-9 pt-16 shadow-sheet sm:px-11 sm:pb-12 sm:pt-20">
        <Clip className="absolute -top-7 left-1/2 w-40 -translate-x-1/2 sm:w-48" />
        <p className="mb-5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">Saturday in Varanasi</p>
        <div className="demo space-y-5 font-serif text-xl leading-[1.6] sm:text-[1.4rem]">{pen(A, Math.floor(n * 0.9), "Asha", "#96305a")}{pen(B, Math.floor((n - 14) * 0.95), "Ravi", "#5a209f")}</div>
      </div>
    </div>
  );
}
export default function Desk() {
  const all = sheets.use(NONE), go = useNavigate(), [gone, setGone] = useState<Sheet | null>(null), bin = useRef<ReturnType<typeof setTimeout>>();
  const start = (key: string) => { const id = newId(); go({ pathname: "/write", hash: id }, { state: { start: key } }); };
  const throwOut = (s: Sheet) => { clearTimeout(bin.current); if (gone) shred(gone.id); forget(s.id); setGone(s); bin.current = setTimeout(() => { shred(s.id); setGone(null); }, 8000); };
  const undo = () => { clearTimeout(bin.current); if (gone) remember(gone); setGone(null); };
  return (
    <>
      <header className="wrap py-4"><Link to="/" reloadDocument className="inline-flex min-h-11 items-center gap-2.5 text-xl font-bold tracking-tight"><Mark />CollabWrite</Link></header>
      <main id="main" className="wrap flex-1">
        <section className="grid items-center gap-x-14 gap-y-16 pb-16 pt-6 lg:grid-cols-[1fr_1.05fr] lg:py-14">
          <div>
            <h1 className="big">Two pens, one page</h1>
            <p className="mt-6 max-w-[34ch] text-xl leading-relaxed text-soft">Write at the same time as someone else. You see every letter as it’s typed, and nobody’s words get lost.</p>
            <button className="btn mt-8" onClick={() => start("blank")}>Start a page</button>
          </div>
          <Demo />
        </section>
        <section aria-labelledby="desk" className="pb-6 pt-4">
          <h2 id="desk" className="head">{all.length ? "On your desk" : "Start from something"}</h2>
          {all.length > 0 && <ul className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-7">
            {all.map((s, i) => <li key={s.id} className="group relative" style={{ rotate: `${((i * 7) % 5) * 0.35 - 0.7}deg` }}>
              <Link to={{ pathname: "/write", hash: s.id }} className="paper p-beige on-paper flex h-64 flex-col rounded-[3px] p-6 shadow-sheet transition-transform duration-300 hover:-translate-y-1.5"><b className="line-clamp-2 font-serif text-2xl font-bold leading-[1.15] tracking-tight">{s.title || "Untitled"}</b><span className="mt-3 line-clamp-4 font-serif leading-relaxed">{s.start || "Nothing written yet."}</span><span className="mt-auto pr-10 pt-3 text-soft">{s.words} {s.words === 1 ? "word" : "words"}, {ago(s.at)}</span></Link>
              <button className="on-paper absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full text-violet hover:bg-black/10" aria-label={`Throw away ${s.title || "Untitled"}`} onClick={() => throwOut(s)}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5" /></svg></button>
            </li>)}
          </ul>}
          {all.length > 0 && <h2 className="mt-14 text-2xl font-bold tracking-tight">Start another</h2>}
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STARTS.map((s, i) => <li key={s.key}><button onClick={() => start(s.key)} className={`paper flex min-h-[8.5rem] w-full flex-col justify-end rounded-[4px] p-5 text-left shadow-sheet transition-transform duration-300 hover:-translate-y-1.5 ${["p-pink on-paper", "p-purple on-dark", "p-grey on-dark", "p-rose on-dark"][i]}`}><b className="font-serif text-2xl font-bold leading-tight tracking-tight">{s.name}</b><span className="mt-1 leading-snug">{s.about}</span></button></li>)}
          </ul>
        </section>
        <p role="status" className="fixed inset-x-0 bottom-5 z-30 mx-auto w-fit max-w-[calc(100vw-2rem)]">{gone && <span className="paper p-pink on-paper flex items-center gap-4 rounded-xl py-1.5 pl-5 pr-2 font-semibold shadow-sheet">Thrown away.<button className="link px-3" onClick={undo}>Undo</button></span>}</p>
      </main>
      <footer className="wrap mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 py-7 text-soft"><p>Pages are saved in this browser.</p><p>Made by <a className="font-semibold text-ink underline underline-offset-4" href="https://akash-portfolio-ashy.vercel.app/">Akash Lakhwan</a>. Code on <a className="font-semibold text-ink underline underline-offset-4" href="https://github.com/SUPREME-AKASH-DEVELOPER/CollabWrite--Appwrite-HacktoberFest-Program-2024">GitHub</a>.</p></footer>
    </>
  );
}
