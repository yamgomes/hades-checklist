import lucide from "lucide-static";
import { readFile } from "node:fs/promises";
import { gods } from "./src/catalog/index.ts";

const customIcons: Readonly<Record<string, string | undefined>> = {
  Trident: `<path d="M12 21V3m-2.5 2.5L12 3l2.5 2.5M5 6v4a7 7 0 0 0 14 0V6M3 8l2-2 2 2m10 0 2-2 2 2"/>`,
  Wing: `<path d="M4 19c1-5 4-8 8-9 4-1 6-3 8-6 1 5-1 9-5 10 0 3-3 5-6 5Z"/><path d="M4 19c3-3 6-5 11-6"/>`,
  DivergingArrows: `<path d="M12 21V4M9 7l3-3 3 3m-3 14L4 10m0 4v-4h4m4 11 8-11m-4 0h4v4"/>`,
};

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
  "ArrowLeft",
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
  const customPaths = customIcons[name];
  if (customPaths)
    return `<symbol id="icon-${name}" viewBox="0 0 24 24">${customPaths}</symbol>`;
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
