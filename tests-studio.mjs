// Testes do Mundo Doce Studio (motor de composição, textos e ZIP)
// Rode junto: node tests.mjs && node tests-studio.mjs
import assert from "node:assert";
import { writeFileSync } from "node:fs";
import {
  W, H, SAFE, LAYOUTS, THEMES, OBJECTIVES,
  wrapText, coverRect, slugify, storyFilename, formatPrice, pickLayout, hashString,
  catalogGrid, CATALOG_STYLES, textStyleOpts, layoutById
} from "./js/studio-engine.js";
import { autoCopy, COPY } from "./js/studio-texts.js";
import { createZip, crc32 } from "./js/studio-zip.js";
import { buildCatalogHtml, safeLink, escapeHtml } from "./js/studio-catalog.js";

/* ---------- formato ---------- */
assert.equal(W, 1080);
assert.equal(H, 1920);
assert.equal(W / H, 9 / 16, "proporção 9:16");
assert(SAFE.top > 0 && SAFE.bottom < H, "área segura dentro da arte");
assert.equal(new Set(LAYOUTS.map(l => l.id)).size, LAYOUTS.length, "layouts únicos");
assert(LAYOUTS.length >= 6, "variedade de layouts");
assert.equal(THEMES.length, 13, "treze temas visuais");
assert.equal(OBJECTIVES.length, 5, "cinco objetivos");

/* ---------- recorte sem deformar ---------- */
const r = coverRect(4000, 3000, 1080, 1920, "center"); // foto horizontal
// o recorte tem a proporção do destino (9:16) e não estica a foto:
// ao desenhar o recorte em 1080×1920 a escala é a mesma nos dois eixos.
assert(Math.abs(r.sw / r.sh - 1080 / 1920) < 1e-9, "recorte na proporção do Story");
assert(r.sw <= 4000 + 1e-9 && r.sh <= 3000 + 1e-9, "recorte dentro da imagem");
assert(Math.abs(r.sw - 4000) < 1e-9 || Math.abs(r.sh - 3000) < 1e-9, "preenche todo o quadro");
assert(Math.abs((1080 / r.sw) - (1920 / r.sh)) < 1e-9, "mesma escala nos dois eixos (sem deformar)");
const rTop = coverRect(3000, 4000, 1080, 1920, "top");
assert.equal(rTop.sy, 0, "foco no topo");
const rBottom = coverRect(3000, 4000, 1080, 1920, "bottom");
assert(Math.abs((rBottom.sy + rBottom.sh) - 4000) < 1e-9, "foco na base");

/* ---------- quebra de texto ---------- */
const measure = text => String(text).length * 10;
const wrapped = wrapText(measure, "Um toque de doçura para o seu Natal", 100, 3);
assert(wrapped.lines.length <= 3);
wrapped.lines.forEach(l => assert(measure(l) <= 100, "linha cabe na largura"));
assert(wrapText(measure, "palavra gigantesca sem espacos", 40, 2).lines.every(l => measure(l) <= 40), "quebra palavras longas");
assert.equal(wrapText(measure, "", 100, 2).lines.length, 0);

/* ---------- nomes de arquivo ---------- */
assert.equal(slugify("Naked Cake Red Velvet"), "naked-cake-red-velvet");
assert.equal(slugify("Bolo de Natal — Ação!"), "bolo-de-natal-acao");
assert.equal(storyFilename(1), "story_01.png");
assert.equal(storyFilename(2, "Naked Cake"), "story_02_naked-cake.png");
assert.equal(storyFilename(12, "Bolo de Maracujá"), "story_12_bolo-de-maracuja.png");
assert.equal(storyFilename(3, "IMG_2024"), "story_03_img-2024.png");

assert.equal(formatPrice("120"), "R$ 120,00");
assert.equal(formatPrice("89,9"), "R$ 89,90");
assert.equal(formatPrice("R$ 150"), "R$ 150");
assert.equal(formatPrice(""), "");

/* ---------- layouts variam no lote e ao regenerar ---------- */
const batch = Array.from({ length: 8 }, (_, i) => pickLayout(i, 0));
assert.equal(new Set(batch).size, 8, "8 fotos → 8 layouts diferentes");
assert.notEqual(pickLayout(0, 0), pickLayout(0, 1), "regenerar troca o layout");
for (let i = 0; i < 20; i++) {
  assert(pickLayout(i, 1) >= 0 && pickLayout(i, 1) < LAYOUTS.length);
}

/* ---------- textos automáticos ---------- */
let used = new Set();
const copies = Array.from({ length: 6 }, (_, i) =>
  autoCopy({ objective: "divulgar", theme: "natal", seed: "foto-" + i, used }));
