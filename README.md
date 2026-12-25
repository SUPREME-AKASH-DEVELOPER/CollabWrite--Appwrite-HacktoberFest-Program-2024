# CollabWrite

A page two or more people write on at the same time. You see every letter as it's typed, with a name on each cursor, and nobody's words get lost.

![Two people typing on one paper page](public/og.jpg)

I started this for the Appwrite Hacktoberfest programme in 2024. That version was a handful of files that never ran together. This is a full rebuild, and it no longer uses Appwrite.

## What it does

- **Write together.** Type in the same paragraph, even in the same word, and both edits stay.
- **See who's here.** Everyone gets a name and an ink colour.
- **Format the page.** Headings, lists, checklists, quotes, links, highlights and code.
- **Keep versions.** Save one before a big change, look back at it, and return to it. The newer text is kept as a version too.
- **Take it with you.** Download Markdown or a web page, or print it.
- **Work offline.** Pages are saved in your browser as you type. When the line comes back, the changes join up.

## Two ways to run it

**Without a server**, it's a static site. Pages live in your browser, and two windows of the same browser write together. This is good for trying it out.

**With the server**, people on different computers write together. It's one small Node process that serves the site, passes edits along and keeps each page in a file.

## Run it

You need Node 20 or newer.

```bash
npm install
npm run build
npm start          # http://localhost:3000, live for everyone who can reach it
```

For working on the code, `npm run dev` starts the browser-only version.

| Setting | What it's for |
| --- | --- |
| `PORT` | Where the server listens. The default is 3000 |
| `DATA_DIR` | Where pages are kept. The default is `./data` |
| `ORIGINS` | Other sites allowed to connect, separated by commas |
| `VITE_LIVE_URL` | Set while building if the site and the server live at different addresses, such as `wss://example.com/live` |

## Good to know

- **The link is the key.** There are no accounts. Anyone with a page's link can read and change it. Links carry 80 random bits, so they can't be guessed, but only send them to people you trust.
- **Names aren't checked.** Someone can call themselves anything.
- **Pages aren't encrypted on the server.** Whoever runs it can read them.
- A page can grow to about 5 MB and keeps its last 40 versions.

## How it works

Each page is a [Yjs](https://github.com/yjs/yjs) document, a kind of data that can be edited in two places and merged without conflicts. The editor is [Tiptap](https://tiptap.dev/).

| File | Job |
| --- | --- |
| `src/room.ts` | One open page: saving, other tabs, the server, versions |
| `src/wire.ts` | The three messages tabs and the server send |
| `src/store.ts` | Saves pages in the browser |
| `src/markdown.ts` | Writes the Markdown |
| `src/views/` | The desk and the page |
| `server/` | The server |

`npm test` runs 18 checks. They include two people typing in the same spot, the line dropping mid-sentence, the server restarting, and messages that make no sense.

---

Made by [Akash Lakhwan](https://akash-portfolio-ashy.vercel.app/)
