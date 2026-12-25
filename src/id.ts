/** A page's address: 80 random bits, so it can't be guessed. */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
export const isId = (s: string) => /^[a-z2-9]{16}$/.test(s);
