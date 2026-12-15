import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/character_core/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@schema": path.resolve(
        __dirname,
        "../src/charactor_core/schemas/character-core.v1.schema.json",
      ),
    },
  },
  server: {
    fs: {
      allow: [path.resolve(__dirname, "..")],
    },
  },
});
