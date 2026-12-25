import { mkdirSync, readFileSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import path from "node:path";
import * as Y from "yjs";
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from "y-protocols/awareness";

const HELLO = 0, EDIT = 1, PEOPLE = 2;
const pack = (kind, body) => { const m = new Uint8Array(body.length + 1); m[0] = kind; m.set(body, 1); return m; };
export const isId = (s) => /^[a-z2-9]{16}$/.test(s);

/** Keeps the pages people have open. Each page is one file in `dir`, written a moment after the last edit. */
export function makeRooms(dir, { most = 5_000_000, linger = 30_000 } = {}) {
  mkdirSync(dir, { recursive: true });
  const rooms = new Map();
  function open(id) {
    if (rooms.has(id)) return rooms.get(id);
    const doc = new Y.Doc(), people = new Awareness(doc), sockets = new Map(), file = path.join(dir, `${id}.page`); people.setLocalState(null);
    let timer, leaving, size = 0, dirty = false, writing = Promise.resolve();
    try { const u = readFileSync(file); Y.applyUpdate(doc, u); size = u.length; } catch (e) { if (e.code !== "ENOENT") console.error("Couldn't read", id, e.message); }
    const others = (m, from) => { for (const s of sockets.keys()) if (s !== from && s.readyState === 1) s.send(m); };
    const save = () => { clearTimeout(timer); timer = undefined; if (!dirty) return writing; dirty = false; const u = Y.encodeStateAsUpdate(doc); size = u.length; return (writing = writing.then(async () => { await writeFile(`${file}.new`, u); await rename(`${file}.new`, file); }).catch((e) => { dirty = true; console.error("Couldn't save", id, e.message); })); };
    doc.on("update", (u, from) => { others(pack(EDIT, u), from); dirty = true; timer ??= setTimeout(save, 800); });
    people.on("update", ({ added, updated, removed }, from) => { const mine = sockets.get(from); if (mine) { added.forEach((k) => mine.add(k)); removed.forEach((k) => mine.delete(k)); } others(pack(PEOPLE, encodeAwarenessUpdate(people, [...added, ...updated, ...removed])), from); });
    const room = { doc, people, sockets, save, join(ws) {
      clearTimeout(leaving); sockets.set(ws, new Set()); ws.send(pack(HELLO, Y.encodeStateVector(doc)));
      if (people.getStates().size) ws.send(pack(PEOPLE, encodeAwarenessUpdate(people, [...people.getStates().keys()])));
    }, hear(ws, m) {
      const body = m.subarray(1);
      if (m[0] === HELLO) ws.send(pack(EDIT, Y.encodeStateAsUpdate(doc, body)));
      else if (m[0] === EDIT) { if ((size += body.length) > most) return ws.close(1009, "This page is full"); Y.applyUpdate(doc, body, ws); }
      else if (m[0] === PEOPLE) applyAwarenessUpdate(people, body, ws);
    }, leave(ws) {
      const mine = sockets.get(ws); sockets.delete(ws); if (mine?.size) removeAwarenessStates(people, [...mine], null);
      if (!sockets.size) leaving = setTimeout(async () => { await save(); if (!sockets.size) { rooms.delete(id); people.destroy(); doc.destroy(); } }, linger);
    } };
    rooms.set(id, room); return room;
  }
  return { open, rooms, saveAll: () => Promise.all([...rooms.values()].map((r) => r.save())) };
}
