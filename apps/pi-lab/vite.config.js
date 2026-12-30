import { defineConfig } from "vite";
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";

// Keep the interpreter and standard library on the same origin, including in dist/.
const files = [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
];
const headers = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};
export default defineConfig({
  base: "./",
  resolve: { dedupe: ["react", "react-dom"] },
  plugins: [
    {
      name: "local-python",
      configResolved() {
        copyFileSync("node_modules/v86/build/v86.wasm", "public/linux/v86.wasm");
        mkdirSync("public/python", { recursive: true });
        for (const name of readdirSync("wheels"))
          if (name.endsWith(".whl"))
            copyFileSync("wheels/" + name, "public/python/" + name);
        for (const name of files)
          copyFileSync("node_modules/pyodide/" + name, "public/python/" + name);
      },
    },
  ],
  build: {
    rollupOptions: {
      input: { index: "index.html", shell: "shell.html" },
      output: {
        manualChunks(id) {
          if (id.includes("/three/build/three.core")) return "three-core";
          if (id.includes("/three/")) return "three";
          if (id.includes("/@codemirror/") || id.includes("/@lezer/"))
            return "editor";
        },
      },
    },
  },
  server: { headers },
  preview: { headers },
  worker: { format: "es" },
});
