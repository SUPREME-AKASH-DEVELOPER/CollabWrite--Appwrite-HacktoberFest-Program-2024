import { useSyncExternalStore } from "react";

/** The list of pages on your desk, and the name on your cursor. Both stay in this browser. */
export type Sheet = { id: string; title: string; start: string; words: number; at: number };
export type Me = { name: string; ink: string };
export const INKS = [["Purple", "#8f45e2"], ["Pink", "#e58bab"], ["Rose", "#96305a"], ["Tan", "#a07d4b"], ["Grey", "#6a6570"], ["Black", "#1d1420"]] as const;
const read = <T,>(key: string, or: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? or; } catch { return or; } };
function kept<T>(key: string, start: () => T) {
  let value: T | undefined; const watchers = new Set<() => void>(), get = () => (value ??= read(key, start()));
  const set = (v: T) => { value = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* full or private: it lasts until the tab closes */ } watchers.forEach((f) => f()); };
  if (typeof window !== "undefined") addEventListener("storage", (e) => { if (e.key === key) { value = undefined; watchers.forEach((f) => f()); } });
  return { get, set, use: (server: T) => useSyncExternalStore((f) => { watchers.add(f); return () => void watchers.delete(f); }, get, () => server) };
}
export const sheets = kept<Sheet[]>("collabwrite:sheets", () => []);
export const me = kept<Me>("collabwrite:me", () => ({ name: "Guest", ink: INKS[Math.floor(Math.random() * 3)][1] }));
export const NOBODY: Me = { name: "Guest", ink: INKS[0][1] }, NONE: Sheet[] = [];
export const remember = (s: Sheet) => sheets.set([s, ...read<Sheet[]>("collabwrite:sheets", []).filter((x) => x.id !== s.id)].slice(0, 200));
export const forget = (id: string) => sheets.set(sheets.get().filter((x) => x.id !== id));
export function ago(at: number, now = Date.now()) { const m = Math.round((now - at) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2880 ? "yesterday" : new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long" }); }
