// Testes do Gerar em massa (plano de arte, edições e catálogo de assets)
// Rode: node tests-mass.mjs
import assert from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import {
  FORMATS, FORMAT_IDS, THEME_HINTS, normalizePlan, applyPlanEdits,
  planIsUsable, planSignature, hexColor, formatById
} from "./lib/composition.js";

/* ---------- formatos ---------- */
assert.deepEqual(FORMAT_IDS, ["story", "post", "promo"]);
assert.equal(FORMATS.story.w / FORMATS.story.h, 9 / 16, "story 9:16");
assert.equal(FORMATS.post.w, FORMATS.post.h, "post quadrado");
assert(FORMATS.promo.w / FORMATS.promo.h > 0.79 && FORMATS.promo.w / FORMATS.promo.h < 0.81, "post 4:5");
for (const id of FORMAT_IDS) {
  const f = formatById(id);
  assert(f.safe.left > 0 && f.safe.right < f.w && f.safe.top > 0 && f.safe.bottom < f.h, "área segura dentro do quadro " + id);
}
assert.equal(hexColor("#ABCDEF"), "#abcdef");
assert.equal(hexColor("vermelho", "#123456"), "#123456");
assert(THEME_HINTS.length >= 10);

/* ---------- plano mínimo ---------- */
const base = {
  concept: "Foto inteira",
  format: "story",
  bg: { type: "gradient", from: "#FBF4E7", to: "#F1E2CB", angle: 145, texture: "dots" },
  photo: { x: 0.5, y: 0.38, w: 0.9, h: 0.5, shape: "arch", radius: 30, focus: "center", shadow: true },
  texts: [
    { role: "title", text: "Um toque de doçura", x: 0.5, y: 0.68, w: 0.84, size: 76, align: "center", color: "#1E3A2F" },
    { role: "cta", text: "Faça sua encomenda", x: 0.5, y: 0.8, w: 0.6, size: 26, align: "center", pill: true }
  ],
  ornaments: [{ id: "star", x: 0.9, y: 0.1, size: 0.1, rotate: -8, opacity: 1 }],
  branding: { logo: true, footer: true }
};

const plan = normalizePlan(base, { assets: ["star", "bow"], format: "story" });
assert(planIsUsable(plan));
assert.equal(plan.format, "story");
assert.equal(plan.texts.length, 2);
assert.equal(plan.texts[0].role, "title");
assert.equal(plan.ornaments.length, 1);
assert.equal(plan.ornaments[0].id, "star");
assert.equal(plan.bg.texture, "dots");

/* ---------- nada de valores absurdos ---------- */
const wild = normalizePlan({
  concept: "  conceito   gigante   ",
  format: "inexistente",
  bg: { from: "javascript:alert(1)" },
  photo: { x: 99, y: -99, w: 0, h: 9, shape: "triangulo" },
  texts: [
    { role: "hack", text: "  texto   com   espaços  ", x: -5, y: 40, w: 0, size: 900, align: "justify", maxLines: 99 },
    { role: "title", text: "Segundo vira título", x: 2, y: 2 }
  ],
  ornaments: [{ id: "nao-existe", x: 0.5, y: 0.5 }, { id: "bow", x: 0.5, y: 0.5 }]
}, { assets: ["star", "bow"], format: "post" });

assert.equal(wild.format, "post", "formato inválido cai no pedido");
assert.equal(wild.bg.from, "#fbf4e7", "cor inválida vira a do tema");
assert.equal(wild.photo.shape, "rect");
assert(wild.photo.x <= 1.15 && wild.photo.y >= -0.15, "foto dentro do limite");
assert.equal(wild.photo.w >= 0.15, true);
assert.equal(wild.texts.length, 1, "um texto por papel (duplicados são ignorados)");
assert.equal(wild.texts[0].text, "texto com espaços");
assert.equal(wild.texts[0].role, "title", "garante um título");
assert(wild.texts[0].size <= 190, "tamanho limitado");
assert.equal(wild.texts[0].maxLines <= 5, true);
assert.deepEqual(wild.ornaments.map(o => o.id), ["bow"], "só assets existentes");

/* ---------- um texto por papel ---------- */
const dup = normalizePlan({
  format: "story",
  texts: [
    { role: "title", text: "Primeiro" },
    { role: "title", text: "Segundo" },
    { role: "subtitle", text: "Apoio" }
  ]
}, { assets: [] });
assert.equal(dup.texts.length, 2);
assert.equal(dup.texts[0].text, "Primeiro");

/* ---------- edições do editor ---------- */
const edited = applyPlanEdits(plan, {
  overrideTexts: { title: "Novo título" },
  hiddenTexts: { cta: true },
  style: { title: { color: "#9B2230", scale: 1.5, dx: 54, dy: -96, align: "left" } },
  priceOverride: "89,90",
  showPrice: true
});
assert.equal(edited.texts.find(t => t.role === "title").text, "Novo título");
assert.equal(edited.texts.find(t => t.role === "title").color, "#9b2230");
assert.equal(edited.texts.find(t => t.role === "title").size, Math.round(76 * 1.5));
assert.equal(edited.texts.find(t => t.role === "title").x, 0.55, "arraste horizontal em fração do quadro");
assert.equal(edited.texts.find(t => t.role === "title").y, 0.63, "arraste vertical em fração da altura");
assert.equal(edited.texts.find(t => t.role === "title").align, "left");
assert(!edited.texts.some(t => t.role === "cta"), "texto oculto sai da arte");
assert.equal(edited.texts.find(t => t.role === "price").text, "89,90");
assert.equal(plan.texts[0].text, "Um toque de doçura", "plano original não é alterado");

const noPrice = applyPlanEdits(edited, { showPrice: false });
assert(!noPrice.texts.some(t => t.role === "price"));

const extra = applyPlanEdits(plan, { extras: [{ text: "Feito no dia", size: 30, x: 0.2, y: 0.9, align: "left" }] });
assert(extra.texts.some(t => t.role === "extra" && t.text === "Feito no dia"));

/* ---------- assinatura evita cópias ---------- */
const a = normalizePlan(base, { assets: ["star", "bow"] });
const b = normalizePlan({ ...base, bg: { ...base.bg, from: "#FF0000" } }, { assets: ["star", "bow"] });
const c = normalizePlan({
  ...base,
  texts: base.texts.map(t => ({ ...t, x: t.role === "title" ? 0.18 : t.x, align: "left" })),
  photo: { ...base.photo, x: 0.42, shape: "circle" }
}, { assets: ["star", "bow"] });
assert.notEqual(planSignature(a), planSignature(c), "mudar estrutura muda a assinatura");
assert(planSignature(a) !== "");

/* ---------- catálogo de assets é o real ---------- */
const manifest = JSON.parse(readFileSync(new URL("./assets/manifest.json", import.meta.url), "utf8"));
const ornamentsDir = readdirSync(new URL("./assets/ornaments", import.meta.url))
  .filter(n => /\.svg$/i.test(n))
  .map(n => n.replace(/\.svg$/i, ""))
  .sort();
assert.deepEqual(manifest.assets.ornaments.map(a => a.id).sort(), ornamentsDir, "manifesto lista os arquivos que existem");
for (const item of manifest.assets.ornaments) {
  assert(item.file === "ornaments/" + item.id + ".svg");
  assert(item.label && item.label.length > 0);
  assert(item.ratio > 0);
}
for (const key of ["backgrounds", "elements"]) {
  assert(Array.isArray(manifest.assets[key]), key + " tem lista (mesmo vazia)");
}

console.log(`OK massa — formatos, plano, edições e ${manifest.assets.ornaments.length} assets reais`);
