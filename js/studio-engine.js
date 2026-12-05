/* ================================================================
   Mundo Doce Studio — motor de composição (Canvas 2D)
   Gera artes verticais 1080 × 1920 (9:16) prontas para Stories.
   Sem dependências externas, sem servidor: tudo no navegador.
   ================================================================ */

export const W = 1080;
export const H = 1920;

// Área segura: topo (barra de progresso do Instagram) e base (legenda/ações)
export const SAFE = { left: 84, right: 996, top: 236, bottom: 1620 };

const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';
const LIGHT = "#FFFDF8";

/* ---------------- temas ---------------- */
export const THEMES = [
  {
    id: "natal", label: "Natal Mundo Doce", kicker: "Natal Mundo Doce",
    swatch: ["#9B2230", "#20453A", "#FBF4E7"],
    pal: {
      bg: "#FBF4E7", bg2: "#F1E2CB", sheet: "#FFFDF8", onSheet: "#1E3A2F",
      softOnSheet: "rgba(30,58,47,.70)", accentOnSheet: "#9B2230",
      ink: "#1E3A2F", soft: "rgba(30,58,47,.70)", accent: "#9B2230", onAccent: "#FFF8EF",
      gold: "#B08B55", dark: false,
      deco: ["pine-branch", "baubles", "bow", "candy-cane", "gift", "gingerbread", "snow", "star", "tree", "ribbon", "ornament"]
    }
  },
  {
    id: "elegante", label: "Elegante", kicker: "Seleção Mundo Doce",
    swatch: ["#B08B55", "#2A2622", "#F7F3EC"],
    pal: {
      bg: "#F7F3EC", bg2: "#EAE0D0", sheet: "#FFFDF9", onSheet: "#2A2622",
      softOnSheet: "rgba(42,38,34,.64)", accentOnSheet: "#8A6A3D",
      ink: "#2A2622", soft: "rgba(42,38,34,.64)", accent: "#8A6A3D", onAccent: "#FFFBF2",
      gold: "#C0A473", dark: false,
      deco: ["star", "snow", "ribbon", "bow"]
    }
  },
  {
    id: "promocao", label: "Promoção", kicker: "Promoção",
    swatch: ["#B3242F", "#FDF1EC", "#D9A84C"],
    pal: {
      bg: "#FDF1EC", bg2: "#F7DCD0", sheet: "#FFF9F4", onSheet: "#6E1420",
      softOnSheet: "rgba(110,20,32,.70)", accentOnSheet: "#B3242F",
      ink: "#6E1420", soft: "rgba(110,20,32,.70)", accent: "#B3242F", onAccent: "#FFF8F3",
      gold: "#D9A84C", dark: false,
      deco: ["star", "bow", "ribbon", "snow", "gift"]
    }
  },
  {
    id: "destaque", label: "Produto em destaque", kicker: "Destaque da casa",
    swatch: ["#D8B173", "#10322A", "#FBF3E3"],
    pal: {
      bg: "#10322A", bg2: "#0B2720", sheet: "#FBF3E3", onSheet: "#123228",
      softOnSheet: "rgba(18,50,40,.72)", accentOnSheet: "#8A6A34",
      ink: "#FBF3E3", soft: "rgba(251,243,227,.74)", accent: "#D8B173", onAccent: "#123228",
      gold: "#D8B173", dark: true,
      deco: ["pine-branch", "baubles", "star", "snow", "ornament", "tree"]
    }
  },
  {
    id: "minimal", label: "Minimalista", kicker: "Mundo Doce",
    swatch: ["#9C8E78", "#F8F6F1", "#2E2A26"],
    pal: {
      bg: "#F8F6F1", bg2: "#F0ECE4", sheet: "#FFFFFF", onSheet: "#2E2A26",
      softOnSheet: "rgba(46,42,38,.62)", accentOnSheet: "#8C7E68",
      ink: "#2E2A26", soft: "rgba(46,42,38,.62)", accent: "#9C8E78", onAccent: "#FFFFFF",
      gold: "#C3B8A4", dark: false,
      deco: ["star", "snow"]
    }
  },
  {
    id: "rosa", label: "Rosa algodão-doce", kicker: "Mundo Doce",
    swatch: ["#D6336C", "#FFE9F0", "#5A1F3A"],
    pal: {
      bg: "#FFE9F0", bg2: "#FAD1E0", sheet: "#FFF8FB", onSheet: "#5A1F3A",
      softOnSheet: "rgba(90,31,58,.70)", accentOnSheet: "#D6336C",
      ink: "#5A1F3A", soft: "rgba(90,31,58,.70)", accent: "#D6336C", onAccent: "#FFFFFF",
      gold: "#D9A84C", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "morango", label: "Morango", kicker: "Feito com carinho",
    swatch: ["#E63957", "#FFF0F0", "#7A1626"],
    pal: {
      bg: "#FFF0F0", bg2: "#FFD6D6", sheet: "#FFFAFA", onSheet: "#7A1626",
      softOnSheet: "rgba(122,22,38,.70)", accentOnSheet: "#E63957",
      ink: "#7A1626", soft: "rgba(122,22,38,.70)", accent: "#E63957", onAccent: "#FFFFFF",
      gold: "#E0A93B", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "chocolate", label: "Chocolate", kicker: "Delícias da casa",
    swatch: ["#E8B96A", "#3B2218", "#FFF1E0"],
    pal: {
      bg: "#3B2218", bg2: "#2A1810", sheet: "#FFF4E6", onSheet: "#3B2218",
      softOnSheet: "rgba(59,34,24,.70)", accentOnSheet: "#E8B96A",
      ink: "#FFF1E0", soft: "rgba(255,241,224,.76)", accent: "#E8B96A", onAccent: "#3B2218",
      gold: "#E8B96A", dark: true,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "lavanda", label: "Lavanda", kicker: "Doces para celebrar",
    swatch: ["#7A4FD0", "#F1EAFB", "#3F2A6B"],
    pal: {
      bg: "#F1EAFB", bg2: "#E2D6F5", sheet: "#FDFBFF", onSheet: "#3F2A6B",
      softOnSheet: "rgba(63,42,107,.70)", accentOnSheet: "#7A4FD0",
      ink: "#3F2A6B", soft: "rgba(63,42,107,.70)", accent: "#7A4FD0", onAccent: "#FFFFFF",
      gold: "#C9A24E", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "menta", label: "Menta fresca", kicker: "Sabor de festa",
    swatch: ["#1FA37A", "#E6F6EF", "#14513D"],
    pal: {
      bg: "#E6F6EF", bg2: "#CDEBDD", sheet: "#FBFFFD", onSheet: "#14513D",
      softOnSheet: "rgba(20,81,61,.70)", accentOnSheet: "#1FA37A",
      ink: "#14513D", soft: "rgba(20,81,61,.70)", accent: "#1FA37A", onAccent: "#FFFFFF",
      gold: "#C9A24E", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "pessego", label: "Pêssego", kicker: "Encomende o seu",
    swatch: ["#F07B3F", "#FFEFE2", "#6B3014"],
    pal: {
      bg: "#FFEFE2", bg2: "#FFD9BD", sheet: "#FFFAF5", onSheet: "#6B3014",
      softOnSheet: "rgba(107,48,20,.70)", accentOnSheet: "#F07B3F",
      ink: "#6B3014", soft: "rgba(107,48,20,.70)", accent: "#F07B3F", onAccent: "#FFFFFF",
      gold: "#D9A84C", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "dourado", label: "Dourado luxo", kicker: "Seleção especial",
    swatch: ["#D4AF37", "#17130E", "#FBF3E1"],
    pal: {
      bg: "#17130E", bg2: "#0E0B08", sheet: "#FBF3E1", onSheet: "#1E1810",
      softOnSheet: "rgba(30,24,16,.70)", accentOnSheet: "#D4AF37",
      ink: "#FBF3E1", soft: "rgba(251,243,227,.76)", accent: "#D4AF37", onAccent: "#1E1810",
      gold: "#D4AF37", dark: true,
      deco: ["star","bow","ribbon","snow"]
    }
  },
  {
    id: "azulbebe", label: "Azul bebê", kicker: "Para dias especiais",
    swatch: ["#3B8EDB", "#E8F3FF", "#17406B"],
    pal: {
      bg: "#E8F3FF", bg2: "#CFE5FB", sheet: "#FBFDFF", onSheet: "#17406B",
      softOnSheet: "rgba(23,64,107,.70)", accentOnSheet: "#3B8EDB",
      ink: "#17406B", soft: "rgba(23,64,107,.70)", accent: "#3B8EDB", onAccent: "#FFFFFF",
      gold: "#D9A84C", dark: false,
      deco: ["star","bow","ribbon","snow"]
    }
  }
];

export const OBJECTIVES = [
  { id: "divulgar", label: "Divulgar produtos", kicker: "Nossa vitrine" },
  { id: "encomendas", label: "Abrir encomendas", kicker: "Encomendas" },
  { id: "destaque", label: "Produto específico", kicker: "Escolha do dia" },
  { id: "novidades", label: "Mostrar novidades", kicker: "Novidades" },
  { id: "sequencia", label: "Sequência de vendas", kicker: "Mundo Doce" }
];

export const DECO_LEVELS = [
  { id: 0, label: "Sem decoração" },
  { id: 1, label: "Discreta" },
  { id: 2, label: "Equilibrada" },
  { id: 3, label: "Festiva" }
];

export const LAYOUTS = [
  { id: "faixa", label: "Foto inteira + faixa" },
  { id: "moldura", label: "Moldura com cantos" },
  { id: "editorial", label: "Editorial lateral" },
  { id: "arco", label: "Janela em arco + selo" },
  { id: "minimal", label: "Minimal com respiro" },
  { id: "cartao", label: "Cartão inclinado" },
  { id: "diagonal", label: "Banda diagonal" },
  { id: "circulo", label: "Círculo em destaque" },
  { id: "cartaz", label: "Cartaz com etiqueta" },
  { id: "banner", label: "Faixa de festa" },
  { id: "faixa-topo", label: "Faixa no topo" },
  { id: "bloco-duplo", label: "Bloco duplo" },
  { id: "triptico", label: "Tríptico vertical" },
  { id: "barra-lateral", label: "Barra lateral colorida" },
  { id: "janela", label: "Janela com moldura dupla" },
  { id: "placa", label: "Placa flutuante" },
  { id: "postal", label: "Postal com picote" },
  { id: "balao", label: "Balão de fala" },
  { id: "colunas", label: "Colunas editoriais" },
  { id: "panorama", label: "Panorama" },
  { id: "capsula", label: "Foto em cápsula" },
  { id: "grade", label: "Grade editorial" },
  { id: "faixas", label: "Faixas superior e inferior" },
  { id: "arco-cheio", label: "Arco alto + texto embaixo" },
  { id: "etiqueta", label: "Etiqueta central" },
  { id: "manchete", label: "Manchete de revista" },
  { id: "canto", label: "Bloco no canto" },
  { id: "moldura-fina", label: "Moldura fina dourada" },
  { id: "cortina", label: "Cortinas laterais" },
  { id: "selo", label: "Selo grande com foto redonda" },
  { id: "cinema", label: "Foto cheia + degradê" },
  { id: "polaroid", label: "Polaroid inclinada" },
  { id: "metade", label: "Foto + folha arredondada" },
  { id: "bloco", label: "Bloco colorido deslocado" }
];

export const FOCUS_OPTIONS = [
  { id: "center", label: "Centro" },
  { id: "top", label: "Topo" },
  { id: "bottom", label: "Base" },
  { id: "left", label: "Esquerda" },
  { id: "right", label: "Direita" }
];

export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];
export const layoutById = id => LAYOUTS.findIndex(l => l.id === id);
export const layoutLabel = i => (LAYOUTS[i] || LAYOUTS[0]).label;

/* ---------------- utilitários puros ---------------- */
export function pickLayout(index = 0, variant = 0) {
  const n = LAYOUTS.length;
  return ((Number(index) || 0) + (Number(variant) || 0)) % n;
}

export function hashString(s) {
  let h = 2166136261;
  const str = String(s || "");
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Recorte "cover": preenche o destino sem deformar a imagem.
export function coverRect(iw, ih, dw, dh, focus = "center") {
  iw = Math.max(1, Number(iw) || 1);
  ih = Math.max(1, Number(ih) || 1);
  const scale = Math.max(dw / iw, dh / ih);
  const sw = Math.min(iw, dw / scale);
  const sh = Math.min(ih, dh / scale);
  let sx = (iw - sw) / 2;
  let sy = (ih - sh) / 2;
  if (focus === "top") sy = 0;
  else if (focus === "bottom") sy = ih - sh;
  else if (focus === "left") sx = 0;
  else if (focus === "right") sx = iw - sw;
  return { sx, sy, sw, sh };
}

// Quebra de texto com limite de linhas. Retorna overflow quando não coube.
export function wrapText(measure, text, maxWidth, maxLines = Infinity) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  const push = () => { if (cur) { lines.push(cur); cur = ""; } };
  for (const word of words) {
    const test = cur ? cur + " " + word : word;
    if (measure(test) <= maxWidth || !cur) {
      if (measure(test) > maxWidth && !cur) {
        // palavra maior que a linha: quebra caractere por caractere
        let part = "";
        for (const ch of word) {
          if (part && measure(part + ch) > maxWidth) { lines.push(part); part = ch; }
          else part += ch;
        }
        cur = part;
      } else cur = test;
    } else {
      push();
      cur = word;
    }
  }
  push();
  const overflow = lines.length > maxLines;
  if (overflow) lines.length = maxLines;
  return { lines, overflow };
}

export function slugify(str, max = 42) {
  const s = String(str || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s.slice(0, max).replace(/-+$/, "");
}

export function storyFilename(position, label, ext = "png") {
  const n = String(Math.max(1, Number(position) || 1)).padStart(2, "0");
  const slug = slugify(label);
  return `story_${n}${slug ? "_" + slug : ""}.${ext}`;
}

export function formatPrice(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/r\$/i.test(raw)) return raw.replace(/r\$\s*/i, "R$ ");
  if (/^\d+([.,]\d{1,2})?$/.test(raw)) {
    const num = Number(raw.replace(",", "."));
    return "R$ " + num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return raw;
}

/* ---------------- estilos de texto por papel ---------------- */
// O editor permite mudar tamanho, cor, alinhamento e posição vertical de
// cada texto sem recompor o layout do zero. O ajuste é aplicado no momento
// em que o texto é desenhado.
let ACTIVE_STYLE = null;
// Caixas de texto desenhadas na última composição: o editor usa essas
// coordenadas para permitir arrastar cada texto direto na prévia.
let ACTIVE_BOXES = null;

function noteBox(role, x, y, w, h, align) {
  if (!ACTIVE_BOXES || !role) return;
  ACTIVE_BOXES.push({
    role,
    x: Math.round(x),
    y: Math.round(y),
    w: Math.round(Math.max(24, w)),
    h: Math.round(Math.max(18, h)),
    align
  });
}

export function textStyleOpts(o, style = ACTIVE_STYLE) {
  const st = o.role && style ? style[o.role] : null;
  if (!st) return o;
  const out = { ...o };
  delete out.role;
  const scale = Number(st.scale);
  if (scale && out.size) {
    out.size = Math.max(10, Math.round(out.size * Math.max(0.55, Math.min(1.7, scale))));
  }
  if (st.color) out.color = st.color;
  if (st.align && ["left", "center", "right"].includes(st.align) && st.align !== (out.align || "left")) {
    const width = out.maxWidth || 700;
    const a0 = out.align || "left";
    const left = a0 === "center" ? out.x - width / 2 : a0 === "right" ? out.x - width : out.x;
    out.align = st.align;
    out.x = st.align === "center" ? left + width / 2 : st.align === "right" ? left + width : left;
  }
  const dx = Number(st.dx);
  if (dx) out.x += Math.max(-540, Math.min(540, dx));
  const dy = Number(st.dy);
  if (dy) out.y += Math.max(-540, Math.min(540, dy));
  return out;
}

export const TEXT_ROLES = ["title", "subtitle", "cta", "price", "kicker"];

/* ---------------- textos extras ---------------- */
function drawExtras(ctx, S) {
  const list = Array.isArray(S.extras) ? S.extras : [];
  if (!list.length) return;
  const p = S.pal;
  const span = SAFE.right - SAFE.left;
  list.forEach(extra => {
    const text = String(extra?.text || "").trim();
    if (!text) return;
    const size = Math.max(16, Math.min(150, Number(extra.size) || 44));
    const align = ["left", "center", "right"].includes(extra.align) ? extra.align : "left";
    const nx = Math.max(0, Math.min(1, Number(extra.x)));
    const ny = Math.max(0, Math.min(1, Number(extra.y)));
    const maxWidth = Math.min(880, span);
    let x = SAFE.left + nx * span;
    if (align === "center") x = Math.min(SAFE.right - maxWidth / 2, Math.max(SAFE.left + maxWidth / 2, x));
    else if (align === "right") x = Math.min(SAFE.right, Math.max(SAFE.left + maxWidth, x));
    else x = Math.min(SAFE.right - maxWidth, Math.max(SAFE.left, x));
    const y = Math.min(SAFE.bottom - 40, Math.max(SAFE.top, SAFE.top + ny * (SAFE.bottom - SAFE.top)));

    let tx = x;
    let ty = y;
    let color = extra.color;
    // Sem cor escolhida, o texto vira uma etiqueta clara: legível em foto ou fundo claro.
    if (!color) {
      ctx.save();
      ctx.font = `600 ${size}px ${SERIF}`;
      const wrap = wrapText(m => ctx.measureText(m).width, text, maxWidth, 4);
      const widest = wrap.lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
      const padX = 26;
      const padY = 16;
      const lh = Math.round(size * 1.16);
      const bw = Math.min(maxWidth, widest + padX * 2);
      const bh = wrap.lines.length * lh + padY * 2;
      const bx = align === "center" ? x - bw / 2 : align === "right" ? x - bw : x;
      const by = Math.min(SAFE.bottom - bh - 8, Math.max(SAFE.top, y - padY));
      roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = "rgba(255,253,248,.92)";
      ctx.fill();
      ctx.restore();
      tx = bx + padX;
      ty = by + padY;
      color = p.onSheet;
    }

    textBlock(ctx, text, {
      role: extra.id ? "extra:" + extra.id : "",
      x: tx, y: ty, size, maxWidth,
      align: extra.color ? align : "left",
      color,
      family: SERIF, weight: 600, lineH: 1.16, maxLines: 4,
      minSize: Math.max(15, Math.round(size * 0.55))
    });
  });
}

/* ---------------- carregamento ---------------- */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    img.src = src;
  });
}

export async function loadFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  const specs = [
    '600 90px "Cormorant Garamond"',
    '500 40px "Cormorant Garamond"',
    '600 30px "Inter"',
    '500 30px "Inter"',
    '400 30px "Inter"'
  ];
  try {
    await Promise.all(specs.map(s => document.fonts.load(s)));
    await document.fonts.ready;
  } catch (e) { /* fontes do sistema como fallback */ }
}

export const ORNAMENTS = ["baubles", "bow", "candy-cane", "gift", "gingerbread", "pine-branch", "snow", "star", "tree", "ribbon", "ornament"];

function loadSvgAsset(src, rasterWidth = 900) {
  return new Promise((resolve, reject) => {
    fetch(src)
      .then(r => { if (!r.ok) throw new Error("asset"); return r.text(); })
      .then(text => {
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
        img.onload = () => resolve({ img, ratio, src });
        img.onerror = () => reject(new Error("svg"));
        img.src = url;
      })
      .catch(reject);
  });
}

export async function loadAssets(base = "../assets/ornaments/") {
  const out = {};
  await Promise.all(ORNAMENTS.map(async key => {
    try { out[key] = await loadSvgAsset(base + key + ".svg"); }
    catch (e) { out[key] = null; }
  }));
  return out;
}

/* ---------------- primitivas de desenho ---------------- */
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r || 0, w / 2, h / 2);
  ctx.beginPath();
  if (!r) { ctx.rect(x, y, w, h); return; }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function pathFor(ctx, shape, x, y, w, h, r = 0) {
  if (shape === "circle") {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (shape === "arch") {
    const rr = Math.min(r || w / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + rr);
    ctx.arc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5);
    ctx.lineTo(x + w - rr, y);
    ctx.arc(x + w - rr, y + rr, rr, Math.PI * 1.5, 0);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    return;
  }
  roundRect(ctx, x, y, w, h, r);
}

function drawCover(ctx, img, x, y, w, h, focus = "center") {
  const r = coverRect(img.naturalWidth || img.width, img.naturalHeight || img.height, w, h, focus);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, x, y, w, h);
}

