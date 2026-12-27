// Rebuilds src/demo/names.json from the hand-picked collection. Run from the repo root: npx tsx mobile/scripts/demo-names.ts
import { readFile, writeFile } from "node:fs/promises";
import { loadShortForms } from "../../scripts/ingest/shorten";

async function main() {
  const [txt, shorten] = await Promise.all([readFile("data/curated.txt", "utf8"), loadShortForms()]);
  const names = txt
    .split("\n")
    .filter((l) => l.trim() && !/^[#~]/.test(l))
    .map((l) => {
      const [name, gender, origin, pron, meaning, say] = l.split("|");
      return { id: name.toLowerCase(), name, gender, origin, pron, meaning, say: say || null, ...shorten(name, pron) };
    });
  await writeFile("mobile/src/demo/names.json", JSON.stringify(names));
  console.log(names.length, "names");
}
void main();
