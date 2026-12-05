/* ================================================================
   Mundo Doce Studio — renderizador de composições livres
   Desenha no Canvas 2D o plano de arte que o Gemini devolveu
   (fundo, foto, textos, ornamentos e marca). Sem templates fixos:
   cada arte é uma composição própria descrita em JSON.
   ================================================================ */

import { formatById } from "../lib/composition.js";
import { wrapText, coverRect } from "./studio-engine.js";

const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const SANS = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';

const DEFAULT_PALETTE = {
  ink: "#1E3A2F",
  soft: "rgba(30,58,47,.72)",
  accent: "#9B2230",
  onAccent: "#FFF8EF",
  gold: "#B08B55"
};

function roundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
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

function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, Math.PI * 1.5, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function circlePath(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
  ctx.closePath();
}

function clipPhoto(ctx, shape, x, y, w, h, radius) {
  if (shape === "circle") { circlePath(ctx, x, y, w, h); return; }
  if (shape === "arch") { archPath(ctx, x, y, w, h); return; }
  roundRect(ctx, x, y, w, h, radius);
}

function drawCover(ctx, img, x, y, w, h, focus) {
  const rect = coverRect(img.naturalWidth || img.width, img.naturalHeight || img.height, w, h, focus);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, x, y, w, h);
}

