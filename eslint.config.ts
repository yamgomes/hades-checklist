import js from "@eslint/js";
import svelte from "eslint-plugin-svelte";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    "dist/",
    "bin/",
    ".npm-cache/",
    "legacy/",
  ]),
  js.configs.recommended,
  {
    files: [
      "**/*.ts",
      "**/*.svelte",
    ],
    extends: [ts.configs.recommended],
  },
  svelte.configs.recommended,
  {
    files: [
      "src/**/*.svelte",
      "src/**/*.ts",
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    files: [
      "*.js",
      "*.ts",
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: [
      "**/*.svelte",
      "**/*.svelte.ts",
    ],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
);