function drawPhoto(ctx, img, x, y, w, h, opts = {}) {
  const { shape = "rect", radius = 0, focus = "center", shadow = false, ring = null } = opts;
  if (!img) return;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = "rgba(24,18,12,.32)";
    ctx.shadowBlur = 55;
    ctx.shadowOffsetY = 26;
    ctx.fillStyle = "#1b1712";
    pathFor(ctx, shape, x, y, w, h, radius);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  pathFor(ctx, shape, x, y, w, h, radius);
  ctx.clip();
  drawCover(ctx, img, x, y, w, h, focus);
  ctx.restore();
  if (ring) {
    ctx.save();
    pathFor(ctx, shape, x, y, w, h, radius);
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function textBlock(ctx, text, o) {
  if (!text || !String(text).trim()) return { h: 0, size: 0, lines: [] };
  const role = o.role;
  o = textStyleOpts(o);
  const {
    x, y, size, maxWidth, family = SERIF, weight = 600, color = "#000",
    align = "left", lineH = 1.12, maxLines = 2, minSize, ls = 0,
    shadow = false, uppercase = false
  } = o;
  const raw = uppercase ? String(text).toUpperCase() : String(text);
  let s = size;
  const min = minSize || Math.max(18, Math.round(size * 0.6));
  let res;
  ctx.save();
  for (;;) {
    ctx.font = `${weight} ${s}px ${family}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = ls + "px";
    res = wrapText(m => ctx.measureText(m).width, raw, maxWidth, maxLines);
    if (!res.overflow || s <= min) break;
    s -= 2;
  }
  if (res.overflow && res.lines.length) {
    let last = res.lines[res.lines.length - 1];
    while (last.length && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    res.lines[res.lines.length - 1] = last.replace(/[\s,;:.!?–-]+$/, "") + "…";
  }
  const lh = Math.round(s * lineH);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  if (shadow) {
    ctx.shadowColor = "rgba(0,0,0,.38)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;
  }
  res.lines.forEach((line, i) => ctx.fillText(line, x, y + i * lh));
  const widest = res.lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 0);
  const bw = Math.min(maxWidth, Math.ceil(widest));
  noteBox(role, align === "center" ? x - bw / 2 : align === "right" ? x - bw : x, y, bw, res.lines.length * lh, align);
  ctx.restore();
  return { h: res.lines.length * lh, size: s, lines: res.lines };
}

function kicker(ctx, text, o) {
  if (!text) return;
  const role = o.role;
  o = textStyleOpts(o);
  const { x, y, color, align = "left", size = 24, ls = 6, weight = 600 } = o;
  ctx.save();
  let s = size;
  ctx.font = `${weight} ${s}px ${SANS}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = ls + "px";
  const str = String(text).toUpperCase();
  while (ctx.measureText(str).width > 860 && s > 13) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${SANS}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  ctx.fillText(str, x, y);
  const tw = Math.min(900, ctx.measureText(str).width);
  noteBox(role, align === "center" ? x - tw / 2 : align === "right" ? x - tw : x, y, tw, s * 1.2, align);
  ctx.restore();
}

function pill(ctx, text, o) {
  if (!text) return { w: 0, h: 0, x: o.x, y: o.y };
  const role = o.role;
  o = textStyleOpts(o);
  if (o.color) o.fg = o.color;
  const {
    x, y, h = 82, size = 29, maxWidth = 620, bg, fg, align = "left",
    pad = 34, ls = 0.5, weight = 600, family = SANS, stroke = null
  } = o;
  ctx.save();
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = ls + "px";
  const tw = ctx.measureText(text).width;
  let w = tw + pad * 2;
  if (w > maxWidth) {
    const k = (maxWidth - pad * 2) / tw;
    s = Math.max(16, Math.floor(s * k));
    ctx.font = `${weight} ${s}px ${family}`;
    w = Math.min(maxWidth, ctx.measureText(text).width + pad * 2);
  }
  const px = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  roundRect(ctx, px, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, px + w / 2, y + h / 2 + 1);
  noteBox(role, px, y, w, h, "center");
  ctx.restore();
  return { w, h, x: px };
}

function starShape(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.44;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function footer(ctx, S, opts = {}) {
  const p = S.pal;
  const y = opts.y ?? 1588;
  const color = opts.color || p.soft;
  const align = opts.align || "left";
  const handle = S.contact?.handle ? "@" + String(S.contact.handle).replace(/^@/, "") : "";
  const wa = S.contact?.whatsapp ? "WhatsApp " + S.contact.whatsapp : "";
  const line = [handle, wa].filter(Boolean).join("   ·   ");
  if (!line) return;
  ctx.save();
  let size = 24;
  ctx.font = `500 ${size}px ${SANS}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "1.5px";
  while (ctx.measureText(line).width > 900 && size > 15) {
    size -= 1;
    ctx.font = `500 ${size}px ${SANS}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(line, align === "center" ? W / 2 : SAFE.left, y);
  ctx.restore();
}

function brandMark(ctx, S, opts = {}) {
  const p = S.pal;
  const { x, y, size = 74, color, sub = true, align = "left" } = opts;
  const tone = color || p.ink;
  let tx = x;
  if (S.logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = p.sheet;
    ctx.fill();
    ctx.clip();
    drawCover(ctx, S.logo, x, y, size, size);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.strokeStyle = tone;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    tx = x + size + 18;
  }
  ctx.save();
  ctx.fillStyle = tone;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(size * 0.31)}px ${SERIF}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "3px";
  ctx.fillText("MUNDO DOCE", tx, y + size * 0.4);
  if (sub) {
    ctx.font = `500 ${Math.round(size * 0.155)}px ${SANS}`;
    ctx.globalAlpha = 0.72;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "4.5px";
    ctx.fillText("CONFEITARIA ARTESANAL", tx + 1, y + size * 0.74);
  }
  ctx.restore();
}

function priceChip(ctx, S, opts = {}) {
  const price = S.texts?.price;
  if (!price) return null;
  const p = S.pal;
  const { x, y, align = "left", maxWidth = 480, h = 70 } = opts;
  return pill(ctx, price, {
    role: "price", x, y, h, size: 29, pad: 28, align, maxWidth,
    bg: opts.bg || p.accent, fg: opts.fg || p.onAccent, family: SERIF, weight: 600
  });
}

function seal(ctx, S, opts = {}) {
  const p = S.pal;
  const { cx, cy, r = 88 } = opts;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = p.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.onAccent;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(r * 0.34)}px ${SERIF}`;
  ctx.fillText("Mundo", cx, cy - r * 0.22);
  ctx.fillText("Doce", cx, cy + r * 0.16);
  starShape(ctx, cx, cy + r * 0.52, r * 0.1, p.gold);
  ctx.restore();
}

function bgBase(ctx, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.bg);
  g.addColorStop(1, p.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function patternDots(ctx, p, seed, opts = {}) {
  const { alpha = 0.16, gap = 68, r = 1.6 } = opts;
  const rnd = mulberry32(seed ^ 0x1F123BB5);
  ctx.save();
  ctx.fillStyle = p.gold;
  ctx.globalAlpha = alpha;
  for (let y = 80; y < H; y += gap) {
    for (let x = 40; x < W; x += gap) {
      const jx = (rnd() - 0.5) * 20;
      const jy = (rnd() - 0.5) * 20;
      const rr = r * (0.55 + rnd() * 1.1);
      ctx.beginPath();
      ctx.arc(x + jx, y + jy, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/* ---------------- decoração ---------------- */
const DECOR_SLOTS = {
  faixa: [
    { key: "pine-branch", x: 1000, y: 470, w: 400, rot: 16 },
    { key: "baubles", x: 1010, y: 720, w: 190, rot: 0 },
    { key: "star", x: 130, y: 880, w: 74, rot: -10 },
    { key: "snow", x: 940, y: 620, w: 60, rot: 0 },
    { key: "gift", x: 1010, y: 1120, w: 140, rot: 6 },
    { key: "ornament", x: 1006, y: 900, w: 78, rot: 0 }
  ],
  moldura: [
    { key: "pine-branch", x: 20, y: 500, w: 300, rot: 10 },
    { key: "baubles", x: 985, y: 555, w: 200, rot: 0 },
    { key: "bow", x: 940, y: 1430, w: 130, rot: 8 },
    { key: "star", x: 120, y: 1410, w: 70, rot: -12 },
    { key: "snow", x: 965, y: 900, w: 58, rot: 0 },
    { key: "ornament", x: 60, y: 700, w: 70, rot: 0 }
  ],
  editorial: [
    { key: "baubles", x: 1010, y: 430, w: 170, rot: 0 },
    { key: "pine-branch", x: 1030, y: 1050, w: 260, rot: 96 },
    { key: "star", x: 372, y: 1370, w: 62, rot: -8 },
    { key: "snow", x: 1000, y: 1470, w: 64, rot: 0 },
    { key: "ribbon", x: 430, y: 260, w: 120, rot: 8 }
  ],
  arco: [
    { key: "pine-branch", x: 60, y: 1300, w: 300, rot: -22 },
    { key: "snow", x: 930, y: 600, w: 76, rot: 0 },
    { key: "star", x: 130, y: 740, w: 62, rot: -10 },
    { key: "baubles", x: 1000, y: 1330, w: 180, rot: 0 },
    { key: "ornament", x: 80, y: 980, w: 74, rot: 0 },
    { key: "candy-cane", x: 990, y: 1120, w: 100, rot: 14 }
  ],
  minimal: [
    { key: "star", x: 940, y: 390, w: 52, rot: -8 },
    { key: "snow", x: 120, y: 1330, w: 46, rot: 0 },
    { key: "ribbon", x: 900, y: 1500, w: 90, rot: 6 }
  ],
  cartao: [
    { key: "gift", x: 110, y: 1430, w: 170, rot: 6 },
    { key: "candy-cane", x: 970, y: 1420, w: 130, rot: 12 },
    { key: "star", x: 940, y: 470, w: 72, rot: -10 },
    { key: "pine-branch", x: 10, y: 660, w: 280, rot: 18 },
    { key: "snow", x: 160, y: 520, w: 58, rot: 0 }
  ],
  diagonal: [
    { key: "bow", x: 880, y: 1010, w: 160, rot: 8 },
    { key: "pine-branch", x: 40, y: 1060, w: 300, rot: -12 },
    { key: "star", x: 986, y: 520, w: 58, rot: -6 },
    { key: "snow", x: 140, y: 360, w: 62, rot: 0 },
    { key: "gift", x: 930, y: 780, w: 130, rot: 4 }
  ],
  circulo: [
    { key: "pine-branch", x: 10, y: 1080, w: 290, rot: 26 },
    { key: "ornament", x: 1000, y: 880, w: 150, rot: 0 },
    { key: "star", x: 960, y: 600, w: 74, rot: -8 },
    { key: "snow", x: 120, y: 650, w: 64, rot: 0 },
    { key: "tree", x: 960, y: 1330, w: 170, rot: 0 },
    { key: "candy-cane", x: 130, y: 1290, w: 110, rot: -12 }
  ],
  cartaz: [
    { key: "gingerbread", x: 985, y: 470, w: 130, rot: 10 },
    { key: "pine-branch", x: 60, y: 1420, w: 320, rot: -18 },
    { key: "baubles", x: 1000, y: 1380, w: 170, rot: 0 },
    { key: "star", x: 120, y: 1120, w: 66, rot: -10 },
    { key: "candy-cane", x: 990, y: 1120, w: 110, rot: 14 }
  ],
  banner: [
    { key: "pine-branch", x: 40, y: 300, w: 280, rot: 14 },
    { key: "baubles", x: 1010, y: 330, w: 180, rot: 0 },
    { key: "star", x: 940, y: 620, w: 62, rot: -8 },
    { key: "gingerbread", x: 120, y: 620, w: 110, rot: -8 },
    { key: "bow", x: 940, y: 1350, w: 140, rot: 6 },
    { key: "gift", x: 120, y: 1350, w: 140, rot: -6 }
  ]
};

function drawOrnament(ctx, asset, x, y, w, rot, opacity) {
  if (!asset || !asset.img) return;
  const h = w * (asset.ratio || 1);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  if (rot) ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(asset.img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

const DECOR_FALLBACK = [
  { key: "star", x: 986, y: 320, w: 62, rot: -8 },
  { key: "snow", x: 96, y: 1464, w: 58, rot: 0 },
  { key: "pine-branch", x: 1006, y: 1040, w: 290, rot: 92 },
  { key: "ornament", x: 70, y: 820, w: 78, rot: 0 },
  { key: "baubles", x: 996, y: 640, w: 170, rot: 0 },
  { key: "bow", x: 128, y: 560, w: 118, rot: 6 }
];

function decorate(ctx, S, layoutId) {
  const level = Number(S.decoLevel) || 0;
  if (!level || !S.assets) return;
  const slots = (DECOR_SLOTS[layoutId] || DECOR_FALLBACK).filter(s => S.pal.deco.includes(s.key));
  if (!slots.length) return;
  const rnd = mulberry32((S.seed ^ 0x9E3779B9) >>> 0);
  const shuffled = slots.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const count = level === 1 ? Math.min(2, shuffled.length)
    : level === 2 ? Math.min(4, shuffled.length)
      : shuffled.length;
  const scale = level === 1 ? 0.8 : level === 2 ? 0.94 : 1.04;
  const opacity = level === 1 ? 0.72 : level === 2 ? 0.92 : 1;

  shuffled.slice(0, count).forEach(slot => {
    const asset = S.assets[slot.key];
    if (!asset) return;
    const wobble = (rnd() - 0.5) * 8;
    const size = slot.w * scale * (0.92 + rnd() * 0.16);
    drawOrnament(ctx, asset, slot.x, slot.y, size, slot.rot + wobble, opacity);
  });

  // Nível festivo: pequenos enfeites extras nas bordas, longe do centro.
  if (level >= 3) {
    const corners = [
      { x: 74, y: 306, w: 74 }, { x: 1008, y: 306, w: 74 },
      { x: 74, y: 1524, w: 66 }, { x: 1008, y: 1524, w: 66 }
    ];
    corners.forEach((c, i) => {
      const key = S.pal.deco[(i * 3 + 1) % S.pal.deco.length];
      const asset = S.assets[key];
      if (!asset) return;
      drawOrnament(ctx, asset, c.x, c.y, c.w, (rnd() - 0.5) * 24, 0.9);
    });
  }

  if (level >= 2) {
    const sparkles = mulberry32((S.seed ^ 0x51ED270B) >>> 0);
    ctx.save();
    // só nas laterais: nunca sobre o produto nem sobre os textos
    for (let i = 0; i < 10; i++) {
      const left = i % 2 === 0;
      const sx = left ? 46 + sparkles() * 74 : W - 46 - sparkles() * 74;
      const sy = 280 + sparkles() * 1180;
      ctx.globalAlpha = 0.26 + sparkles() * 0.28;
      starShape(ctx, sx, sy, 4 + sparkles() * 5, S.pal.gold);
    }
    ctx.restore();
  }
}

/* ---------------- layouts ---------------- */
function layoutFaixa(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });

  let g = ctx.createLinearGradient(0, 0, 0, 560);
  g.addColorStop(0, "rgba(13,25,19,.60)");
  g.addColorStop(1, "rgba(13,25,19,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 560);

  g = ctx.createLinearGradient(0, 820, 0, H);
  g.addColorStop(0, "rgba(13,25,19,0)");
  g.addColorStop(0.34, "rgba(13,25,19,.52)");
  g.addColorStop(0.72, "rgba(11,21,17,.82)");
  g.addColorStop(1, "rgba(9,18,14,.93)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 820, W, H - 820);

  ctx.save();
  ctx.strokeStyle = "rgba(255,253,248,.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(SAFE.left - 20, SAFE.top - 16, W - 2 * (SAFE.left - 20), SAFE.bottom - SAFE.top + 30);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 264, size: 74, color: LIGHT });
  priceChip(ctx, S, { x: SAFE.right, y: 266, align: "right", maxWidth: 360, h: 68 });

  kicker(ctx, t.kicker, {
    role: "kicker", x: SAFE.left, y: 990, color: "rgba(255,253,248,.82)" });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: SAFE.left, y: 1032, size: 100, maxWidth: 800, color: LIGHT,
    maxLines: 3, lineH: 1.02, minSize: 56, shadow: true
  });
  let y = 1032 + title.h;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: SAFE.left, y: y + 22, size: 34, maxWidth: 780, color: "rgba(255,253,248,.86)",
      maxLines: 2, lineH: 1.34, minSize: 24, family: SANS, weight: 400
    });
    y = y + 22 + sub.h;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: SAFE.left, y: Math.min(y + 34, 1472), bg: LIGHT, fg: "#1E3A2F", h: 82, size: 28, maxWidth: 720
  });
  footer(ctx, S, { y: 1588, color: "rgba(255,253,248,.70)" });
  decorate(ctx, S, "faixa");
}

function layoutMoldura(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.13, gap: 72, r: 1.4 });

  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.restore();

  kicker(ctx, t.kicker, {
    role: "kicker", x: W / 2, y: 268, align: "center", color: p.accent });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: W / 2, y: 304, size: 86, maxWidth: 880, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 52
  });

  const fx = 112, fy = 548, fw = W - 224, fh = 788;
  ctx.save();
  ctx.fillStyle = p.sheet;
  roundRect(ctx, fx - 24, fy - 24, fw + 48, fh + 48, 10);
  ctx.fill();
  ctx.restore();
  drawPhoto(ctx, S.img, fx, fy, fw, fh, { focus: S.focus, radius: 3 });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(fx - 14, fy - 14, fw + 28, fh + 28);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.1;
  ctx.strokeRect(fx - 6, fy - 6, fw + 12, fh + 12);
  ctx.restore();
  if (t.price) {
    pill(ctx, t.price, {
      role: "price",
      x: fx + fw - 26, y: fy + fh - 74, align: "right",
      bg: p.accent, fg: p.onAccent, h: 56, size: 24, pad: 22, maxWidth: 300, family: SERIF
    });
  }

  let y = 1392;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: W / 2, y, size: 30, maxWidth: 800, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.3, minSize: 22, family: SANS, weight: 400
    });
    y += sub.h + 18;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: W / 2, y: Math.min(y, 1500), align: "center",
    bg: p.accent, fg: p.onAccent, h: 62, size: 24, maxWidth: 720
  });
  footer(ctx, S, { y: 1588, align: "center" });
  decorate(ctx, S, "moldura");
}

function layoutEditorial(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  const pw = 452;

  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 58, r: 1.3 });
  drawPhoto(ctx, S.img, pw, 0, W - pw, H, { focus: S.focus });

  const g = ctx.createLinearGradient(pw, 0, pw + 150, 0);
  g.addColorStop(0, "rgba(0,0,0,.20)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(pw, 0, 150, H);

  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 0, pw, H);
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 0, 8, H);

  brandMark(ctx, S, { x: 62, y: 266, size: 64, sub: false });
  kicker(ctx, t.kicker, {
    role: "kicker", x: 62, y: 382, color: p.accent, size: 21, ls: 4.5 });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: 62, y: 420, size: 76, maxWidth: 330, color: p.onSheet,
    maxLines: 4, lineH: 1.05, minSize: 42
  });
  let y = 420 + title.h + 30;
  ctx.save();
  ctx.fillStyle = p.gold;
  ctx.fillRect(62, y, 46, 3);
  ctx.restore();
  y += 30;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: 62, y, size: 27, maxWidth: 320, color: p.softOnSheet,
      maxLines: 5, lineH: 1.42, minSize: 20, family: SANS, weight: 400
    });
    y += sub.h + 26;
  }
  if (t.price) {
    pill(ctx, t.price, {
      role: "price",
      x: 62, y: Math.min(y, 1250), bg: p.accent, fg: p.onAccent,
      h: 62, size: 25, pad: 24, maxWidth: 320, family: SERIF
    });
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: 62, y: 1436, bg: p.onSheet, fg: p.sheet, h: 74, size: 24, pad: 26, maxWidth: 328
  });

  ctx.save();
  ctx.fillStyle = p.softOnSheet;
  ctx.font = `500 20px ${SANS}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "1.2px";
  const handle = S.contact?.handle ? "@" + String(S.contact.handle).replace(/^@/, "") : "";
  const wa = S.contact?.whatsapp ? "WhatsApp " + S.contact.whatsapp : "";
  let ly = 1552;
  [handle, wa].filter(Boolean).forEach(line => {
    let s = 20;
    ctx.font = `500 ${s}px ${SANS}`;
    while (ctx.measureText(line).width > 328 && s > 13) { s -= 1; ctx.font = `500 ${s}px ${SANS}`; }
    ctx.fillText(line, 62, ly);
    ly += 30;
  });
  ctx.restore();
  decorate(ctx, S, "editorial");
}

function layoutArco(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  glow(ctx, W / 2, 700, 620, p.accent, p.dark ? 0.22 : 0.09);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 74, r: 1.3 });

  kicker(ctx, t.kicker, {
    role: "kicker", x: W / 2, y: 268, align: "center", color: p.accent });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: W / 2, y: 304, size: 82, maxWidth: 840, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 48
  });
  const ax = 156, ay = Math.max(474, 304 + title.h + 26), aw = 768, ah = 1300 - ay;
  ctx.save();
  ctx.fillStyle = p.sheet;
  pathFor(ctx, "arch", ax - 20, ay - 20, aw + 40, ah + 20, (aw + 40) / 2);
  ctx.fill();
  ctx.restore();

  drawPhoto(ctx, S.img, ax, ay, aw, ah, { shape: "arch", radius: aw / 2, focus: S.focus });
  ctx.save();
  pathFor(ctx, "arch", ax, ay, aw, ah, aw / 2);
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  seal(ctx, S, { cx: 972, cy: 620, r: 86 });
  priceChip(ctx, S, { x: 92, y: 600, align: "left", maxWidth: 330, h: 64 });

  let y = 1342;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: W / 2, y, size: 32, maxWidth: 800, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.36, minSize: 23, family: SANS, weight: 400
    });
    y += sub.h + 24;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: W / 2, y: Math.min(y, 1462), align: "center",
    bg: p.accent, fg: p.onAccent, h: 76, size: 27, maxWidth: 720
  });
  footer(ctx, S, { y: 1588, align: "center" });
  decorate(ctx, S, "arco");
}

