/* ================================================================
   Mundo Doce Studio — composição livre (esquema compartilhado)
   O Gemini devolve um "plano" de arte em JSON. Este módulo valida e
   normaliza o plano. É puro (sem DOM): roda no navegador, na função
   da Vercel e nos testes.
   ================================================================ */

export const FORMATS = {
  story: { id: "story", label: "Story 9:16", w: 1080, h: 1920, safe: { left: 84, right: 996, top: 236, bottom: 1620 } },
  post: { id: "post", label: "Post quadrado", w: 1080, h: 1080, safe: { left: 72, right: 1008, top: 88, bottom: 1012 } },
  promo: { id: "promo", label: "Post 4:5", w: 1080, h: 1350, safe: { left: 76, right: 1004, top: 110, bottom: 1276 } }
};

export const FORMAT_IDS = Object.keys(FORMATS);
export const formatById = id => FORMATS[id] || FORMATS.story;

// Paletas de referência (mesmos ids do motor Canvas) usadas no prompt.
export const THEME_HINTS = [
  { id: "natal", label: "Natal Mundo Doce", bg: "#FBF4E7", ink: "#1E3A2F", accent: "#9B2230" },
  { id: "elegante", label: "Elegante", bg: "#F7F3EC", ink: "#2A2622", accent: "#8A6A3D" },
  { id: "promocao", label: "Promoção", bg: "#FDF1EC", ink: "#6E1420", accent: "#B3242F" },
  { id: "destaque", label: "Produto em destaque", bg: "#10322A", ink: "#FBF3E3", accent: "#D8B173" },
  { id: "minimal", label: "Minimalista", bg: "#F8F6F1", ink: "#2E2A26", accent: "#9C8E78" },
  { id: "rosa", label: "Rosa algodão-doce", bg: "#FFE9F0", ink: "#5A1F3A", accent: "#D6336C" },
  { id: "morango", label: "Morango", bg: "#FFF0F0", ink: "#7A1626", accent: "#E63957" },
  { id: "chocolate", label: "Chocolate", bg: "#3B2218", ink: "#FFF1E0", accent: "#E8B96A" },
  { id: "lavanda", label: "Lavanda", bg: "#F1EAFB", ink: "#3F2A6B", accent: "#7A4FD0" },
  { id: "menta", label: "Menta fresca", bg: "#E6F6EF", ink: "#14513D", accent: "#1FA37A" },
  { id: "pessego", label: "Pêssego", bg: "#FFEFE2", ink: "#6B3014", accent: "#F07B3F" },
  { id: "dourado", label: "Dourado luxo", bg: "#17130E", ink: "#FBF3E1", accent: "#D4AF37" },
  { id: "azulbebe", label: "Azul bebê", bg: "#E8F3FF", ink: "#17406B", accent: "#3B8EDB" }
];

export const TEXT_ROLES = ["kicker", "title", "subtitle", "cta", "price", "info", "extra"];
export const PHOTO_SHAPES = ["rect", "arch", "circle"];
export const BG_TEXTURES = ["none", "dots", "grain", "rings"];

const HEX = /^#[0-9a-f]{6}$/i;

export function hexColor(value, fallback = "#FBF4E7") {
  const raw = String(value || "").trim();
  if (HEX.test(raw)) return raw.toLowerCase();
  const fb = String(fallback || "").trim();
  return HEX.test(fb) ? fb.toLowerCase() : fb;
}

const clamp = (n, min, max, fallback = min) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
};

function safeText(value, max = 160) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
}

function normalizeText(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  const role = TEXT_ROLES.includes(raw.role) ? raw.role : index === 0 ? "title" : "subtitle";
  const text = safeText(raw.text, role === "title" ? 90 : 160);
  if (!text) return null;
  const align = ["left", "center", "right"].includes(raw.align) ? raw.align : "center";
  const font = raw.font === "sans" ? "sans" : "serif";
  const weight = [400, 500, 600, 700].includes(Number(raw.weight)) ? Number(raw.weight) : font === "serif" ? 600 : 500;
  return {
    role,
    text,
    x: clamp(raw.x, 0, 1, 0.5),
    y: clamp(raw.y, 0, 1, 0.5),
    w: clamp(raw.w, 0.15, 1, 0.84),
    size: Math.round(clamp(raw.size, 14, 190, role === "title" ? 76 : 26)),
    font,
    weight,
    color: raw.color ? hexColor(raw.color, "#22382F") : null,
    align,
    lineHeight: clamp(raw.lineHeight, 0.9, 1.9, 1.14),
    caps: raw.caps === true,
    maxLines: Math.round(clamp(raw.maxLines, 1, 5, role === "title" ? 3 : 2)),
    letterSpacing: clamp(raw.letterSpacing, 0, 14, 0),
    pill: raw.pill === true,
    pillBg: raw.pillBg ? hexColor(raw.pillBg, "#20453A") : null,
    pillFg: raw.pillFg ? hexColor(raw.pillFg, "#FFF8EC") : null
  };
}

