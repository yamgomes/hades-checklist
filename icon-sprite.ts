import lucide from "lucide-static";
import { readFile } from "node:fs/promises";
import { gods, keepsakeIcons } from "./src/catalog/index.ts";

const customIcons: Readonly<Record<string, string | undefined>> = {
  Trident: `<path d="M12 21V3m-2.5 2.5L12 3l2.5 2.5M5 6v4a7 7 0 0 0 14 0V6M3 8l2-2 2 2m10 0 2-2 2 2"/>`,
  Wing: `<path d="M4 19c1-5 4-8 8-9 4-1 6-3 8-6 1 5-1 9-5 10 0 3-3 5-6 5Z"/><path d="M4 19c3-3 6-5 11-6"/>`,
  DivergingArrows: `<path d="M12 21V4M9 7l3-3 3 3m-3 14L4 10m0 4v-4h4m4 11 8-11m-4 0h4v4"/>`,
  Arrowhead: `<path d="m12 2 6 12-6 8-6-8 6-12Zm0 0v20"/>`,
  Cornucopia: `<ellipse cx="6" cy="13" rx="3" ry="6"/><path d="M6 7c5-.5 8 4 11 3 2-.5 3-2.5 2-5 4 3 4 8-1 12-3 2.5-8 3-12 2m6-10c2 2 2 6 0 10"/>`,
  SignetRing: `<rect x="5" y="6" width="14" height="12" rx="3"/><path d="M8 6l1-4h6l1 4M8 18l1 4h6l1-4m-3-9-3 3h4l-3 3"/>`,
  OwlHead: `<path d="M3 11V4l4 3a12 12 0 0 1 10 0l4-3v7a9 9 0 0 1-18 0Z"/><circle cx="8.5" cy="11.5" r="1.5"/><circle cx="15.5" cy="11.5" r="1.5"/><path d="m10.5 15 1.5 2 1.5-2"/>`,
  RoseBud: `<path d="M6 6c0 5 2 8 6 8s6-3 6-8c-2 0-3 .5-4 1.5M6 6c2 0 4 1 6 3 1-1 2-2 2-3.5C14 4 13 3 11.5 3 10 3 9 4 9 5.5M12 14v8m0-2c0-3 2.5-4 6-4-.5 2.5-3 4-6 4Z"/>`,
};

const names = new Set(
  [
    ...Object.values(gods).map(
      ([
        ,
        icon,
      ]) => icon,
    ),
    ...Object.values(keepsakeIcons),
    "BookOpen",
    "Check",
    "Coins",
    "DoorOpen",
    "Globe",
    "Hammer",
    "History",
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
  ].filter((name) => name !== undefined),
);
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