function layoutMinimal(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.restore();

  brandMark(ctx, S, { x: 84, y: 250, size: 48, sub: false });
  kicker(ctx, t.kicker, {
    role: "kicker", x: W / 2, y: 286, align: "center", color: p.accentOnSheet, size: 20, ls: 7 });
  drawPhoto(ctx, S.img, 214, 356, 652, 780, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(214 - 12, 356 - 12, 652 + 24, 780 + 24);
  ctx.restore();

  const title = textBlock(ctx, t.title, {
    role: "title",
    x: W / 2, y: 1198, size: 88, maxWidth: 820, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.06, minSize: 52
  });
  let y = 1198 + title.h + 24;
  ctx.save();
  ctx.fillStyle = p.gold;
  ctx.fillRect(W / 2 - 28, y, 56, 2);
  ctx.restore();
  y += 34;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: W / 2, y, size: 30, maxWidth: 720, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.4, minSize: 22, family: SANS, weight: 400
    });
    y += sub.h + 26;
  }
  if (t.price) {
    const chip = pill(ctx, t.price, {
      role: "price",
      x: W / 2, y: Math.min(y, 1452), align: "center", bg: "transparent",
      fg: p.ink, stroke: p.gold, h: 58, size: 24, pad: 22, maxWidth: 420, family: SERIF
    });
    y = Math.min(y, 1452) + chip.h + 16;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: W / 2, y: Math.min(y, 1512), align: "center", bg: p.accent, fg: p.onAccent,
    h: 62, size: 23, maxWidth: 640
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "minimal");
}

