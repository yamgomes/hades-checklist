import { copyFile, mkdir } from "node:fs/promises";

const assets = ["index.html", "style.css", "app.js", "planner.js", "data.js"];
const output = new URL("./dist/", import.meta.url);

await mkdir(output, { recursive: true });
await Promise.all(assets.map(asset => copyFile(new URL(asset, import.meta.url), new URL(asset, output))));
