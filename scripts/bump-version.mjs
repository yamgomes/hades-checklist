import { execFileSync } from "node:child_process";
import console from "node:console";
import { readFileSync, writeFileSync } from "node:fs";
import { argv, exit } from "node:process";
import { URL } from "node:url";

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

const committing = argv.includes("--commit");
const changedPaths = committing
  ? git([
      "diff",
      "--cached",
      "--name-only",
      "-z",
    ])
  : "";
if (committing && !changedPaths) exit(0);

const packageFile = new URL("../package.json", import.meta.url);
const { version: currentVersion } = JSON.parse(
  readFileSync(packageFile, "utf8"),
);
const versionParts = /^(\d+)\.(\d+)\.(\d+)$/.exec(currentVersion);
if (!versionParts) {
  throw new Error(`Versão inválida em package.json: ${currentVersion}`);
}

const [
  ,
  major,
  minor,
  patch,
] = versionParts;
const parentVersion = committing
  ? JSON.parse(
      git([
        "show",
        "HEAD:package.json",
      ]),
    ).version
  : currentVersion;
// Reuse a version that is already staged when a commit is retried.
const version =
  currentVersion === parentVersion
    ? `${major}.${minor}.${Number(patch) + 1}`
    : currentVersion;
const windowsVersion = `${version}.0`;

const versionFields = [
  [
    "package.json",
    [
      [
        /^( {2}"version": ")[^"]+/m,
        version,
      ],
    ],
  ],
  [
    "package-lock.json",
    [
      [
        /^( {2}"version": ")[^"]+/m,
        version,
      ],
      [
        /^( {4}"": \{\r?\n {6}"name": "[^"]+",\r?\n {6}"version": ")[^"]+/m,
        version,
      ],
    ],
  ],
  [
    "build/windows/info.json",
    [
      [
        /("file_version": ")[^"]+/,
        windowsVersion,
      ],
      [
        /("ProductVersion": ")[^"]+/,
        version,
      ],
      [
        /("FileVersion": ")[^"]+/,
        version,
      ],
    ],
  ],
  [
    "build/windows/app.manifest",
    [
      [
        /(<assemblyIdentity\b[^>]*\bname="app\.hadeschecklist\.codice\.wails"[^>]*\bversion=")[^"]+/,
        windowsVersion,
      ],
    ],
  ],
  [
    "build/windows/installer.nsi",
    [
      [
        /^(!define VERSION ")[^"]+/m,
        version,
      ],
    ],
  ],
];

const versionPaths = versionFields.map(([path]) => path);
if (
  committing &&
  git([
    "diff",
    "--name-only",
    "-z",
    "--",
    ...versionPaths,
  ])
) {
  throw new Error(
    "Inclua no commit as alterações pendentes nos arquivos de versão antes de continuar.",
  );
}

const updates = versionFields.map(
  ([
    path,
    fields,
  ]) => {
    const file = new URL(`../${path}`, import.meta.url);
    let contents = readFileSync(file, "utf8");

    for (const [
      field,
      value,
    ] of fields) {
      if (!field.test(contents)) {
        throw new Error(`Campo de versão ausente em ${path}: ${field}`);
      }
      contents = contents.replace(field, (_match, prefix) => prefix + value);
    }

    return { file, contents };
  },
);

for (const { file, contents } of updates) {
  writeFileSync(file, contents);
}

if (committing)
  git([
    "add",
    "--",
    ...versionPaths,
  ]);

console.log(`Versão do aplicativo: ${currentVersion} → ${version}`);