function layoutCartao(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.14, gap: 62, r: 1.5 });
  glow(ctx, 880, 300, 520, p.accent, p.dark ? 0.2 : 0.08);

  brandMark(ctx, S, { x: 84, y: 250, size: 48, sub: false });
  kicker(ctx, t.kicker, {
    role: "kicker", x: W / 2, y: 268, align: "center", color: p.accent });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: W / 2, y: 304, size: 80, maxWidth: 840, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.05, minSize: 46
  });

  const cw = 748, ch = 796, cx = 540, cy = Math.max(930, 304 + title.h + 60 + ch / 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-3.2 * Math.PI) / 180);
  ctx.shadowColor = "rgba(30,22,14,.28)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 14);
  ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const pad = 26;
  const px = -cw / 2 + pad, py = -ch / 2 + pad, pw = cw - pad * 2, ph = ch - pad * 2;
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 6);
  ctx.clip();
  drawCover(ctx, S.img, px, py, pw, ph, S.focus);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = p.gold;
  roundRect(ctx, -70, -ch / 2 - 16, 140, 34, 4);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  if (t.price) {
    pill(ctx, t.price, {
      role: "price",
      x: cx - cw / 2 + 34, y: cy + ch / 2 - 62, bg: p.accent, fg: p.onAccent,
      h: 56, size: 23, pad: 22, maxWidth: 300, family: SERIF
    });
  }

  let y = cy + ch / 2 + 44;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: W / 2, y: Math.min(y, 1452), size: 30, maxWidth: 780, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.36, minSize: 22, family: SANS, weight: 400
    });
    y = Math.min(y, 1452) + sub.h + 22;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: W / 2, y: Math.min(y, 1508), align: "center",
    bg: p.accent, fg: p.onAccent, h: 66, size: 24, maxWidth: 700
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "cartao");
}

function layoutDiagonal(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  drawPhoto(ctx, S.img, 0, 0, W, 1240, { focus: S.focus });
  const g = ctx.createLinearGradient(0, 800, 0, 1150);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,.24)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 800, W, 440);

  ctx.beginPath();
  ctx.moveTo(0, 1198);
  ctx.lineTo(W, 1074);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = p.sheet;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 1198);
  ctx.lineTo(W, 1074);
  ctx.stroke();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 264, size: 66, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 266, align: "right", maxWidth: 380 });

  kicker(ctx, t.kicker, {
    role: "kicker", x: SAFE.left, y: 1266, color: p.accentOnSheet });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: SAFE.left, y: 1304, size: 82, maxWidth: 780, color: p.onSheet,
    maxLines: 2, lineH: 1.05, minSize: 46
  });
  let y = 1304 + title.h + 20;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: SAFE.left, y, size: 29, maxWidth: 740, color: p.softOnSheet,
      maxLines: 2, lineH: 1.36, minSize: 21, family: SANS, weight: 400
    });
    y += sub.h + 22;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: SAFE.left, y: Math.min(y, 1524), bg: p.accent, fg: p.onAccent,
    h: 74, size: 26, maxWidth: 720
  });
  decorate(ctx, S, "diagonal");
}