copies.forEach(c => {
  assert(c.title && c.title.length > 3, "título automático");
  assert(c.subtitle && c.subtitle.length > 3, "subtítulo automático");
  assert(c.cta, "CTA automático");
});
assert.equal(new Set(copies.map(c => c.title)).size, 6, "sem repetir título no lote");
assert.equal(new Set(copies.map(c => c.cta)).size >= 4, true, "CTA varia");

for (const o of OBJECTIVES) {
  const c = autoCopy({ objective: o.id, theme: "minimal", seed: "abc" });
  assert(c.title && c.subtitle && c.cta, "texto para objetivo " + o.id);
}
assert.equal(new Set(COPY.divulgar.titles).size, COPY.divulgar.titles.length);
const natalCopy = autoCopy({ objective: "sequencia", theme: "natal", seed: "x" });
assert(natalCopy.title.length > 0);
assert.equal(typeof hashString("abc"), "number");

/* ---------- ZIP real ---------- */
assert.equal(crc32(new TextEncoder().encode("123456789")), 0xCBF43926, "CRC32 padrão");

const png1 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
const png2 = new Uint8Array(5000).fill(7);
const zip = createZip([
  { name: "story_01.png", data: png1 },
  { name: "story_02_bolo-de-maracujá.png", data: png2 }
]);
assert.equal(zip[0], 0x50); assert.equal(zip[1], 0x4B); // PK
writeFileSync("/tmp/mundo-doce-test.zip", zip);
console.log(`ZIP de teste: ${zip.length} bytes`);
console.log("OK studio — layouts, textos, recorte, nomes e ZIP");

/* ---------- catálogo de bolos ---------- */
assert(LAYOUTS.length >= 10, "novos layouts comerciais");
assert(layoutById("cartaz") >= 0 && layoutById("banner") >= 0, "layout cartaz e faixa de festa");
assert.equal(CATALOG_STYLES.length, 6, "três estilos de catálogo");

const g1 = catalogGrid(1);
assert.equal(g1.cols, 1); assert.equal(g1.rows, 1);
const g4 = catalogGrid(4);
assert.equal(g4.cols, 2); assert.equal(g4.rows, 2); assert.equal(g4.cells.length, 4);
const g5 = catalogGrid(5);
assert.equal(g5.cols, 3); assert.equal(g5.rows, 2);
const g9 = catalogGrid(9);
assert.equal(g9.cols, 3); assert.equal(g9.rows, 3); assert.equal(g9.cells.length, 9);
assert.equal(catalogGrid(99).cells.length, 9, "no máximo 9 bolos");
for (const cell of g9.cells) {
  assert(cell.x >= SAFE.left - 1e-9 && cell.x + cell.w <= SAFE.right + 1e-9, "célula dentro da área segura");
  assert(cell.y >= SAFE.top && cell.y + cell.h <= SAFE.bottom + 1e-9, "linha dentro da área segura");
}

/* ---------- estilo de texto do editor ---------- */
const styled = textStyleOpts(
  { role: "title", x: 100, y: 200, size: 50, align: "left", maxWidth: 400 },
  { title: { scale: 1.5, color: "#FFFFFF", align: "center", dy: 20 } }
);
assert.equal(styled.size, 75);
assert.equal(styled.y, 220);
assert.equal(styled.align, "center");
assert.equal(styled.x, 300, "alinhamento central mantém a área de texto");
assert.equal(styled.color, "#FFFFFF");
assert.equal(textStyleOpts({ role: "title", x: 1, y: 2, size: 10 }, {}).size, 10);

/* ---------- catálogo HTML com links reais ---------- */
assert.equal(safeLink("javascript:alert(1)"), "", "bloqueia javascript:");
assert.equal(safeLink("http://exemplo.com/x"), "http://exemplo.com/x");
assert(safeLink("https://wa.me/5586999999999?text=Oi").startsWith("https://wa.me/"), "aceita WhatsApp");
assert.equal(escapeHtml('<b>"x"</b>'), "&lt;b&gt;&quot;x&quot;&lt;/b&gt;");
const html = buildCatalogHtml({
  title: "Nosso cardápio",
  subtitle: "Bolos de Natal",
  business: { whatsapp: "5586999785285", instagram: "mundo_doce_confeitariartesanal" },
  items: [
    { name: "Bolo de Chocolate", price: "R$ 90,00", link: "https://wa.me/5586999785285?text=Bolo", img: "data:image/jpeg;base64,AAA" },
    { name: "Bolo sem link", price: "" }
  ]
});
assert(html.includes("Bolo de Chocolate"), "nome no catálogo");
assert(html.includes("https://wa.me/5586999785285?text=Bolo"), "link informado aparece");
assert(!html.includes("Bolo%20sem%20link"), "não inventa link para quem não tem");
assert(html.includes("R$ 90,00"), "preço informado aparece");
assert(!html.includes("R$ 0,00"), "não inventa preço");
assert(html.indexOf("target=\"_blank\"") >= 0);
console.log("OK catálogo — grade adaptável, estilos e links");
