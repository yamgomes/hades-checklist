import lucide from "lucide-static";
import { readFile } from "node:fs/promises";
import { gods } from "./src/catalog/index.ts";

const names = new Set([
  ...Object.values(gods).map(
    ([
      ,
      icon,
    ]) => icon,
  ),
  "BookOpen",
  "Check",
  "Coins",
  "DoorOpen",
  "Globe",
  "Hammer",
  "MapPin",
  "ArrowRight",
  "Play",
  "Repeat2",
  "Route",
  "Settings",
  "Shuffle",
  "Skull",
  "Sparkles",
  "Store",
  "SunMoon",
  "X",
]);
const license = await readFile(
  new URL("./LICENSE", import.meta.resolve("lucide-static/package.json")),
  "utf8",
);
const symbols = Array.from(names, (name) => {
  const svg = lucide[name as keyof typeof lucide];
  if (!svg) throw new Error(`Ícone Lucide desconhecido: ${name}`);
  const paths = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
  return `<symbol id="icon-${name}" viewBox="0 0 24 24">${paths}</symbol>`;
}).join("\n");

export function injectIconSprite(html: string) {
  return html.replace(
    "<!-- icon-sprite -->",
    () =>
      `<!--\n${license}-->\n<svg xmlns="http://www.w3.org/2000/svg" hidden aria-hidden="true">${symbols}</svg>`,
  );
}