function layoutCirculo(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  glow(ctx, 540, 880, 640, p.dark ? p.accent : p.accent, p.dark ? 0.24 : 0.1);
  patternDots(ctx, p, S.seed, { alpha: p.dark ? 0.14 : 0.09, gap: 76, r: 1.4 });

  brandMark(ctx, S, { x: SAFE.left, y: 248, size: 48, sub: false });
  kicker(ctx, t.kicker, {
    role: "kicker", x: W / 2, y: 262, align: "center", color: p.accent });
  const title = textBlock(ctx, t.title, {
    role: "title",
    x: W / 2, y: 298, size: 82, maxWidth: 860, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.05, minSize: 46
  });
  const cy = Math.max(860, 298 + title.h + 400);
  const r = 312;
  ctx.save();
  ctx.beginPath();
  ctx.arc(540, cy, r + 44, 0, Math.PI * 2);
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(540, cy, r + 18, 0, Math.PI * 2);
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  drawPhoto(ctx, S.img, 540 - r, cy - r, r * 2, r * 2, { shape: "circle" });

  let y = cy + r + 66;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle",
      x: W / 2, y, size: 31, maxWidth: 780, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.36, minSize: 22, family: SANS, weight: 400
    });
    y += sub.h + 22;
  }
  if (t.price) {
    pill(ctx, t.price, {
      role: "price",
      x: W / 2, y: Math.min(y, 1400), align: "center", bg: "transparent",
      fg: p.ink, stroke: p.accent, h: 58, size: 24, pad: 22, maxWidth: 420, family: SERIF
    });
    y = Math.min(y, 1400) + 70;
  }
  pill(ctx, t.cta, {
    role: "cta",
    x: W / 2, y: Math.min(y, 1470), align: "center",
    bg: p.accent, fg: p.onAccent, h: 70, size: 25, maxWidth: 720
  });
  footer(ctx, S, { y: 1590, align: "center" });
  decorate(ctx, S, "circulo");
}

function layoutCartaz(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });

  const top = ctx.createLinearGradient(0, 0, 0, 620);
  top.addColorStop(0, "rgba(12,22,17,.42)");
  top.addColorStop(1, "rgba(12,22,17,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 620);
  const bottom = ctx.createLinearGradient(0, 1320, 0, H);
  bottom.addColorStop(0, "rgba(12,22,17,0)");
  bottom.addColorStop(1, "rgba(10,18,14,.72)");
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 1320, W, H - 1320);

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.35)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 62, 242, 700, 648, 16);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = p.accent;
  roundRect(ctx, 62, 242, 700, 14, 7);
  ctx.fill();
  ctx.restore();

  brandMark(ctx, S, { x: 96, y: 288, size: 44, sub: false });
  kicker(ctx, t.kicker, { role: "kicker", x: 98, y: 366, color: p.accentOnSheet, size: 20, ls: 5 });
  const title = textBlock(ctx, t.title, {
    role: "title", x: 96, y: 404, size: 74, maxWidth: 610, color: p.onSheet,
    maxLines: 3, lineH: 1.04, minSize: 42
  });
  let y = 404 + title.h + 18;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x: 96, y, size: 27, maxWidth: 590, color: p.softOnSheet,
      maxLines: 3, lineH: 1.36, minSize: 20, family: SANS, weight: 400
    });
    y += sub.h + 16;
  }
  if (t.price) {
    pill(ctx, t.price, {
      role: "price", x: 96, y: Math.min(y + 8, 806), bg: p.accent, fg: p.onAccent,
      h: 62, size: 25, pad: 24, maxWidth: 320, family: SERIF
    });
  }

  seal(ctx, S, { cx: 946, cy: 520, r: 84 });
  pill(ctx, t.cta, {
    role: "cta", x: SAFE.left, y: 1452, bg: LIGHT, fg: "#1E3A2F",
    h: 78, size: 27, maxWidth: 700
  });
  footer(ctx, S, { y: 1588, color: "rgba(255,253,248,.74)" });
  decorate(ctx, S, "cartaz");
}

function layoutBanner(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: p.dark ? 0.14 : 0.1, gap: 68, r: 1.4 });

  ctx.save();
  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 0, W, 704);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 694, W, 10);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 250, size: 46, sub: false });
  kicker(ctx, t.kicker, { role: "kicker", x: W / 2, y: 324, align: "center", color: p.accentOnSheet, size: 22, ls: 6 });
  const title = textBlock(ctx, t.title, {
    role: "title", x: W / 2, y: 366, size: 86, maxWidth: 860, align: "center",
    color: p.onSheet, maxLines: 2, lineH: 1.02, minSize: 48
  });
  if (t.subtitle) {
    textBlock(ctx, t.subtitle, {
      role: "subtitle", x: W / 2, y: 366 + title.h + 18, size: 27, maxWidth: 780,
      align: "center", color: p.softOnSheet, maxLines: 2, lineH: 1.32, minSize: 20,
      family: SANS, weight: 400
    });
  }

  drawPhoto(ctx, S.img, 0, 704, W, 760, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 728, W - 48, 712);
  ctx.restore();

  if (t.price) {
    ctx.save();
    ctx.fillStyle = "rgba(10,18,14,.42)";
    ctx.fillRect(0, 1390, W, 74);
    ctx.restore();
    pill(ctx, t.price, {
      role: "price", x: W / 2, y: 1400, align: "center", bg: p.accent, fg: p.onAccent,
      h: 58, size: 24, pad: 24, maxWidth: 340, family: SERIF
    });
  }

  pill(ctx, t.cta, {
    role: "cta", x: W / 2, y: 1494, align: "center", bg: p.accent, fg: p.onAccent,
    h: 68, size: 25, maxWidth: 700
  });
  footer(ctx, S, { y: 1590, align: "center" });
  decorate(ctx, S, "banner");
}

/* ---------------- blocos reutilizáveis dos templates novos ---------------- */

// Empilha kicker → título → subtítulo → preço → CTA mantendo o ritmo
// vertical e respeitando um limite inferior (área segura do Story).
function textStack(ctx, S, o = {}) {
  const p = S.pal;
  const t = S.texts || {};
  const {
    x = SAFE.left, y = 500, w = 640, align = "left",
    ink = p.ink, soft = p.soft, kickerColor = p.accent,
    titleSize = 80, titleLines = 3, titleMin,
    subSize = 28, subLines = 3, price = true, cta = true,
    ctaBg = p.accent, ctaFg = p.onAccent, ctaH = 74,
    gap = 16, maxBottom = 1520
  } = o;
  let cy = y;
  if (o.kicker !== false && t.kicker) {
    kicker(ctx, t.kicker, { role: "kicker", x, y: cy, color: kickerColor, align });
    cy += 44;
  }
  if (o.title !== false && t.title) {
    const title = textBlock(ctx, t.title, {
      role: "title", x, y: cy, size: titleSize, maxWidth: w, align,
      color: ink, maxLines: titleLines, lineH: 1.05,
      minSize: titleMin || Math.round(titleSize * 0.58)
    });
    cy += title.h + gap;
  }
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x, y: cy, size: subSize, maxWidth: w, align,
      color: soft, maxLines: subLines, lineH: 1.36,
      minSize: Math.round(subSize * 0.75), family: SANS, weight: 400
    });
    cy += sub.h + gap;
  }
  if (price && t.price) {
    const py = Math.min(cy, maxBottom - ctaH - 14);
    const chip = pill(ctx, t.price, {
      role: "price", x, y: py, align, bg: p.accent, fg: p.onAccent,
      h: 58, size: 24, pad: 22, maxWidth: w, family: SERIF
    });
    cy = py + chip.h + 12;
  }
  if (cta && t.cta) {
    pill(ctx, t.cta, {
      role: "cta", x, y: Math.min(cy, maxBottom), align, bg: ctaBg, fg: ctaFg,
      h: ctaH, size: 26, maxWidth: Math.min(w, 700), pad: 30
    });
  }
  return cy;
}

// Contato em duas linhas, para colunas estreitas.
function contactText(ctx, S, o = {}) {
  const { x = SAFE.left, y = 1520, w = 340, color = "#000", size = 20 } = o;
  const handle = S.contact?.handle ? "@" + String(S.contact.handle).replace(/^@/, "") : "";
  const wa = S.contact?.whatsapp ? "WhatsApp " + S.contact.whatsapp : "";
  const lines = [handle, wa].filter(Boolean);
  if (!lines.length) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
  let ly = y;
  lines.forEach(line => {
    let s = size;
    ctx.font = `500 ${s}px ${SANS}`;
    while (ctx.measureText(line).width > w && s > 13) {
      s -= 1;
      ctx.font = `500 ${s}px ${SANS}`;
    }
    ctx.fillText(line, x, ly);
    ly += 28;
  });
  ctx.restore();
}

/* ---------------- novos templates ---------------- */

function layoutFaixaTopo(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  const g = ctx.createLinearGradient(0, H - 520, 0, H);
  g.addColorStop(0, "rgba(12,22,17,0)");
  g.addColorStop(1, "rgba(10,18,14,.76)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H - 520, W, 520);

  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 0, W, 726);
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 716, W, 10);

  brandMark(ctx, S, { x: SAFE.left, y: 252, size: 44, sub: false });
  textStack(ctx, S, {
    x: W / 2, y: 322, w: 880, align: "center", ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 70, cta: false, maxBottom: 700
  });
  pill(ctx, S.texts.cta, {
    role: "cta", x: W / 2, y: 1470, align: "center", bg: LIGHT, fg: "#1E3A2F",
    h: 72, size: 25, maxWidth: 700
  });
  footer(ctx, S, { y: 1590, align: "center", color: "rgba(255,253,248,.78)" });
  decorate(ctx, S, "faixa-topo");
}

function layoutBlocoDuplo(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 70, r: 1.4 });
  drawPhoto(ctx, S.img, 0, 0, W, 1120, { focus: S.focus });
  const g = ctx.createLinearGradient(0, 900, 0, 1120);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,18,14,.34)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 900, W, 220);

  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 1120, W, H - 1120);
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 1112, W, 8);

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 56, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 266, align: "right", maxWidth: 360, h: 66 });
  textStack(ctx, S, {
    x: SAFE.left, y: 1186, w: 900, ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 78, price: false, maxBottom: 1556
  });
  footer(ctx, S, { y: 1594 });
  decorate(ctx, S, "bloco-duplo");
}

function layoutTriptico(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.09, gap: 72, r: 1.3 });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 196, size: 40, sub: false });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: W / 2, y: 300, align: "center", color: p.accent
  });
  textBlock(ctx, S.texts.title, {
    role: "title", x: W / 2, y: 336, size: 70, maxWidth: 880, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 44
  });

  drawPhoto(ctx, S.img, 0, 540, W, 760, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 562, W - 44, 716);
  ctx.restore();

  textStack(ctx, S, {
    x: W / 2, y: 1340, w: 820, align: "center", title: false, kicker: false,
    ink: p.ink, soft: p.soft, titleSize: 60, maxBottom: 1518
  });
  footer(ctx, S, { y: 1594, align: "center" });
  decorate(ctx, S, "triptico");
}

function layoutBarraLateral(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 66, r: 1.4 });
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 0, 104, H);
  ctx.save();
  ctx.fillStyle = "rgba(255,253,248,.55)";
  ctx.fillRect(50, 250, 2, 640);
  ctx.restore();

  drawPhoto(ctx, S.img, 148, 300, 840, 880, { focus: S.focus, shadow: true });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.strokeRect(160, 312, 816, 856);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 180, size: 42, sub: false });
  textStack(ctx, S, {
    x: 148, y: 1236, w: 840, titleSize: 72, maxBottom: 1550
  });
  footer(ctx, S, { y: 1596 });
  decorate(ctx, S, "barra-lateral");
}

