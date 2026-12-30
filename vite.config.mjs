import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"

// El formato IIFE permite abrir index.html directamente desde el disco.
export default defineConfig({
  plugins: [vue()],
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "public/generated",
    lib: {
      entry: "src/main.js",
      name: "VizAdor",
      formats: ["iife"],
      fileName: () => "app.js",
      cssFileName: "bootstrap"
    }
  }
})
