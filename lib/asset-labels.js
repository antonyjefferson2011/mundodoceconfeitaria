/* Rótulos em português para os assets do Studio.
   Serve para o script de catálogo e para a função /api/assets. */

export const ASSET_LABELS = {
  baubles: "Enfeites de árvore",
  bow: "Laço",
  "candy-cane": "Bengala doce",
  gift: "Presente",
  gingerbread: "Biscoito de gengibre",
  ornament: "Ornamento redondo",
  "pine-branch": "Ramo de pinheiro",
  ribbon: "Fita",
  snow: "Floco de neve",
  star: "Estrela",
  tree: "Árvore de Natal"
};

export function assetLabel(id) {
  const base = String(id || "");
  if (ASSET_LABELS[base]) return ASSET_LABELS[base];
  const text = base.replace(/[-_]+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : base;
}
