import { randomUUID } from "node:crypto";
import { watch } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { injectIconSprite } from "./icon-sprite.js";

const assets = new Map([
  ["/", ["index.html", "text/html"]],
  ["/index.html", ["index.html", "text/html"]],
  ["/style.css", ["style.css", "text/css"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/planner.js", ["planner.js", "text/javascript"]],
  ["/planner-tasks.js", ["planner-tasks.js", "text/javascript"]],
  ["/planner-worker.js", ["planner-worker.js", "text/javascript"]],
  ["/data.js", ["data.js", "text/javascript"]]
]);

const port = Number(process.env.HADES_CHECKLIST_PORT ?? 4173);
const host = "127.0.0.1";
const dev = process.argv.includes("--dev");
const eventPath = "/__dev/events";
const clientPath = "/__dev/reload.js";
const clients = new Set();
const serverId = dev ? randomUUID() : "";

if (dev) {
  assets.set(clientPath, ["dev-reload.js", "text/javascript"]);
  const files = new Set([...assets.values()].map(([file]) => file));
  const changed = new Set();
  let pending;

  watch(new URL(".", import.meta.url), (_event, file) => {
    if (file && !files.has(file)) return;
    changed.add(file);
    clearTimeout(pending);
    pending = setTimeout(() => {
      const event = changed.size === 1 && changed.has("style.css") ? "css" : "reload";
      changed.clear();
      for (const client of clients) client.write(`event: ${event}\ndata: ${Date.now()}\n\n`);
    }, 100);
  });
}

createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  if (dev && path === eventPath) {
    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive"
    });
    response.write(`retry: 300\nevent: ready\ndata: ${serverId}\n\n`);
    clients.add(response);
    response.once("close", () => clients.delete(response));
    return;
  }

  const asset = assets.get(path);
  if (!asset) {
    response.writeHead(404).end("Página não encontrada.");
    return;
  }
  try {
    const [file, type] = asset;
    let body = await readFile(new URL(file, import.meta.url), "utf8");
    if (type === "text/html") {
      body = injectIconSprite(body);
      if (dev) body = body.replace("</body>", `  <script type="module" src="${clientPath}"></script>\n</body>`);
    }
    const headers = { "Content-Type": `${type}; charset=utf-8` };
    if (dev) headers["Cache-Control"] = "no-store";
    response.writeHead(200, headers);
    response.end(body);
  } catch {
    response.writeHead(500).end("Não foi possível carregar a página.");
  }
}).listen(port, host, () => {
  const address = `http://${host}:${port}`;
  console.log(dev ? `Códice das Bênçãos em ${address} (hot reload ativo)` : `Códice das Bênçãos em ${address}`);
});