function normalizePhoto(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    x: clamp(raw.x, -0.15, 1.15, 0.5),
    y: clamp(raw.y, -0.15, 1.15, 0.42),
    w: clamp(raw.w, 0.15, 1.3, 0.9),
    h: clamp(raw.h, 0.15, 1.3, 0.62),
    shape: PHOTO_SHAPES.includes(raw.shape) ? raw.shape : "rect",
    radius: clamp(raw.radius, 0, 240, 24),
    focus: ["center", "top", "bottom", "left", "right"].includes(raw.focus) ? raw.focus : "center",
    ring: raw.ring ? hexColor(raw.ring, "") || null : null,
    shadow: raw.shadow !== false,
    overlay: clamp(raw.overlay, 0, 0.9, 0),
    overlayColor: raw.overlayColor ? hexColor(raw.overlayColor, "#000000") : "#0B1F17"
  };
}

function normalizeBg(raw) {
  const bg = raw && typeof raw === "object" ? raw : {};
  return {
    type: bg.type === "gradient" ? "gradient" : "solid",
    from: hexColor(bg.from, "#FBF4E7"),
    to: hexColor(bg.to, bg.from ? hexColor(bg.from, "#FBF4E7") : "#F1E2CB"),
    angle: Math.round(clamp(bg.angle, 0, 360, 145)),
    texture: BG_TEXTURES.includes(bg.texture) ? bg.texture : "none"
  };
}

/**
 * Normaliza um plano vindo do Gemini (ou de qualquer fonte) para o
 * formato que o motor Canvas desenha. Nunca confia no JSON recebido.
 *
 * @param {object} raw plano cru
 * @param {{assets?: string[], format?: string, theme?: object}} opts
 */
export function normalizePlan(raw, opts = {}) {
  if (!raw || typeof raw !== "object") throw new Error("Plano de arte inválido.");
  const allowed = Array.isArray(opts.assets) && opts.assets.length ? new Set(opts.assets) : null;
  const fallbackTheme = opts.theme || THEME_HINTS[0];
  const formatId = FORMAT_IDS.includes(raw.format) ? raw.format : FORMAT_IDS.includes(opts.format) ? opts.format : "story";

  // Um texto por papel: o editor edita e arrasta por papel, sem ambiguidade.
  const byRole = new Map();
  for (const text of (Array.isArray(raw.texts) ? raw.texts : []).map(normalizeText)) {
    if (text && !byRole.has(text.role)) byRole.set(text.role, text);
  }
  const texts = [...byRole.values()].slice(0, 7);
  if (!texts.some(t => t.role === "title")) {
    const first = texts[0] || null;
    if (first) first.role = "title";
  }

  const ornaments = (Array.isArray(raw.ornaments) ? raw.ornaments : [])
    .filter(o => o && typeof o === "object")
    .map(o => ({
      id: String(o.id || o.assetId || "").replace(/[^a-z0-9._-]/gi, ""),
      x: clamp(o.x, -0.05, 1.05, 0.9),
      y: clamp(o.y, -0.05, 1.05, 0.1),
      size: clamp(o.size, 0.03, 0.7, 0.12),
      rotate: clamp(o.rotate, -180, 180, 0),
      opacity: clamp(o.opacity, 0.15, 1, 1)
    }))
    .filter(o => o.id && (!allowed || allowed.has(o.id)))
    .slice(0, 10);

  const branding = raw.branding && typeof raw.branding === "object" ? raw.branding : {};
  const photo = normalizePhoto(raw.photo);

  return {
    version: 1,
    concept: safeText(raw.concept, 48) || "Composição",
    format: formatId,
    theme: THEME_HINTS.some(t => t.id === raw.theme) ? raw.theme : opts.theme?.id || fallbackTheme.id,
    bg: normalizeBg(raw.bg || { from: fallbackTheme.bg }),
    photo,
    texts,
    ornaments,
    branding: {
      logo: branding.logo !== false,
      logoX: clamp(branding.logoX, 0, 1, 0.09),
      logoY: clamp(branding.logoY, 0, 1, 0.055),
      logoSize: clamp(branding.logoSize, 0.04, 0.24, 0.1),
      footer: branding.footer !== false
    },
    footerText: safeText(raw.footerText, 70)
  };
}