function layoutJanela(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.12, gap: 64, r: 1.4 });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 230, size: 44, sub: false });
  ctx.save();
  ctx.shadowColor = "rgba(30,22,14,.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 118, 296, 844, 852, 6);
  ctx.fill();
  ctx.restore();
  drawPhoto(ctx, S.img, 150, 328, 780, 788, { focus: S.focus, radius: 3 });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(136, 314, 808, 816);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.strokeRect(144, 322, 792, 800);
  ctx.restore();

  textStack(ctx, S, {
    x: W / 2, y: 1196, w: 800, align: "center", titleSize: 74, maxBottom: 1554
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "janela");
}

function layoutPlaca(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  const top = ctx.createLinearGradient(0, 0, 0, 560);
  top.addColorStop(0, "rgba(12,22,17,.5)");
  top.addColorStop(1, "rgba(12,22,17,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 560);

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.4)";
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 90, 946, 900, 620, 20);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 108, 964, 864, 584, 14);
  ctx.stroke();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 54, color: LIGHT, sub: false });
  textStack(ctx, S, {
    x: W / 2, y: 1004, w: 760, align: "center", ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 70, maxBottom: 1520
  });
  footer(ctx, S, { y: 1590, align: "center", color: "rgba(255,253,248,.76)" });
  decorate(ctx, S, "placa");
}

function layoutPostal(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 70, r: 1.3 });
  ctx.save();
  ctx.shadowColor = "rgba(30,22,14,.24)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = p.sheet;
  ctx.fillRect(58, 168, 964, 956);
  ctx.restore();
  drawPhoto(ctx, S.img, 90, 200, 900, 892, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(76, 186, 928, 920);
  ctx.restore();

  ctx.save();
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = p.softOnSheet;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 1152);
  ctx.lineTo(W - 84, 1152);
  ctx.stroke();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 104, size: 38, sub: false });
  textStack(ctx, S, {
    x: W / 2, y: 1194, w: 800, align: "center", ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 70, maxBottom: 1552
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "postal");
}

function layoutBalao(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  ctx.save();
  ctx.fillStyle = "rgba(10,18,14,.18)";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.36)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 110, 612, 860, 764, 44);
  ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.beginPath();
  ctx.moveTo(500, 1370);
  ctx.lineTo(600, 1370);
  ctx.lineTo(548, 1452);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 52, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 268, align: "right", maxWidth: 340, h: 62 });
  textStack(ctx, S, {
    x: W / 2, y: 676, w: 740, align: "center", ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 74, price: false, maxBottom: 1336
  });
  footer(ctx, S, { y: 1590, align: "center", color: "rgba(255,253,248,.78)" });
  decorate(ctx, S, "balao");
}

function layoutColunas(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  drawPhoto(ctx, S.img, 0, 0, 660, H, { focus: S.focus });
  ctx.fillStyle = p.bg2;
  ctx.fillRect(660, 0, W - 660, H);
  ctx.fillStyle = p.sheet;
  ctx.fillRect(684, 0, W - 684, H);
  ctx.fillStyle = p.accent;
  ctx.fillRect(684, 0, 8, H);

  const g = ctx.createLinearGradient(560, 0, 680, 0);
  g.addColorStop(0, "rgba(0,0,0,.18)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(560, 0, 120, H);

  brandMark(ctx, S, { x: 70, y: 250, size: 48, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: 70, y: 1436, maxWidth: 500, h: 64 });

  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: 734, y: 306, color: p.accentOnSheet, size: 19, ls: 4
  });
  const title = textBlock(ctx, S.texts.title, {
    role: "title", x: 734, y: 344, size: 62, maxWidth: 294, color: p.onSheet,
    maxLines: 5, lineH: 1.06, minSize: 36
  });
  let y = 344 + title.h + 26;
  ctx.save();
  ctx.fillStyle = p.gold;
  ctx.fillRect(734, y, 40, 3);
  ctx.restore();
  y += 30;
  if (S.texts.subtitle) {
    const sub = textBlock(ctx, S.texts.subtitle, {
      role: "subtitle", x: 734, y, size: 25, maxWidth: 290, color: p.softOnSheet,
      maxLines: 6, lineH: 1.4, minSize: 18, family: SANS, weight: 400
    });
    y += sub.h + 22;
  }
  pill(ctx, S.texts.cta, {
    role: "cta", x: 734, y: Math.min(y, 1380), bg: p.onSheet, fg: p.sheet,
    h: 70, size: 21, pad: 22, maxWidth: 300
  });
  contactText(ctx, S, { x: 734, y: 1530, w: 290, color: p.softOnSheet, size: 18 });
  decorate(ctx, S, "colunas");
}

function layoutPanorama(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 70, r: 1.3 });
  drawPhoto(ctx, S.img, 0, 240, W, 762, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 264, W - 48, 714);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 300, size: 44, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 304, align: "right", maxWidth: 340, h: 62 });
  textStack(ctx, S, {
    x: W / 2, y: 1066, w: 860, align: "center", titleSize: 76, price: false, maxBottom: 1552
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "panorama");
}

function layoutCapsula(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  glow(ctx, W / 2, 800, 620, p.accent, p.dark ? 0.22 : 0.09);
  patternDots(ctx, p, S.seed, { alpha: 0.09, gap: 74, r: 1.3 });

  brandMark(ctx, S, { x: SAFE.left, y: 200, size: 42, sub: false });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: W / 2, y: 292, align: "center", color: p.accent
  });
  textBlock(ctx, S.texts.title, {
    role: "title", x: W / 2, y: 330, size: 66, maxWidth: 860, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 42
  });

  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  roundRect(ctx, 184, 466, 712, 712, 356);
  ctx.stroke();
  ctx.restore();
  drawPhoto(ctx, S.img, 200, 482, 680, 680, { shape: "circle" });

  textStack(ctx, S, {
    x: W / 2, y: 1214, w: 780, align: "center", title: false, kicker: false,
    subSize: 30, titleSize: 60, maxBottom: 1556
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "capsula");
}

function layoutGrade(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = "rgba(255,253,248,.34)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo((W / 3) * i, 0);
    ctx.lineTo((W / 3) * i, H);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (H / 4) * i);
    ctx.lineTo(W, (H / 4) * i);
    ctx.stroke();
  }
  ctx.restore();
  const g = ctx.createLinearGradient(0, 1180, 0, H);
  g.addColorStop(0, "rgba(10,18,14,0)");
  g.addColorStop(1, "rgba(10,18,14,.86)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 1180, W, H - 1180);

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 52, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 268, align: "right", maxWidth: 340, h: 62 });
  textStack(ctx, S, {
    x: SAFE.left, y: 1300, w: 800, ink: LIGHT, soft: "rgba(255,253,248,.82)",
    kickerColor: "rgba(255,253,248,.7)", titleSize: 68, price: false, maxBottom: 1560,
    ctaBg: LIGHT, ctaFg: "#1E3A2F"
  });
  decorate(ctx, S, "grade");
}

function layoutFaixas(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.09, gap: 70, r: 1.3 });
  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 0, W, 316);
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 306, W, 10);
  drawPhoto(ctx, S.img, 0, 316, W, 776, { focus: S.focus });
  ctx.fillStyle = p.sheet;
  ctx.fillRect(0, 1092, W, H - 1092);
  ctx.fillStyle = p.gold;
  ctx.fillRect(0, 1092, W, 3);

  brandMark(ctx, S, { x: SAFE.left, y: 214, size: 42, sub: false });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: W / 2, y: 136, align: "center", color: p.accentOnSheet, size: 20, ls: 5
  });
  textBlock(ctx, S.texts.title, {
    role: "title", x: W / 2, y: 172, size: 62, maxWidth: 860, align: "center",
    color: p.onSheet, maxLines: 2, lineH: 1.02, minSize: 40
  });
  textStack(ctx, S, {
    x: W / 2, y: 1160, w: 820, align: "center", title: false, kicker: false,
    ink: p.onSheet, soft: p.softOnSheet, maxBottom: 1556
  });
  footer(ctx, S, { y: 1594, align: "center" });
  decorate(ctx, S, "faixas");
}

function layoutArcoCheio(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.1, gap: 72, r: 1.3 });
  glow(ctx, W / 2, 800, 620, p.accent, p.dark ? 0.2 : 0.08);

  brandMark(ctx, S, { x: SAFE.left, y: 200, size: 42, sub: false });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: W / 2, y: 296, align: "center", color: p.accent
  });
  textBlock(ctx, S.texts.title, {
    role: "title", x: W / 2, y: 332, size: 68, maxWidth: 860, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 42
  });

  drawPhoto(ctx, S.img, 150, 486, 780, 780, { shape: "arch", radius: 390, focus: S.focus });
  ctx.save();
  pathFor(ctx, "arch", 150, 486, 780, 780, 390);
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  textStack(ctx, S, {
    x: W / 2, y: 1300, w: 800, align: "center", title: false, kicker: false,
    maxBottom: 1556
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "arco-cheio");
}

function layoutEtiqueta(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  ctx.save();
  ctx.fillStyle = "rgba(10,18,14,.3)";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.45)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 120, 560, 840, 780, 22);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  roundRect(ctx, 142, 582, 796, 736, 16);
  ctx.stroke();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 52, color: LIGHT, sub: false });
  textStack(ctx, S, {
    x: W / 2, y: 620, w: 720, align: "center", ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 74, ctaH: 70, maxBottom: 1296
  });
  seal(ctx, S, { cx: 944, cy: 1298, r: 78 });
  footer(ctx, S, { y: 1590, align: "center", color: "rgba(255,253,248,.8)" });
  decorate(ctx, S, "etiqueta");
}

function layoutManchete(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, 1010, { focus: S.focus });
  const g = ctx.createLinearGradient(0, 640, 0, 1010);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,18,14,.34)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 640, W, 370);

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.34)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 60, 862, 960, 626, 14);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = p.accent;
  ctx.fillRect(60, 862, 960, 12);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 52, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 268, align: "right", maxWidth: 340, h: 62 });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: 112, y: 918, color: p.accentOnSheet, size: 20, ls: 5
  });
  const title = textBlock(ctx, S.texts.title, {
    role: "title", x: 112, y: 954, size: 78, maxWidth: 856, color: p.onSheet,
    maxLines: 3, lineH: 1.02, minSize: 46
  });
  let y = 954 + title.h + 14;
  if (S.texts.subtitle) {
    const sub = textBlock(ctx, S.texts.subtitle, {
      role: "subtitle", x: 112, y, size: 26, maxWidth: 820, color: p.softOnSheet,
      maxLines: 2, lineH: 1.34, minSize: 19, family: SANS, weight: 400
    });
    y += sub.h + 14;
  }
  pill(ctx, S.texts.cta, {
    role: "cta", x: 112, y: Math.min(y, 1424), bg: p.accent, fg: p.onAccent,
    h: 64, size: 23, maxWidth: 700
  });
  footer(ctx, S, { y: 1596, align: "center", color: "rgba(255,253,248,.78)" });
  decorate(ctx, S, "manchete");
}

function layoutCanto(ctx, S) {
  const p = S.pal;
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, "rgba(12,22,17,.46)");
  g.addColorStop(1, "rgba(12,22,17,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 520);

  ctx.save();
  ctx.shadowColor = "rgba(20,14,8,.4)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = p.sheet;
  roundRect(ctx, 392, 1042, 628, 526, 16);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = p.accent;
  ctx.fillRect(392, 1042, 8, 526);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 262, size: 52, color: LIGHT, sub: false });
  priceChip(ctx, S, { x: SAFE.right, y: 268, align: "right", maxWidth: 340, h: 62 });
  textStack(ctx, S, {
    x: 436, y: 1092, w: 542, ink: p.onSheet, soft: p.softOnSheet,
    kickerColor: p.accentOnSheet, titleSize: 60, titleLines: 3, subSize: 25,
    subLines: 2, ctaH: 58, gap: 12, price: false, maxBottom: 1524
  });
  footer(ctx, S, { y: 1596, color: "rgba(255,253,248,.78)" });
  decorate(ctx, S, "canto");
}

