import * as Y from "yjs";
import { Awareness, encodeAwarenessUpdate, removeAwarenessStates } from "y-protocols/awareness";
import type { Store } from "./store";
import { newId } from "./id";
import { EDIT, HELLO, hear, pack, PEOPLE } from "./wire";

export type Line = "browser" | "joining" | "live" | "lost";
export type Room = { doc: Y.Doc; people: Awareness; ready: Promise<void>; line(): Line; watch(f: () => void): () => void; saved(): boolean; close(): Promise<void> };

/** One open page: its text, the people in it, and the lines to other tabs and the server. */
export function openRoom(id: string, { store, server, fresh }: { store: Store; server?: string; fresh?: (doc: Y.Doc) => void }): Room {
  const doc = new Y.Doc(), people = new Awareness(doc), tabs = new BroadcastChannel(`collabwrite:${id}`), watchers = new Set<() => void>();
  let line: Line = server ? "joining" : "browser", ws: WebSocket | undefined, wait = 500, retry: ReturnType<typeof setTimeout>, saving: ReturnType<typeof setTimeout> | undefined, clean = true, shut = false;
  const tell = () => watchers.forEach((f) => f());
  const send = (m: Uint8Array, not?: unknown) => { if (not !== tabs) tabs.postMessage(m); if (not !== ws && ws?.readyState === 1) ws.send(m as Uint8Array<ArrayBuffer>); };

  const save = async () => { clearTimeout(saving); saving = undefined; if (clean) return; clean = true; try { await store.put(id, Y.encodeStateAsUpdate(doc)); } catch { clean = false; } tell(); };
  doc.on("update", (u: Uint8Array, from: unknown) => { if (from === store) return; send(pack(EDIT, u), from); if (clean) { clean = false; tell(); } saving ??= setTimeout(save, 400); });
  people.on("update", ({ added, updated, removed }: Record<"added" | "updated" | "removed", number[]>, from: unknown) => { if (from !== "local-timeout") send(pack(PEOPLE, encodeAwarenessUpdate(people, [...added, ...updated, ...removed])), from); });
  tabs.onmessage = (e: MessageEvent) => { for (const m of hear(new Uint8Array(e.data), doc, people, tabs)) tabs.postMessage(m); };

  const hello = () => pack(HELLO, Y.encodeStateVector(doc)), me = () => pack(PEOPLE, encodeAwarenessUpdate(people, [doc.clientID]));
  function join() {
    if (!server || shut) return;
    const s = (ws = new WebSocket(`${server}/${id}`)); s.binaryType = "arraybuffer";
    s.onopen = () => { wait = 500; line = "live"; tell(); s.send(hello() as Uint8Array<ArrayBuffer>); s.send(pack(EDIT, Y.encodeStateAsUpdate(doc)) as Uint8Array<ArrayBuffer>); s.send(me() as Uint8Array<ArrayBuffer>); };
    s.onmessage = (e) => { for (const m of hear(new Uint8Array(e.data as ArrayBuffer), doc, people, s)) s.send(m as Uint8Array<ArrayBuffer>); };
    s.onclose = () => { if (ws === s) ws = undefined; if (shut) return; line = "lost"; removeAwarenessStates(people, [...people.getStates().keys()].filter((k) => k !== doc.clientID), s); tell(); retry = setTimeout(join, wait + Math.random() * 300); wait = Math.min(wait * 2, 15000); };
  }
  const ready = store.get(id).catch(() => undefined).then(async (u) => {
    if (shut) return; if (u) Y.applyUpdate(doc, u, store); tabs.postMessage(hello()); tabs.postMessage(me());
    if (!u && fresh) { fresh(doc); }
    join();
  });
  return { doc, people, ready, line: () => line, saved: () => clean, watch: (f) => { watchers.add(f); return () => void watchers.delete(f); },
    async close() { if (shut) return; shut = true; clearTimeout(retry); people.destroy(); await save(); ws?.close(); tabs.close(); doc.destroy(); watchers.clear(); } };
}

/* Versions live inside the page, so everyone with the page has them. */
export type Version = { id: string; at: number; by: string; name: string; words: number; body: string };
const shelf = (doc: Y.Doc) => doc.getArray<Version>("versions");
export const versions = (doc: Y.Doc) => shelf(doc).toArray().slice().sort((a, b) => b.at - a.at);
export function keepVersion(doc: Y.Doc, v: Omit<Version, "id" | "at">, at = Date.now()) {
  const all = shelf(doc), last = versions(doc)[0]; if (last?.body === v.body) return false;
  doc.transact(() => { all.push([{ ...v, id: newId().slice(0, 8), at }]); if (all.length > 40) all.delete(0, all.length - 40); }); return true;
}
