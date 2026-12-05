/* ================================================================
   Catálogo de assets do Mundo Doce Studio
   Varre as pastas reais e escreve assets/manifest.json.
   Rodar depois de adicionar/remover arquivos:

     npm run build:assets     (ou: node scripts/build-assets.mjs)

   Nada é inventado: só entram no manifesto os arquivos que existem.
   ================================================================ */

import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { join, extname, basename } from "node:path";
import { assetLabel } from "../lib/asset-labels.js";

const ROOT = new URL("..", import.meta.url).pathname;
const ASSETS = join(ROOT, "assets");
const CATEGORIES = [
  { id: "ornaments", label: "Ornamentos", folder: "ornaments" },
  { id: "backgrounds", label: "Fundos", folder: "backgrounds" },
  { id: "elements", label: "Elementos", folder: "elements" }
];
const EXT = new Set([".svg", ".png", ".jpg", ".jpeg", ".webp"]);

const labelFor = name => assetLabel(name);

async function svgRatio(file) {
  try {
    const text = await readFile(file, "utf8");
    const vb = /viewBox\s*=\s*["']([^"']+)["']/i.exec(text);
    if (vb) {
      const parts = vb[1].trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        return Math.round((parts[3] / parts[2]) * 1000) / 1000;
      }
    }
  } catch (e) { /* arquivo ilegível: mantém proporção 1 */ }
  return 1;
}

async function scan(folder) {
  const dir = join(ASSETS, folder);
  let names = [];
  try {
    names = await readdir(dir);
  } catch (e) {
    return [];
  }
  const out = [];
  for (const name of names.sort((a, b) => a.localeCompare(b, "pt-BR"))) {
    if (name.startsWith(".") || /^LEIA-ME/i.test(name) || /^readme/i.test(name)) continue;
    const ext = extname(name).toLowerCase();
    if (!EXT.has(ext)) continue;
    const file = join(dir, name);
    const info = await stat(file).catch(() => null);
    if (!info || !info.isFile()) continue;
    const id = basename(name, extname(name));
    out.push({
      id,
      label: labelFor(id),
      file: `${folder}/${name}`,
      kind: ext === ".svg" ? "svg" : "image",
      ratio: ext === ".svg" ? await svgRatio(file) : 1,
      bytes: info.size
    });
  }
  return out;
}

async function main() {
  const categories = {};
  for (const cat of CATEGORIES) {
    categories[cat.id] = await scan(cat.folder);
  }
  const manifest = {
    generatedAt: new Date().toISOString(),
    categories: CATEGORIES.map(cat => ({ id: cat.id, label: cat.label, folder: cat.folder })),
    assets: categories
  };
  await writeFile(join(ASSETS, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  const total = Object.values(categories).reduce((n, list) => n + list.length, 0);
  const detail = Object.entries(categories).map(([key, list]) => `${key}: ${list.length}`).join(" · ");
  console.log(`assets/manifest.json atualizado — ${total} arquivo(s) (${detail})`);
}

main().catch(err => {
  console.error("Falha ao montar o catálogo de assets:", err.message);
  process.exit(1);
});