function gradientFill(ctx, w, h, bg) {
  if (bg.type !== "gradient") {
    ctx.fillStyle = bg.from;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const angle = ((bg.angle - 90) * Math.PI) / 180;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const cx = w / 2;
  const cy = h / 2;
  const g = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
  g.addColorStop(0, bg.from);
  g.addColorStop(1, bg.to);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawTexture(ctx, w, h, bg) {
  if (bg.texture === "none") return;
  const rnd = prng(Math.round(bg.angle * 97 + w));
  ctx.save();
  if (bg.texture === "dots") {
    const gap = Math.round(w / 16);
    ctx.fillStyle = "rgba(255,255,255,.18)";
    for (let y = gap; y < h; y += gap) {
      for (let x = gap; x < w; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.2, w / 720), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bg.texture === "grain") {
    for (let i = 0; i < 900; i++) {
      ctx.globalAlpha = 0.03 + rnd() * 0.05;
      ctx.fillStyle = rnd() > 0.5 ? "#ffffff" : "#000000";
      const s = 1 + rnd() * 2.4;
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
  } else if (bg.texture === "rings") {
    ctx.strokeStyle = "rgba(255,255,255,.14)";
    ctx.lineWidth = Math.max(1, w / 900);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.18, w * (0.12 + i * 0.09), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPhoto(ctx, photo, img, w, h, scale) {
  if (!photo || !img) return;
  const pw = photo.w * w;
  const ph = photo.h * h;
  const px = photo.x * w - pw / 2;
  const py = photo.y * h - ph / 2;

  ctx.save();
  if (photo.shadow) {
    ctx.shadowColor = "rgba(20,16,10,.34)";
    ctx.shadowBlur = 40 * scale;
    ctx.shadowOffsetY = 18 * scale;
  }
  clipPhoto(ctx, photo.shape, px, py, pw, ph, photo.radius * scale);
  ctx.fillStyle = "#E8DFCC";
  ctx.fill();
  ctx.restore();

  ctx.save();
  clipPhoto(ctx, photo.shape, px, py, pw, ph, photo.radius * scale);
  ctx.clip();
  drawCover(ctx, img, px, py, pw, ph, photo.focus);
  if (photo.overlay > 0) {
    const g = ctx.createLinearGradient(0, py + ph * 0.45, 0, py + ph);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, hexToRgba(photo.overlayColor, photo.overlay));
    ctx.fillStyle = g;
    ctx.fillRect(px, py + ph * 0.45, pw, ph * 0.55);
  }
  ctx.restore();

  if (photo.ring) {
    ctx.save();
    clipPhoto(ctx, photo.shape, px, py, pw, ph, photo.radius * scale);
    ctx.strokeStyle = photo.ring;
    ctx.lineWidth = Math.max(2, 6 * scale);
    ctx.stroke();
    ctx.restore();
  }
}

function hexToRgba(hex, alpha) {
  const h = String(hex || "#000000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

function defaultColor(role, palette) {
  if (role === "kicker") return palette.accent;
  if (role === "cta" || role === "price") return palette.onAccent;
  if (role === "subtitle" || role === "info") return palette.soft;
  return palette.ink;
}

/** Desenha um texto do plano e devolve a caixa ocupada (para arrastar). */
function drawText(ctx, item, w, h, scale, palette, boxes, bottom = h, placed = []) {
  const size = Math.max(10, item.size * scale);
  const family = item.font === "sans" ? SANS : SERIF;
  const content = item.caps ? item.text.toUpperCase() : item.text;
  const maxWidth = Math.max(40, item.w * w);
  const lineTop = item.y * h;

  ctx.save();
  ctx.font = `${item.weight} ${size}px ${family}`;
  ctx.textBaseline = "top";
  if ("letterSpacing" in ctx && item.letterSpacing) ctx.letterSpacing = `${item.letterSpacing * scale}px`;

  const { lines } = wrapText(m => ctx.measureText(m).width, content, maxWidth, item.maxLines);
  if (!lines.length) { ctx.restore(); return; }
  const widths = lines.map(l => ctx.measureText(l).width);
  const widest = Math.max(...widths);
  const lineH = size * item.lineHeight;
  const blockH = lineH * lines.length;

  let top = Math.max(6, Math.min(bottom - blockH, Math.max(6, lineTop)));
  let left;
  if (item.align === "center") left = item.x * w - widest / 2;
  else if (item.align === "right") left = item.x * w - widest;
  else left = item.x * w;
  left = Math.min(w - widest - 6, Math.max(6, left));

  const padX = Math.max(12, 22 * scale);
  const padY = Math.max(8, 14 * scale);

  // Evita textos empilhados: se a caixa invadir uma já desenhada, sobe acima dela.
  const halfW = widest / 2;
  const boxLeft = item.align === "center" ? item.x * w - halfW : item.align === "right" ? item.x * w - widest : item.x * w;
  for (let guard = 0; guard < 4; guard++) {
    const hit = placed.find(p => boxLeft < p.right && boxLeft + widest > p.left && top < p.bottom + 8 && top + blockH > p.top - 8);
    if (!hit) break;
    top = Math.max(6, hit.top - blockH - 10);
  }

  if (item.pill) {
    const bg = item.pillBg || palette.accent;
    const fg = item.pillFg || palette.onAccent;
    ctx.fillStyle = bg;
    roundRect(ctx, left - padX, top - padY, widest + padX * 2, blockH + padY * 2, Math.min(blockH + padY * 2, 999) / 2);
    ctx.fill();
    ctx.fillStyle = fg;
  } else {
    ctx.fillStyle = item.color || defaultColor(item.role, palette);
  }
  if (item.shadow) {
    ctx.shadowColor = "rgba(0,0,0,.38)";
    ctx.shadowBlur = 18 * scale;
    ctx.shadowOffsetY = 4 * scale;
  }

  lines.forEach((line, i) => {
    const lw = widths[i];
    let lx = item.align === "center" ? left + widest / 2 - lw / 2
      : item.align === "right" ? left + widest - lw
        : left;
    ctx.textAlign = "left";
    ctx.fillText(line, lx, top + i * lineH);
  });
  ctx.restore();

  if (boxes && item.role) {
    placed.push({ top, bottom: top + blockH, left: Math.min(left, boxLeft), right: Math.max(left, boxLeft) + widest });
    boxes.push({
      role: item.role,
      x: Math.round(left - (item.pill ? padX : 0)),
      y: Math.round(top - (item.pill ? padY : 0)),
      w: Math.round(widest + (item.pill ? padX * 2 : 0)),
      h: Math.round(blockH + (item.pill ? padY * 2 : 0)),
      align: item.align
    });
  }
}

function drawLogo(ctx, logo, branding, w, h) {
  if (!logo || !branding.logo) return;
  const size = branding.logoSize * w;
  const cx = branding.logoX * w;
  const cy = branding.logoY * h;
  const x = cx - size / 2;
  const y = cy - size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFDF8";
  ctx.fill();
  ctx.clip();
  drawCover(ctx, logo, x, y, size, size, "center");
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 1, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,253,248,.85)";
  ctx.lineWidth = Math.max(1.5, w / 360);
  ctx.stroke();
  ctx.restore();
}

function drawFooter(ctx, plan, contact, w, h, palette) {
  if (!plan.branding.footer) return;
  const lines = [
    plan.footerText || "",
    contact?.handle ? "@" + String(contact.handle).replace(/^@/, "") : "",
    contact?.whatsapp ? "WhatsApp " + contact.whatsapp : ""
  ].filter(Boolean);
  if (!lines.length) return;
  const size = Math.max(13, Math.round(w / 44));
  const margin = Math.round(w * 0.085);
  ctx.save();
  ctx.fillStyle = palette.soft;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = `500 ${size}px ${SANS}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
  let y = h - margin;
  for (let i = lines.length - 1; i >= 0; i--) {
    ctx.fillText(lines[i], w / 2, y);
    y -= size * 1.5;
  }
  ctx.restore();
}

/**
 * Monta a arte a partir do plano.
 * @param {HTMLCanvasElement} canvas
 * @param {{plan:object, img?:HTMLImageElement, ornaments?:object, logo?:HTMLImageElement,
 *          contact?:{handle?:string,whatsapp?:string}, palette?:object}} opts
 */
export function renderComposition(canvas, opts = {}) {
  const plan = opts.plan;
  if (!plan) throw new Error("Composição sem plano.");
  const fmt = formatById(plan.format);
  const w = fmt.w;
  const h = fmt.h;
  const scale = w / 1080;
  const palette = { ...DEFAULT_PALETTE, ...(opts.palette || {}) };

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  gradientFill(ctx, w, h, plan.bg);
  drawTexture(ctx, w, h, plan.bg);
  drawPhoto(ctx, plan.photo, opts.img, w, h, scale);

  // Ornamentos: y é relativo à altura do quadro, como nos textos.
  const boxes = [];
  if (Array.isArray(plan.ornaments) && opts.ornaments) {
    for (const o of plan.ornaments) {
      const asset = opts.ornaments[o.id];
      if (!asset || !asset.img) continue;
      const width = o.size * w;
      const height = width * (asset.ratio || 1);
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, o.opacity));
      ctx.translate(o.x * w, o.y * h);
      ctx.rotate((o.rotate * Math.PI) / 180);
      ctx.drawImage(asset.img, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
  }

  // Rodapé (contato) ocupa a faixa inferior: nenhum texto é posicionado em cima dele.
  const footerLines = plan.branding?.footer
    ? [plan.footerText, opts.contact?.handle, opts.contact?.whatsapp].filter(Boolean).length
    : 0;
  const footerBand = footerLines
    ? Math.round(w * 0.085) + footerLines * Math.max(13, Math.round(w / 44)) * 1.5 + 26
    : 6;
  const placed = [];
  for (const item of plan.texts || []) {
    drawText(ctx, item, w, h, scale, palette, boxes, h - footerBand, placed);
  }

  drawLogo(ctx, opts.logo, plan.branding, w, h);
  drawFooter(ctx, plan, opts.contact || {}, w, h, palette);

  return { format: plan.format, w, h, boxes };
}

/** Miniatura JPEG para a galeria de resultados. */
export function compositionPreview(canvas, width = 432) {
  const ratio = canvas.height / canvas.width;
  const prev = document.createElement("canvas");
  prev.width = width;
  prev.height = Math.round(width * ratio);
  const ctx = prev.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, prev.width, prev.height);
  return prev.toDataURL("image/jpeg", 0.86);
}
