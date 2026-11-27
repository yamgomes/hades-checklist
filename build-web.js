import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { injectIconSprite } from "./icon-sprite.js";

const assets = ["style.css", "app.js", "planner.js", "planner-tasks.js", "planner-worker.js", "data.js"];
const output = new URL("./dist/", import.meta.url);
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL("index.html", output), injectIconSprite(html)),
  ...assets.map(asset => copyFile(new URL(asset, import.meta.url), new URL(asset, output)))
]);
