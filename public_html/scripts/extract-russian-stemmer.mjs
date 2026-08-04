import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(
  process.env.USERPROFILE ?? "",
  ".cursor/projects/c-Progect-metaCalkulator/agent-tools/5f2e773d-18d0-4421-950a-dd7d7fb749ea.txt",
);
const lines = fs.readFileSync(sourcePath, "utf8").split(/\r?\n/);
const base = lines.slice(9, 535).join("\n");
const russian = lines.slice(15118, 15729).join("\n");
const out = `// Vendored Snowball Russian stemmer from jssnowball (ISC)
// https://github.com/mazko/jssnowball
// @ts-nocheck
/* eslint-disable */
${base}
${russian}

const russianStemmerInstance = new russianStemmer();

export function stemRussianWord(word: string): string {
  russianStemmerInstance.setCurrent$esjava$1(word);
  russianStemmerInstance.stem$esjava$0();
  return russianStemmerInstance.getCurrent$esjava$0();
}
`;

const target = path.join(__dirname, "../src/core/stem/snowball-russian.ts");
fs.writeFileSync(target, out);
console.log(`Wrote ${target} (${Buffer.byteLength(out)} bytes)`);
