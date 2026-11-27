import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { injectIconSprite } from "./icon-sprite.js";

const server = {
  host: "127.0.0.1",
  port: Number(process.env.HADES_CHECKLIST_PORT ?? 4173),
  strictPort: true
};

export default defineConfig({
  base: "./",
  plugins: [
    svelte(),
    { name: "lucide-sprite", transformIndexHtml: injectIconSprite }
  ],
  server: {
    ...server,
    watch: { ignored: ["**/src-tauri/**", "**/legacy/**"] },
    fs: {
      deny: [
        "**/legacy/**", "**/src-tauri/**", ".env", ".env.*",
        "*.{crt,pem}", "**/.git/**"
      ]
    }
  },
  preview: server
});
