import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { injectIconSprite } from "./icon-sprite.js";

const server = {
  host: "127.0.0.1",
  strictPort: true
};
const webPort = Number(process.env.HADES_CHECKLIST_PORT ?? 4173);

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [
    svelte(),
    { name: "lucide-sprite", transformIndexHtml: injectIconSprite }
  ],
  server: {
    ...server,
    port: mode === "desktop"
      ? Number(process.env.WAILS_VITE_PORT ?? 4174)
      : webPort,
    watch: { ignored: ["**/bin/**", "**/build/**", "**/src-tauri/**", "**/legacy/**"] },
    fs: {
      deny: [
        "**/bin/**", "**/build/**", "**/legacy/**", "**/src-tauri/**", ".env", ".env.*",
        "*.{crt,pem}", "**/.git/**"
      ]
    }
  },
  preview: { ...server, port: webPort }
}));
