import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  clearScreen: false,
  // Tauri expects this port (see `devUrl` in tauri.conf.json)
  server: { port: 1430, strictPort: true, watch: { ignored: ["**/src-tauri/**", "**/target/**"] } },
});
