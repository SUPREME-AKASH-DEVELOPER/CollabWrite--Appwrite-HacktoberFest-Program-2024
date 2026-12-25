import * as Y from "yjs";

/** Pages are kept in this browser with IndexedDB, one record each. */
export type Store = { get(id: string): Promise<Uint8Array | undefined>; put(id: string, update: Uint8Array): Promise<void>; remove(id: string): Promise<void> };
let opened: Promise<IDBDatabase> | undefined;
const open = () => (opened ??= new Promise((ok, no) => { const r = indexedDB.open("collabwrite", 1); r.onupgradeneeded = () => r.result.createObjectStore("pages"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));

export const browserStore: Store = {
  async get(id) { const db = await open(); return new Promise((ok, no) => { const r = db.transaction("pages").objectStore("pages").get(id); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  /** Merges with what's already there, so two tabs can both save without losing a word. */
  async put(id, update) { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("pages", "readwrite"), s = t.objectStore("pages"), r = s.get(id); r.onsuccess = () => s.put(r.result ? Y.mergeUpdates([r.result, update]) : update, id); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); },
  async remove(id) { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("pages", "readwrite"); t.objectStore("pages").delete(id); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); },
};
