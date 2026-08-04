import { execSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const outputDir = join(root, "ready-site");
const htaccessTemplate = join(root, "hosting-templates", ".htaccess");

execSync("npm run build", { cwd: root, stdio: "inherit" });

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });
cpSync(distDir, outputDir, { recursive: true });
cpSync(htaccessTemplate, join(outputDir, ".htaccess"));

const deployNote = `Meta Calculator — готовый сайт для загрузки на хостинг
Собрано: ${new Date().toISOString().slice(0, 10)}

Загрузите ВСЁ содержимое этой папки в document root сайта на Beget
(обычно public_html основного домена или public_html дополнительного сайта).

Node.js, PHP и база данных не требуются для калькулятора фраз.

Файлы:
  index.html     — главная страница
  assets/        — JS и CSS после сборки Vite
  .htaccess      — UTF-8, кэш, SPA-fallback (/checklist, /cluster-meta-report)

Внимание: аудит сайта, gap, SEO-чеклист (+ PDF), meta по кластерам требуют Node.js API.
На статическом хостинге работает только калькулятор фраз.
Полный функционал: npm start на VPS — docs/runbooks/deploy-node.md
Статика Beget: docs/runbooks/deploy-beget.md
`;

writeFileSync(join(outputDir, "DEPLOY.txt"), deployNote, "utf8");

const gitignorePath = join(root, ".gitignore");
const gitignore = readFileSync(gitignorePath, "utf8");
if (!gitignore.includes("dist/")) {
  writeFileSync(gitignorePath, `${gitignore.trimEnd()}\ndist/\n`, "utf8");
}

console.log(`Ready site: ${outputDir}`);
