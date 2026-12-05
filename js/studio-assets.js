/* ================================================================
   Mundo Doce Studio — biblioteca de assets do projeto
   Lê assets/manifest.json (gerado por scripts/build-assets.mjs) ou
   /api/assets (leitura ao vivo na Vercel) e carrega as imagens reais.
   Nunca inventa caminhos: o que não existe não entra na lista.
   ================================================================ */

import { loadImage } from "./studio-engine.js";

const BASE = "../assets/";
const CACHE = new Map();

function normalizeManifest(raw) {
  if (!raw || typeof raw !== "object") return null;
  const assets = raw.assets && typeof raw.assets === "object" ? raw.assets : null;
  if (!assets) return null;
  const out = { generatedAt: raw.generatedAt || "", assets: {} };
  for (const key of ["ornaments", "backgrounds", "elements"]) {
    const list = Array.isArray(assets[key]) ? assets[key] : [];
    out.assets[key] = list
      .filter(a => a && a.id && a.file)
      .map(a => ({
        id: String(a.id),
        label: String(a.label || a.id),
        file: String(a.file),
        kind: a.kind === "svg" ? "svg" : "image",
        ratio: Number(a.ratio) > 0 ? Number(a.ratio) : 1
      }));
  }
  return out;
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error("manifest");
  return res.json();
}

/** Catálogo por categoria. Tenta a API (ao vivo) e depois o manifesto. */
export async function loadAssetManifest() {
  const candidates = ["../api/assets", BASE + "manifest.json"];
  for (const url of candidates) {
    try {
      const manifest = normalizeManifest(await fetchJson(url));
      if (manifest) return manifest;
    } catch (e) { /* tenta o próximo */ }
  }
  return { generatedAt: "", assets: { ornaments: [], backgrounds: [], elements: [] } };
}

function svgToImage(text, rasterWidth = 900) {
  return new Promise((resolve, reject) => {
    const vb = /viewBox\s*=\s*["']([^"']+)["']/i.exec(text);
    let ratio = 1;
    if (vb) {
      const p = vb[1].trim().split(/[\s,]+/).map(Number);
      if (p.length === 4 && p[2] > 0 && p[3] > 0) ratio = p[3] / p[2];
    }
    const w = rasterWidth;
    const h = Math.max(1, Math.round(w * ratio));
    const sized = text.replace(/<svg([^>]*)>/i, (m, attrs) => {
      const clean = attrs.replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, "");
      return `<svg${clean} width="${w}" height="${h}">`;
    });
    const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => resolve({ img, ratio });
    img.onerror = () => reject(new Error("svg"));
    img.src = url;
  });
}

async function loadOne(asset) {
  if (CACHE.has(asset.file)) return CACHE.get(asset.file);
  const promise = (async () => {
    if (asset.kind === "svg") {
      const res = await fetch(BASE + asset.file);
      if (!res.ok) throw new Error("asset");
      const text = await res.text();
      const loaded = await svgToImage(text);
      return { ...asset, ...loaded };
    }
    const img = await loadImage(BASE + asset.file);
    return { ...asset, img, ratio: (img.naturalHeight || img.height) / (img.naturalWidth || img.width) };
  })().catch(() => null);
  CACHE.set(asset.file, promise);
  return promise;
}

/**
 * Carrega uma categoria inteira. Devolve { list, byId } onde cada item
 * tem { id, label, img, ratio, file } com a imagem já pronta.
 */
export async function loadAssetCategory(manifest, category) {
  const list = manifest?.assets?.[category] || [];
  const loaded = await Promise.all(list.map(loadOne));
  const ok = loaded.filter(Boolean);
  const byId = {};
  ok.forEach(asset => { byId[asset.id] = asset; });
  return { list: ok, byId };
}

/** Lista enxuta para mandar ao Gemini (sem imagens, só ids e rótulos). */
export function manifestForPrompt(manifest) {
  const out = { ornaments: [], backgrounds: [], elements: [] };
  for (const key of Object.keys(out)) {
    out[key] = (manifest?.assets?.[key] || []).map(a => ({ id: a.id, label: a.label }));
  }
  return out;
}
