export const SITE = "";
export const PAGES: Record<string, { title: string; description: string; hidden?: boolean }> = {
  "/": { title: "CollabWrite: two pens, one page", description: "A shared page you write on together. See every word as it's typed, keep versions, and download the result. Works in your browser straight away, or live through your own server." },
  "/write": { title: "A page | CollabWrite", description: "One shared page. Anyone with the link can write on it.", hidden: true },
};
