import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { isId, makeRooms } from "./rooms.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml" };

/** Serves the built page and joins everyone on the same page together. */
export function start({ port = 3000, data = path.join(ROOT, "data"), dist = path.join(ROOT, "dist"), origins = [], linger } = {}) {
  const rooms = makeRooms(data, { linger });
  const http = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost"); let name; try { name = path.normalize(decodeURIComponent(url.pathname)); } catch { res.writeHead(400).end(); return; }
    let file = path.join(dist, name), code = 200;
    if (file !== dist && !file.startsWith(dist + path.sep)) { res.writeHead(404).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = path.join(file, "index.html"); await stat(file); } catch { file = path.join(dist, "shell.html"); code = 404; }
    try {
      let body = await readFile(file); const type = TYPES[path.extname(file)] ?? "application/octet-stream";
      if (type.startsWith("text/html")) body = body.toString().replace("</title>", '</title><meta name="live" content="on">');
      res.writeHead(code, { "content-type": type, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "cache-control": url.pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache" }).end(body);
    } catch { res.writeHead(404, { "content-type": "text/plain" }).end("Run npm run build first."); }
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2_000_000 });
  http.on("upgrade", (req, socket, head) => {
    const id = /^\/live\/([^/?]+)$/.exec(req.url)?.[1] ?? "", from = req.headers.origin; let same = false; try { same = !from || new URL(from).host === req.headers.host; } catch { /* not an address */ }
    if (!isId(id) || !(same || origins.includes(from))) { socket.end("HTTP/1.1 403 Forbidden\r\n\r\n"); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const room = rooms.open(id); let budget = 300; ws.alive = true; ws.budget = () => (budget = 300); ws.binaryType = "nodebuffer"; room.join(ws);
      ws.on("message", (m, binary) => { if (!binary || --budget < 0) return ws.close(1008, "Too fast"); try { room.hear(ws, new Uint8Array(m)); } catch { ws.close(1003, "Not a message I know"); } });
      ws.on("pong", () => (ws.alive = true)); ws.on("close", () => room.leave(ws)); ws.on("error", () => {});
    });
  });
  const each = setInterval(() => wss.clients.forEach((ws) => ws.budget?.()), 1000), beat = setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 25000);
  return new Promise((ok) => http.listen(port, () => ok({ port: http.address().port, rooms, async stop() { clearInterval(each); clearInterval(beat); wss.clients.forEach((ws) => ws.terminate()); await rooms.saveAll(); await new Promise((r) => http.close(r)); } })));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await start({ port: Number(process.env.PORT) || 3000, data: process.env.DATA_DIR || undefined, origins: (process.env.ORIGINS ?? "").split(",").filter(Boolean) });
  console.log(`Open http://localhost:${s.port}`); for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, async () => { await s.stop(); process.exit(0); });
}
