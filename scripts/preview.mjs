import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve("out");
const port = Number(process.env.PORT ?? 3000);
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

if (!(await stat(resolve(root, "index.html")).catch(() => null))?.isFile()) {
  console.error("Run npm run build before previewing the static export.");
  process.exit(1);
}

createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname);
    let file = resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + sep)) {
      response.writeHead(403).end();
      return;
    }
    let info = await stat(file).catch(() => null);
    if (info?.isDirectory()) {
      if (!pathname.endsWith("/")) {
        response.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
        return;
      }
      file = resolve(file, "index.html");
      info = await stat(file).catch(() => null);
    }
    const status = info?.isFile() ? 200 : 404;
    if (status === 404) file = resolve(root, "404.html");
    response.setHeader("Content-Type", types[extname(file)] ?? "application/octet-stream");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.writeHead(status);
    if (request.method === "HEAD") response.end();
    else createReadStream(file).on("error", () => response.end()).pipe(response);
  } catch {
    if (!response.headersSent) response.writeHead(400);
    response.end();
  }
}).listen(port, "127.0.0.1", () => console.log(`Local preview http://127.0.0.1:${port}`));
