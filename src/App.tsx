import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { Meta } from "./ui";
import Desk from "./views/Desk";
const Write = lazy(() => import("./views/Write"));

/** The page's address is after the #, which browsers never send to the site that hosts this. */
function Page() {
  const { hash } = useLocation(), id = hash.slice(1), [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  const wait = <main id="main" className="wrap flex-1 py-10"><h1 className="sr-only">A page</h1><p className="text-soft" role="status">Getting your page…</p></main>;
  return here ? <Suspense fallback={wait}><Write key={id} id={id} /></Suspense> : wait;
}
const Lost = () => <main id="main" className="wrap grid flex-1 place-content-center justify-items-start gap-5 py-20"><h1 className="big">This page is blank</h1><p className="text-xl text-soft">Nothing lives at this address.</p><Link className="btn" to="/">Back to the desk</Link></main>;

export const Pages = () => (
  <div className="paper p-table flex min-h-screen flex-col" style={{ backgroundSize: "60rem auto, 100% 100%" }}>
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-pink focus:px-4 focus:py-2 focus:text-night">Skip to content</a>
    <Meta />
    <Routes>
      <Route path="/" element={<Desk />} />
      <Route path="/write" element={<Page />} />
      <Route path="*" element={<Lost />} />
    </Routes>
  </div>
);
