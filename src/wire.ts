import * as Y from "yjs";
import { applyAwarenessUpdate, encodeAwarenessUpdate, type Awareness } from "y-protocols/awareness";

/**
 * What tabs and the server say to each other. The first byte is the kind of message.
 *   HELLO  my state vector: "this is what I have, send me the rest"
 *   EDIT   an update to the page
 *   PEOPLE who is here and where their cursors are
 */
export const HELLO = 0, EDIT = 1, PEOPLE = 2;
export const pack = (kind: number, body: Uint8Array) => { const m = new Uint8Array(body.length + 1); m[0] = kind; m.set(body, 1); return m; };

/** Reads one message. Returns what to send back, if anything. */
export function hear(m: Uint8Array, doc: Y.Doc, people: Awareness, from: unknown): Uint8Array[] {
  const kind = m[0], body = m.subarray(1);
  if (kind === HELLO) return [pack(EDIT, Y.encodeStateAsUpdate(doc, body)), ...(people.getStates().size ? [pack(PEOPLE, encodeAwarenessUpdate(people, [...people.getStates().keys()]))] : [])];
  if (kind === EDIT) Y.applyUpdate(doc, body, from);
  else if (kind === PEOPLE) applyAwarenessUpdate(people, body, from);
  return [];
}
