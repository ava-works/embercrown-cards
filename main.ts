// Hand-in program: copies game/ and screenshots/ to the output directory
// and writes dossier.json with the kit's buildDossier. Deterministic:
// the same repository always produces the same bytes.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = import.meta.dirname;
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
// Clear the contents, never the output directory itself: in the grader
// /output is a mount point and removing it fails.
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`dossier.json written (${dossier.length} bytes)`);
