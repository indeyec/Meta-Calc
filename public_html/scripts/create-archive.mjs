#!/usr/bin/env node
import {
  createHash,
} from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const archivesDir = join(projectRoot, ".scratch", "archives");
const stamp = new Date().toISOString().slice(0, 10);
const archiveBaseName = `metaCalkulator-${stamp}`;
const archivePath = join(archivesDir, `${archiveBaseName}.zip`);

const EXCLUDE_PATTERNS = [
  "node_modules",
  "dist",
  "ready-site",
  "hosting",
  ".scratch",
  ".env",
  ".env.local",
  ".env.*.local",
  "positon/data",
  "positon/node_modules",
  "positon/dist",
  "*.db",
  ".DS_Store",
];

function listFiles(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    const relPath = relative(projectRoot, fullPath).replaceAll("\\", "/");

    if (EXCLUDE_PATTERNS.some((pattern) => matchesExclude(relPath, pattern))) {
      continue;
    }

    if (entry.isDirectory()) {
      listFiles(fullPath, files);
      continue;
    }

    if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

function matchesExclude(relPath, pattern) {
  if (pattern.startsWith("*.")) {
    return relPath.endsWith(pattern.slice(1));
  }

  if (pattern.includes("*")) {
    const regex = new RegExp(
      `^${pattern.replaceAll(".", "\\.").replaceAll("*", ".*")}$`,
    );
    return regex.test(relPath) || relPath.split("/").some((part) => regex.test(part));
  }

  return (
    relPath === pattern ||
    relPath.startsWith(`${pattern}/`) ||
    relPath.split("/").includes(pattern)
  );
}

function sha256File(filePath) {
  const hash = createHash("sha256");
  hash.update(readFileSync(filePath));
  return hash.digest("hex");
}

function ensureArchivesDir() {
  mkdirSync(archivesDir, { recursive: true });
}

function writeManifest(fileCount) {
  const manifest = {
    createdAt: new Date().toISOString(),
    project: "metaCalkulator",
    archiveFile: relative(projectRoot, archivePath).replaceAll("\\", "/"),
    fileCount,
    excluded: EXCLUDE_PATTERNS,
    restore: [
      "npm install",
      "npm run positon:install",
      "copy .env.example to .env (root) and positon/.env.example to positon/.env",
      "npm run build",
      "npm run positon:build",
      "npm start",
    ],
    docs: "docs/runbooks/archive-project.md",
  };

  const manifestPath = join(archivesDir, `${archiveBaseName}.manifest.json`);
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  return manifestPath;
}

function copyFilesToStaging(files, stagingRoot) {
  rmSync(stagingRoot, { recursive: true, force: true });
  mkdirSync(stagingRoot, { recursive: true });

  for (const file of files) {
    const relPath = relative(projectRoot, file);
    const target = join(stagingRoot, relPath);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
  }
}

function createZipWithPowerShell(stagingRoot) {
  if (existsSync(archivePath)) {
    rmSync(archivePath, { force: true });
  }

  const psScript = [
    `$ErrorActionPreference = 'Stop'`,
    `Compress-Archive -LiteralPath '${stagingRoot.replaceAll("'", "''")}' -DestinationPath '${archivePath.replaceAll("'", "''")}' -Force`,
  ].join("; ");

  const result = spawnSync(
    "powershell",
    ["-NoProfile", "-Command", psScript],
    { stdio: "inherit" },
  );

  if (result.status !== 0) {
    throw new Error("Compress-Archive failed");
  }
}

function createZipWithTar(files) {
  const listPath = join(archivesDir, `${archiveBaseName}.files.txt`);
  const relativeFiles = files.map((file) =>
    relative(projectRoot, file).replaceAll("\\", "/"),
  );
  writeFileSync(listPath, `${relativeFiles.join("\n")}\n`, "utf8");

  if (existsSync(archivePath)) {
    rmSync(archivePath, { force: true });
  }

  const args = [
    "-acf",
    archivePath,
    "--files-from",
    listPath,
    "-C",
    projectRoot,
  ];

  const result = spawnSync("tar", args, {
    cwd: projectRoot,
    stdio: "inherit",
  });

  if (result.status !== 0) {
    throw new Error("tar failed to create archive");
  }
}

function createArchive(files) {
  const stagingRoot = join(archivesDir, "staging", archiveBaseName);

  if (process.platform === "win32") {
    copyFilesToStaging(files, stagingRoot);
    try {
      createZipWithPowerShell(stagingRoot);
    } finally {
      rmSync(join(archivesDir, "staging"), { recursive: true, force: true });
    }
    return;
  }

  createZipWithTar(files);
}

function printSummary(manifestPath) {
  const sizeMb = (statSync(archivePath).size / (1024 * 1024)).toFixed(2);
  const checksum = sha256File(archivePath);

  console.log("");
  console.log("Archive ready:");
  console.log(`  ${archivePath}`);
  console.log(`  size: ${sizeMb} MB`);
  console.log(`  sha256: ${checksum}`);
  console.log(`  manifest: ${manifestPath}`);
}

function main() {
  ensureArchivesDir();

  if (existsSync(archivePath)) {
    console.log(`Removing existing archive: ${archivePath}`);
  }

  const files = listFiles(projectRoot).sort();
  if (files.length === 0) {
    throw new Error("No files selected for archive");
  }

  const manifestPath = writeManifest(files.length);
  createArchive(files);
  printSummary(manifestPath);

  const checksumPath = join(archivesDir, `${archiveBaseName}.sha256`);
  const checksum = sha256File(archivePath);
  writeFileSync(checksumPath, `${checksum}  ${archiveBaseName}.zip\n`, "utf8");
}

main();