/**
 * Aplica as edições do Studio (textos, mostrar/ocultar, cor, tamanho,
 * alinhamento e arraste) sobre um plano. Devolve um plano novo.
 * dx/dy chegam em pixels do quadro (largura 1080).
 */
export function applyPlanEdits(plan, edits = {}) {
  if (!plan) return null;
  const fmt = formatById(plan.format);
  const overrides = edits.overrideTexts || {};
  const hidden = edits.hiddenTexts || {};
  const styles = edits.style || {};
  const next = { ...plan, texts: plan.texts.map(t => ({ ...t })) };

  const price = String(edits.priceOverride ?? "").trim();
  if (edits.showPrice === false) {
    next.texts = next.texts.filter(t => t.role !== "price");
  } else if (price) {
    const existing = next.texts.find(t => t.role === "price");
    if (existing) existing.text = price;
    else {
      next.texts.push({
        role: "price", text: price, x: 0.5, y: 0.8, w: 0.6, size: 30,
        font: "serif", weight: 600, color: null, align: "center",
        lineHeight: 1.14, caps: false, maxLines: 1, letterSpacing: 0,
        pill: true, pillBg: null, pillFg: null
      });
    }
  }

  next.texts = next.texts
    .filter(t => !hidden[t.role])
    .map(t => {
      const custom = overrides[t.role];
      const text = String(custom ?? "").trim() || t.text;
      const st = styles[t.role] || {};
      const out = { ...t, text };
      if (st.color) out.color = hexColor(st.color, t.color || "#22382F");
      if (st.align && ["left", "center", "right"].includes(st.align)) out.align = st.align;
      const scale = Number(st.scale);
      if (scale) out.size = Math.round(Math.max(10, Math.min(220, out.size * Math.max(0.55, Math.min(1.7, scale)))));
      const dx = Number(st.dx) || 0;
      const dy = Number(st.dy) || 0;
      out.x = clamp(out.x + dx / fmt.w, 0, 1, out.x);
      out.y = clamp(out.y + dy / fmt.h, 0, 1, out.y);
      return out;
    });

  // Textos livres criados no editor viram itens extras do plano.
  const extras = Array.isArray(edits.extras) ? edits.extras : [];
  const taken = new Set(next.texts.map(t => t.role));
  for (const extra of extras) {
    const text = safeText(extra && extra.text, 160);
    if (!text) continue;
    const role = taken.size && !taken.has("extra") ? "extra" : "info";
    if (taken.has(role)) continue;
    taken.add(role);
    next.texts.push({
      role,
      text,
      x: clamp(extra.x, 0, 1, 0.5),
      y: clamp(extra.y, 0, 1, 0.5),
      w: clamp(0.84, 0.2, 1, 0.84),
      size: Math.round(clamp(extra.size, 16, 120, 40)),
      font: "serif",
      weight: 600,
      color: extra.color ? hexColor(extra.color, "#22382F") : "#FFF8EC",
      align: ["left", "center", "right"].includes(extra.align) ? extra.align : "left",
      lineHeight: 1.16,
      caps: false,
      maxLines: 3,
      letterSpacing: 0,
      pill: false,
      pillBg: null,
      pillFg: null
    });
  }

  return next;
}

/** Arte tem conteúdo suficiente para valer um PNG? */
export function planIsUsable(plan) {
  return !!(plan && plan.texts && plan.texts.length);
}

/** Identidade do conceito: usada para evitar artes repetidas no lote. */
export function planSignature(plan) {
  if (!plan) return "";
  const shape = plan.photo ? `${plan.photo.shape}:${plan.photo.y.toFixed(2)}` : "no-photo";
  const roles = plan.texts.map(t => `${t.role}@${t.x.toFixed(2)},${t.y.toFixed(2)}`).join("|");
  return `${plan.format}|${shape}|${plan.bg.type}|${roles}`;
}