function layoutMolduraFina(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.08, gap: 76, r: 1.2 });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.globalAlpha = 0.22;
  ctx.strokeRect(58, 58, W - 116, H - 116);
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 236, size: 42, sub: false });
  drawPhoto(ctx, S.img, 200, 300, 680, 700, { focus: S.focus });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(188, 288, 704, 724);
  ctx.restore();

  textStack(ctx, S, {
    x: W / 2, y: 1070, w: 760, align: "center", titleSize: 74, maxBottom: 1552
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "moldura-fina");
}

function layoutCortina(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: 0.09, gap: 70, r: 1.3 });
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 0, 86, H);
  ctx.fillRect(W - 86, 0, 86, H);
  ctx.save();
  ctx.fillStyle = p.gold;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(86, 0, 3, H);
  ctx.fillRect(W - 89, 0, 3, H);
  ctx.restore();

  brandMark(ctx, S, { x: 136, y: 140, size: 40, sub: false });
  drawPhoto(ctx, S.img, 160, 224, 760, 884, { focus: S.focus, shadow: true });
  ctx.save();
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2;
  ctx.strokeRect(172, 236, 736, 860);
  ctx.restore();

  textStack(ctx, S, {
    x: W / 2, y: 1178, w: 760, align: "center", titleSize: 70, maxBottom: 1556
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "cortina");
}

function layoutSelo(ctx, S) {
  const p = S.pal;
  bgBase(ctx, p);
  glow(ctx, W / 2, 760, 600, p.accent, p.dark ? 0.24 : 0.09);
  patternDots(ctx, p, S.seed, { alpha: 0.09, gap: 74, r: 1.3 });

  brandMark(ctx, S, { x: SAFE.left, y: 226, size: 42, sub: false });
  kicker(ctx, S.texts.kicker, {
    role: "kicker", x: W / 2, y: 292, align: "center", color: p.accent
  });
  textBlock(ctx, S.texts.title, {
    role: "title", x: W / 2, y: 328, size: 68, maxWidth: 860, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 42
  });

  ctx.save();
  ctx.beginPath();
  ctx.arc(540, 800, 292, 0, Math.PI * 2);
  ctx.strokeStyle = p.gold;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  drawPhoto(ctx, S.img, 264, 524, 552, 552, { shape: "circle" });
  ctx.save();
  ctx.beginPath();
  ctx.arc(540, 800, 282, 0, Math.PI * 2);
  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  seal(ctx, S, { cx: 802, cy: 1044, r: 76 });

  textStack(ctx, S, {
    x: W / 2, y: 1170, w: 800, align: "center", title: false, kicker: false,
    maxBottom: 1556
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "selo");
}

function layoutCinema(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  drawPhoto(ctx, S.img, 0, 0, W, H, { focus: S.focus });
  let g = ctx.createLinearGradient(0, 0, 0, 560);
  g.addColorStop(0, "rgba(12,8,6,.58)");
  g.addColorStop(1, "rgba(12,8,6,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 560);
  g = ctx.createLinearGradient(0, 940, 0, H);
  g.addColorStop(0, "rgba(12,8,6,0)");
  g.addColorStop(0.5, "rgba(12,8,6,.74)");
  g.addColorStop(1, "rgba(12,8,6,.92)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 940, W, H - 940);

  brandMark(ctx, S, { x: SAFE.left, y: 250, size: 46, sub: false, color: LIGHT });
  kicker(ctx, t.kicker, { role: "kicker", x: SAFE.left, y: 1060, color: p.gold, size: 22, ls: 6 });
  const title = textBlock(ctx, t.title, {
    role: "title", x: SAFE.left, y: 1102, size: 96, maxWidth: 900, align: "left",
    color: LIGHT, maxLines: 3, lineH: 1.02, minSize: 54
  });
  let y = 1102 + title.h + 20;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x: SAFE.left, y, size: 29, maxWidth: 780, align: "left",
      color: "rgba(255,253,248,.88)", maxLines: 2, lineH: 1.34, minSize: 21,
      family: SANS, weight: 400
    });
    y += sub.h + 24;
  }
  if (t.price) {
    const chip = pill(ctx, t.price, {
      role: "price", x: SAFE.left, y: Math.min(y, 1424), align: "left", bg: p.accent, fg: p.onAccent,
      h: 60, size: 25, pad: 26, maxWidth: 420, family: SERIF
    });
    y = Math.min(y, 1424) + chip.h + 18;
  }
  pill(ctx, t.cta, {
    role: "cta", x: SAFE.left, y: Math.min(y, 1498), align: "left", bg: LIGHT, fg: "#1E1A16",
    h: 66, size: 24, maxWidth: 720
  });
  footer(ctx, S, { y: 1596, align: "left", color: "rgba(255,253,248,.78)" });
  decorate(ctx, S, "faixa");
}

function layoutPolaroid(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: p.dark ? 0.15 : 0.11, gap: 58, r: 1.8 });
  brandMark(ctx, S, { x: SAFE.left, y: 250, size: 46, sub: false });
  kicker(ctx, t.kicker, { role: "kicker", x: SAFE.right, y: 262, align: "right", color: p.accentOnSheet === p.accent ? p.gold : p.accentOnSheet, size: 20, ls: 6 });

  ctx.save();
  ctx.translate(W / 2, 760);
  ctx.rotate(-0.045);
  ctx.shadowColor = "rgba(20,14,8,.34)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(-398, -416, 796, 952);
  ctx.shadowColor = "transparent";
  drawPhoto(ctx, S.img, -362, -380, 724, 724, { focus: S.focus });
  ctx.restore();

  const title = textBlock(ctx, t.title, {
    role: "title", x: W / 2, y: 1240, size: 84, maxWidth: 840, align: "center",
    color: p.ink, maxLines: 2, lineH: 1.04, minSize: 48
  });
  let y = 1240 + title.h + 16;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x: W / 2, y, size: 27, maxWidth: 760, align: "center",
      color: p.soft, maxLines: 2, lineH: 1.36, minSize: 20, family: SANS, weight: 400
    });
    y += sub.h + 20;
  }
  if (t.price) {
    const chip = pill(ctx, t.price, {
      role: "price", x: W / 2, y: Math.min(y, 1440), align: "center", bg: "transparent",
      fg: p.ink, stroke: p.gold, h: 56, size: 24, pad: 24, maxWidth: 420, family: SERIF
    });
    y = Math.min(y, 1440) + chip.h + 14;
  }
  pill(ctx, t.cta, {
    role: "cta", x: W / 2, y: Math.min(y, 1514), align: "center", bg: p.accent, fg: p.onAccent,
    h: 64, size: 23, maxWidth: 660
  });
  footer(ctx, S, { y: 1596, align: "center" });
  decorate(ctx, S, "minimal");
}

function layoutMetade(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  drawPhoto(ctx, S.img, 0, 0, W, 1040, { focus: S.focus });
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, "rgba(12,8,6,.46)");
  g.addColorStop(1, "rgba(12,8,6,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 420);

  ctx.save();
  roundRect(ctx, 0, 940, W, H - 940 + 80, 64);
  ctx.fillStyle = p.sheet;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, W / 2 - 46, 962, 92, 8, 4);
  ctx.fillStyle = p.gold;
  ctx.fill();
  ctx.restore();

  brandMark(ctx, S, { x: SAFE.left, y: 250, size: 46, sub: false, color: LIGHT });
  kicker(ctx, t.kicker, { role: "kicker", x: W / 2, y: 1006, align: "center", color: p.accentOnSheet, size: 21, ls: 6 });
  const title = textBlock(ctx, t.title, {
    role: "title", x: W / 2, y: 1052, size: 82, maxWidth: 860, align: "center",
    color: p.onSheet, maxLines: 2, lineH: 1.03, minSize: 48
  });
  let y = 1052 + title.h + 16;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x: W / 2, y, size: 27, maxWidth: 780, align: "center",
      color: p.softOnSheet, maxLines: 2, lineH: 1.34, minSize: 20, family: SANS, weight: 400
    });
    y += sub.h + 20;
  }
  if (t.price) {
    const chip = pill(ctx, t.price, {
      role: "price", x: W / 2, y: Math.min(y, 1396), align: "center", bg: "transparent",
      fg: p.onSheet, stroke: p.accent, h: 56, size: 24, pad: 24, maxWidth: 420, family: SERIF
    });
    y = Math.min(y, 1396) + chip.h + 14;
  }
  pill(ctx, t.cta, {
    role: "cta", x: W / 2, y: Math.min(y, 1480), align: "center", bg: p.accent, fg: p.onAccent,
    h: 68, size: 24, maxWidth: 700
  });
  footer(ctx, S, { y: 1596, align: "center", color: p.softOnSheet });
  decorate(ctx, S, "banner");
}

function layoutBloco(ctx, S) {
  const p = S.pal;
  const t = S.texts;
  bgBase(ctx, p);
  patternDots(ctx, p, S.seed, { alpha: p.dark ? 0.13 : 0.09, gap: 66, r: 1.4 });
  brandMark(ctx, S, { x: SAFE.left, y: 250, size: 46, sub: false });
  kicker(ctx, t.kicker, { role: "kicker", x: SAFE.left, y: 322, color: p.accentOnSheet === p.accent && p.dark ? p.gold : p.accent, size: 21, ls: 6 });

  ctx.save();
  roundRect(ctx, SAFE.left + 34, 408 + 34, 804, 880, 30);
  ctx.fillStyle = p.accent;
  ctx.fill();
  ctx.restore();
  drawPhoto(ctx, S.img, SAFE.left, 408, 804, 880, { focus: S.focus, radius: 30, shadow: true });

  const title = textBlock(ctx, t.title, {
    role: "title", x: SAFE.left, y: 1352, size: 80, maxWidth: 880, align: "left",
    color: p.ink, maxLines: 2, lineH: 1.03, minSize: 46
  });
  let y = 1352 + title.h + 14;
  if (t.subtitle) {
    const sub = textBlock(ctx, t.subtitle, {
      role: "subtitle", x: SAFE.left, y, size: 26, maxWidth: 640, align: "left",
      color: p.soft, maxLines: 2, lineH: 1.34, minSize: 20, family: SANS, weight: 400
    });
    y += sub.h + 16;
  }
  const row = Math.min(y, 1496);
  const cta = pill(ctx, t.cta, {
    role: "cta", x: SAFE.left, y: row, align: "left", bg: p.accent, fg: p.onAccent,
    h: 64, size: 23, maxWidth: 520
  });
  if (t.price) {
    pill(ctx, t.price, {
      role: "price", x: SAFE.left + (cta.w || 400) + 16, y: row, align: "left", bg: "transparent",
      fg: p.ink, stroke: p.gold, h: 64, size: 24, pad: 24, maxWidth: 360, family: SERIF
    });
  }
  footer(ctx, S, { y: 1596, align: "left" });
  decorate(ctx, S, "cartaz");
}

const DRAW = {
  faixa: layoutFaixa,
  moldura: layoutMoldura,
  editorial: layoutEditorial,
  arco: layoutArco,
  minimal: layoutMinimal,
  cartao: layoutCartao,
  diagonal: layoutDiagonal,
  circulo: layoutCirculo,
  cartaz: layoutCartaz,
  banner: layoutBanner,
  "faixa-topo": layoutFaixaTopo,
  "bloco-duplo": layoutBlocoDuplo,
  triptico: layoutTriptico,
  "barra-lateral": layoutBarraLateral,
  janela: layoutJanela,
  placa: layoutPlaca,
  postal: layoutPostal,
  balao: layoutBalao,
  colunas: layoutColunas,
  panorama: layoutPanorama,
  capsula: layoutCapsula,
  grade: layoutGrade,
  faixas: layoutFaixas,
  "arco-cheio": layoutArcoCheio,
  etiqueta: layoutEtiqueta,
  manchete: layoutManchete,
  canto: layoutCanto,
  "moldura-fina": layoutMolduraFina,
  cortina: layoutCortina,
  selo: layoutSelo,
  cinema: layoutCinema,
  polaroid: layoutPolaroid,
  metade: layoutMetade,
  bloco: layoutBloco
};

