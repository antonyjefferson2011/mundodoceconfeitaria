/* ================================================================
   GET /api/assets
   Lista os assets que realmente existem no projeto, por categoria.
   Lê as pastas assets/ornaments, assets/backgrounds e assets/elements.
   Se a leitura do diretório não estiver disponível, usa o
   assets/manifest.json gerado por `npm run build:assets`.
   Nenhum caminho é inventado.
   ================================================================ */

import { readdir, readFile, stat } from "node:fs/promises";
import { join, basename, extname } from "node:path";
import { assetLabel } from "../lib/asset-labels.js";

const CATEGORIES = [
  { id: "ornaments", label: "Ornamentos", folder: "ornaments" },
  { id: "backgrounds", label: "Fundos", folder: "backgrounds" },
  { id: "elements", label: "Elementos", folder: "elements" }
];
const EXT = new Set([".svg", ".png", ".jpg", ".jpeg", ".webp"]);
const ROOT = process.cwd();

async function svgRatio(file) {
  try {
    const text = await readFile(file, "utf8");
    const vb = /viewBox\s*=\s*["']([^"']+)["']/i.exec(text);
    if (vb) {
      const p = vb[1].trim().split(/[\s,]+/).map(Number);
      if (p.length === 4 && p[2] > 0 && p[3] > 0) return Math.round((p[3] / p[2]) * 1000) / 1000;
    }
  } catch (e) { /* mantém 1 */ }
  return 1;
}

async function scan(folder) {
  const dir = join(ROOT, "assets", folder);
  let names = [];
  try { names = await readdir(dir); } catch (e) { return null; }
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
      label: assetLabel(id),
      file: `${folder}/${name}`,
      kind: ext === ".svg" ? "svg" : "image",
      ratio: ext === ".svg" ? await svgRatio(file) : 1,
      bytes: info.size
    });
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const assets = {};
  let live = false;
  for (const cat of CATEGORIES) {
    const list = await scan(cat.folder);
    if (list) live = true;
    assets[cat.id] = list || [];
  }

  if (!live) {
    // Ambiente sem acesso às pastas: usa o manifesto gerado no build.
    try {
      const raw = await readFile(join(ROOT, "assets", "manifest.json"), "utf8");
      const manifest = JSON.parse(raw);
      for (const cat of CATEGORIES) {
        if (manifest?.assets?.[cat.id]) assets[cat.id] = manifest.assets[cat.id];
      }
    } catch (e) { /* sem manifesto: devolve listas vazias */ }
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  return res.status(200).json({
    generatedAt: new Date().toISOString(),
    categories: CATEGORIES,
    assets
  });
}
