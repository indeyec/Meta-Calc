import { copyFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "/",
  plugins: [
    {
      name: "positon-trailing-slash",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/positon") {
            res.writeHead(308, { Location: "/positon/" });
            res.end();
            return;
          }
          next();
        });
      },
    },
    {
      name: "copy-base-minus-phrases",
      closeBundle() {
        const source = resolve(projectRoot, "base-minus-phrases.txt");
        const target = resolve(projectRoot, "dist/base-minus-phrases.txt");
        if (existsSync(source)) {
          copyFileSync(source, target);
        }
      },
    },
  ],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3001",
        changeOrigin: true,
      },
      "/positon": {
        target: "http://127.0.0.1:3002",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/positon/, "") || "/",
      },
    },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    emptyOutDir: true,
    sourcemap: false,
  },
  test: {
    globals: false,
    environment: "happy-dom",
    include: ["src/**/*.test.ts", "server/**/*.test.ts", "shared/**/*.test.ts"],
    exclude: ["positon/**", "node_modules/**", "dist/**"],
    environmentMatchGlobs: [
      ["server/**", "node"],
      ["shared/**", "node"],
    ],
  },
});