/* ---------------- render principal ---------------- */
export function renderStory(canvas, opts) {
  const {
    img, themeId, layoutIndex = 0, decoLevel = 2, focus = "center",
    texts = {}, assets = null, logo = null, seed = 1, contact = null,
    style = null, extras = [], label = ""
  } = opts;
  const theme = themeById(themeId);
  const pal = theme.pal;
  const layout = LAYOUTS[layoutIndex] || LAYOUTS[0];
  const S = {
    img, pal, assets, logo, focus, seed, extras: Array.isArray(extras) ? extras : [],
    decoLevel: decoLevel == null ? 2 : Number(decoLevel) || 0,
    contact: contact || {},
    texts: {
      kicker: texts.kicker || theme.kicker,
      title: texts.title || label || "",
      subtitle: texts.subtitle || "",
      cta: texts.cta || "",
      price: texts.price || ""
    }
  };
  ACTIVE_STYLE = style && typeof style === "object" ? style : null;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, W, H);
  ACTIVE_BOXES = [];
  ctx.save();
  (DRAW[layout.id] || layoutFaixa)(ctx, S);
  ctx.restore();
  drawExtras(ctx, S);
  const boxes = ACTIVE_BOXES;
  ACTIVE_BOXES = null;
  ACTIVE_STYLE = null;
  return { theme: theme.id, layout: layout.id, layoutLabel: layout.label, boxes };
}

/* ---------------- catálogo: tabela de 9 bolos ---------------- */
export const CATALOG_STYLES = [
  { id: "classico", label: "Clássico" },
  { id: "festivo", label: "Festivo" },
  { id: "escuro", label: "Escuro" },
  { id: "contorno", label: "Contorno" },
  { id: "suave", label: "Suave" },
  { id: "vivo", label: "Vivo" }
];

export const CATALOG_FORMATS = [
  { id: "grade", label: "Grade com fotos" },
  { id: "duplas", label: "Duas colunas" },
  { id: "lista", label: "Lista de preços" }
];

const CATALOG_AREA = { x: SAFE.left, right: SAFE.right, top: 508, bottom: 1560 };

// Grade para 1 a 9 itens, sempre dentro da área segura do Story.
// A última linha incompleta fica centralizada (sem itens falsos).
export function catalogGrid(count, format = "grade") {
  const n = Math.max(1, Math.min(9, Number(count) || 1));
  let cols = n === 1 ? 1 : n <= 4 ? 2 : 3;
  if (format === "lista") cols = 1;
  if (format === "duplas") cols = n === 1 ? 1 : 2;
  const rows = Math.ceil(n / cols);
  const gap = format === "lista" ? 14 : 18;
  const width = CATALOG_AREA.right - CATALOG_AREA.x;
  const height = CATALOG_AREA.bottom - CATALOG_AREA.top;
  const cw = (width - gap * (cols - 1)) / cols;
  const rawH = (height - gap * (rows - 1)) / rows;
  const cap = format === "lista" ? (n <= 3 ? 250 : n <= 5 ? 200 : 150) : 520;
  const ch = Math.min(rawH, cap);
  const totalH = ch * rows + gap * (rows - 1);
  const y0 = CATALOG_AREA.top + Math.max(0, (height - totalH) / 2);
  const cells = Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const shift = (cols - inRow) * (cw + gap) / 2;
    return { x: CATALOG_AREA.x + shift + c * (cw + gap), y: y0 + r * (ch + gap), w: cw, h: ch, cols, rows };
  });
  return { cols, rows, cells, gap, x: CATALOG_AREA.x, y: y0, w: width, h: totalH, format };
}

export function renderCatalog(canvas, opts = {}) {
  const {
    items = [], title = "", subtitle = "", themeId = "natal",
    styleId = "classico", formatId = "grade", assets = null, logo = null, seed = 7, contact = null
  } = opts;

  const theme = themeById(themeId);
  const dark = styleId === "escuro";
  const base = theme.pal;
  const p = dark ? { ...base, bg: "#10322A", bg2: "#0B2720" } : base;
  const list = (Array.isArray(items) ? items : [])
    .filter(it => it && (it.img || String(it.name || "").trim()))
    .slice(0, 9);

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  bgBase(ctx, p);
  patternDots(ctx, p, seed, { alpha: dark || base.dark ? 0.15 : 0.09, gap: 70, r: 1.3 });

  const headInk = dark ? LIGHT : p.ink;
  const headSoft = dark ? "rgba(251,243,227,.74)" : p.soft;

  brandMark(ctx, { pal: p, logo }, { x: SAFE.left, y: 246, size: 44, color: headInk, sub: false });
  kicker(ctx, theme.kicker, { x: SAFE.left, y: 306, color: dark || base.dark ? p.gold : p.accent, size: 19, ls: 5 });
  const heading = String(title || "Nosso cardápio de bolos").trim();
  const headTitle = textBlock(ctx, heading, {
    x: W / 2, y: 344, size: 56, maxWidth: 900, align: "center",
    color: headInk, maxLines: 2, lineH: 1.04, minSize: 36
  });
  if (String(subtitle || "").trim()) {
    textBlock(ctx, subtitle, {
      x: W / 2, y: 344 + headTitle.h + 12, size: 23, maxWidth: 820,
      align: "center", color: headSoft, maxLines: 1, lineH: 1.3,
      minSize: 17, family: SANS, weight: 400
    });
  }
  if (assets && base.deco.includes("bow")) {
    drawOrnament(ctx, assets.bow, 970, 268, 96, 8, 0.95);
  }

  const grid = catalogGrid(list.length || 1, formatId);
  if (!list.length) {
    textBlock(ctx, "Adicione fotos e nomes para montar o catálogo.", {
      x: W / 2, y: 900, size: 30, maxWidth: 700, align: "center",
      color: headSoft, maxLines: 2, family: SANS, weight: 400
    });
  }

  // cores do cartão conforme o estilo
  let cardFill = dark ? "#FBF3E3" : p.sheet;
  let onCard = dark ? "#123228" : p.onSheet;
  let softCard = dark ? "rgba(18,50,40,.66)" : p.softOnSheet;
  let priceBg = p.accent, priceFg = p.onAccent;
  let stroke = null, shadow = true;
  if (styleId === "contorno") {
    cardFill = null; onCard = headInk; softCard = headSoft; stroke = p.accent; shadow = false;
  } else if (styleId === "suave") {
    cardFill = base.dark ? "rgba(255,255,255,.09)" : p.bg2;
    onCard = base.dark ? p.ink : p.onSheet; softCard = base.dark ? p.soft : p.softOnSheet; shadow = false;
  } else if (styleId === "vivo") {
    cardFill = p.accent; onCard = p.onAccent; softCard = p.onAccent;
    priceBg = p.sheet; priceFg = p.onSheet;
  }

  list.forEach((it, i) => {
    const cell = grid.cells[i];
    if (!cell) return;
    const horizontal = cell.w >= cell.h * 1.35;

    ctx.save();
    if (shadow) {
      ctx.shadowColor = "rgba(20,14,8,.16)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    roundRect(ctx, cell.x, cell.y, cell.w, cell.h, 16);
    if (cardFill) { ctx.fillStyle = cardFill; ctx.fill(); }
    ctx.restore();
    if (stroke) {
      ctx.save();
      roundRect(ctx, cell.x + 1.5, cell.y + 1.5, cell.w - 3, cell.h - 3, 15);
      ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    if (styleId === "festivo") {
      ctx.save();
      roundRect(ctx, cell.x, cell.y, cell.w, cell.h, 16);
      ctx.clip();
      ctx.fillStyle = p.accent;
      if (horizontal) ctx.fillRect(cell.x, cell.y, 9, cell.h);
      else ctx.fillRect(cell.x, cell.y, cell.w, 7);
      ctx.restore();
    }

    const drawThumb = (x0, y0, side) => {
      if (it.img) {
        drawPhoto(ctx, it.img, x0, y0, side, side, { radius: 11, focus: it.focus || "center" });
      } else {
        ctx.save();
        roundRect(ctx, x0, y0, side, side, 11);
        ctx.fillStyle = dark ? "#EADFCB" : p.bg2;
        ctx.fill();
        starShape(ctx, x0 + side / 2, y0 + side / 2, Math.min(26, side * 0.12), p.gold);
        ctx.restore();
      }
    };

    if (horizontal) {
      const pad = 12;
      const side = cell.h - pad * 2;
      drawThumb(cell.x + pad + (styleId === "festivo" ? 6 : 0), cell.y + pad, side);
      const tx = cell.x + pad + side + 22 + (styleId === "festivo" ? 6 : 0);
      const nameSize = cell.h >= 200 ? 34 : cell.h >= 150 ? 28 : 24;
      const priceH = it.price ? Math.min(46, cell.h * 0.3) : 0;
      const rightPrice = grid.format === "lista" && it.price && cell.w > 700;
      const estPill = it.price ? Math.min(300, String(it.price).length * (nameSize * 0.56) + 48) : 0;
      const nameW = cell.w - (tx - cell.x) - 18 - (rightPrice ? estPill + 14 : 0);
      const longName = String(it.name || "").length > nameW / (nameSize * 0.52);
      const nameBlockH = Math.round(nameSize * 1.16) * (longName ? 2 : 1);
      const total = nameBlockH + (!rightPrice && priceH ? priceH + 8 : 0);
      let ty = cell.y + Math.max(10, (cell.h - total) / 2);
      if (String(it.name || "").trim()) {
        const name = textBlock(ctx, it.name, {
          x: tx, y: ty, size: nameSize, maxWidth: nameW, align: "left",
          color: onCard, maxLines: 2, lineH: 1.14, minSize: 15
        });
        ty += name.h + 8;
      }
      if (it.price) {
        if (rightPrice) {
          pill(ctx, it.price, {
            x: cell.x + cell.w - 18, y: cell.y + (cell.h - priceH) / 2, align: "right",
            bg: priceBg, fg: priceFg, h: priceH, size: Math.min(26, nameSize - 4), pad: 16,
            maxWidth: estPill + 20, family: SERIF
          });
        } else {
          pill(ctx, it.price, {
            x: tx, y: Math.min(ty, cell.y + cell.h - priceH - 10), align: "left",
            bg: priceBg, fg: priceFg, h: priceH, size: Math.min(24, nameSize - 4), pad: 14,
            maxWidth: cell.w - (tx - cell.x) - 18, family: SERIF
          });
        }
      }
      return;
    }

    const nameSize = grid.cols === 3 ? 19 : grid.cols === 2 ? 23 : 28;
    const nameH = Math.round(nameSize * 1.16) * 2;
    const priceH = it.price ? 30 : 0;
    const pad = 11;
    const side = Math.max(70, Math.min(cell.w - pad * 2, cell.h - nameH - priceH - 34, grid.cols === 1 ? 560 : 380));
    const contentH = side + 12 + nameH + (priceH ? priceH + 4 : 0);
    const x0 = cell.x + (cell.w - side) / 2;
    const y0 = cell.y + Math.max(10, (cell.h - contentH) / 2);
    drawThumb(x0, y0, side);

    let ty = y0 + side + 14;
    if (String(it.name || "").trim()) {
      const name = textBlock(ctx, it.name, {
        x: cell.x + cell.w / 2, y: ty, size: nameSize, maxWidth: cell.w - 22,
        align: "center", color: onCard, maxLines: 2, lineH: 1.14, minSize: 14
      });
      ty += name.h + 6;
    }
    if (it.price) {
      pill(ctx, it.price, {
        x: cell.x + cell.w / 2, y: Math.min(ty, cell.y + cell.h - priceH - 8),
        align: "center", bg: priceBg, fg: priceFg,
        h: priceH || 28, size: grid.cols === 3 ? 17 : 19, pad: 13, maxWidth: cell.w - 18, family: SERIF
      });
    }
  });

  footer(ctx, { pal: p, contact: contact || {} }, { y: 1588, align: "center", color: dark ? "rgba(251,243,227,.7)" : p.soft });
  return { count: list.length, cols: grid.cols, rows: grid.rows };
}
