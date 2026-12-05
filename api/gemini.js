/* ================================================================
   Mundo Doce Studio — diretor de arte (Gemini)
   Função serverless da Vercel. A chave fica SÓ no servidor:
   variável de ambiente GEMINI_API_KEY.

   POST /api/gemini
   {
     product:  { name, description, price, category },
     photo:    "data:image/jpeg;base64,..." | null,
     formats:  ["story","post","promo"],
     quantity: 1..6,
     objective: "divulgar" | "encomendas" | ...,
     theme:    "natal" | ... | "livre",
     info:     "informações que devem aparecer",
     model:    "gemini-2.5-flash" (opcional: troca o modelo do Gemini),
     includeContact: true,
     business: { name, instagram, whatsappLabel, about },
     assets:   { ornaments:[{id,label}], backgrounds:[...], elements:[...] }
   }
   → { arts: [plano...], model, warnings }

   O Gemini escolhe livremente posições, cores e elementos e devolve
   JSON. Quem desenha é o motor Canvas do projeto, com os arquivos
   reais — nenhuma foto de produto é gerada por IA.
   ================================================================ */

import {
  FORMATS, FORMAT_IDS, THEME_HINTS, TEXT_ROLES, normalizePlan, planIsUsable, planSignature
} from "../lib/composition.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";
// Sugestões para o campo "Modelo da IA" do Studio. O usuário pode digitar outro.
const SUGGESTED_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-1.5-pro"
];
const MODEL_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/i;
const ENDPOINT = model => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

/** Nome de modelo vindo do cliente: só letras, números, ponto, hífen e _. */
function pickModel(value) {
  const raw = clean(value, 80).replace(/^models\//i, "");
  return MODEL_RE.test(raw) ? raw : "";
}

const MAX_BODY = 6 * 1024 * 1024; // 6 MB (foto já vem reduzida pelo cliente)
const MAX_ARTS = 6;

const OBJECTIVE_LABEL = {
  divulgar: "divulgar os produtos da confeitaria",
  encomendas: "abrir encomendas com data marcada",
  destaque: "destacar um produto específico",
  novidades: "mostrar novidades da vitrine",
  sequencia: "criar uma sequência de Stories de venda"
};

const clean = (value, max = 200) => String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    try { return JSON.parse(req.body); } catch (e) { throw new Error("Corpo da requisição não é JSON válido."); }
  }
  return {};
}

function dataUrlPart(value) {
  const raw = String(value || "");
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(raw);
  if (!m) return null;
  const data = m[2].replace(/\s+/g, "");
  if (data.length > MAX_BODY * 0.75) return null;
  return { inline_data: { mime_type: m[1], data } };
}

function assetList(input) {
  const out = [];
  if (!input || typeof input !== "object") return out;
  for (const key of ["ornaments", "backgrounds", "elements"]) {
    const list = Array.isArray(input[key]) ? input[key] : [];
    for (const item of list.slice(0, 80)) {
      const id = clean(item && (item.id || item), 60).replace(/[^a-z0-9._-]/gi, "");
      if (!id) continue;
      out.push({ id, category: key, label: clean(item && item.label, 60) || id });
    }
  }
  return out;
}

function sanitizeRequest(body) {
  const formats = (Array.isArray(body.formats) ? body.formats : [])
    .filter(f => FORMAT_IDS.includes(f));
  const uniqueFormats = [...new Set(formats)];
  if (!uniqueFormats.length) uniqueFormats.push("story");

  const product = body.product && typeof body.product === "object" ? body.product : {};
  const business = body.business && typeof body.business === "object" ? body.business : {};

  return {
    product: {
      name: clean(product.name, 70),
      description: clean(product.description, 300),
      price: clean(product.price, 24),
      category: clean(product.category, 40)
    },
    photo: dataUrlPart(body.photo),
    formats: uniqueFormats,
    quantity: Math.max(1, Math.min(MAX_ARTS, Number(body.quantity) || 1)),
    objective: Object.prototype.hasOwnProperty.call(OBJECTIVE_LABEL, body.objective) ? body.objective : "divulgar",
    theme: clean(body.theme, 30) || "livre",
    info: clean(body.info, 240),
    includeContact: body.includeContact !== false,
    business: {
      name: clean(business.name, 60) || "Mundo Doce Confeitaria",
      instagram: clean(business.instagram, 60),
      whatsappLabel: clean(business.whatsappLabel, 30),
      about: clean(business.about, 240)
    },
    assets: assetList(body.assets),
    seed: Number(body.seed) || Date.now() % 100000
  };
}

function themeBlock(themeId) {
  if (themeId === "livre") {
    return `Tema visual: LIVRE. Escolha uma paleta coerente com a Mundo Doce (creme, verde profundo, vinho, dourado, rosé) ou uma variação elegante dela.`;
  }
  const theme = THEME_HINTS.find(t => t.id === themeId) || THEME_HINTS[0];
  return `Tema visual: ${theme.label}. Use como base a paleta fundo ${theme.bg}, tinta ${theme.ink}, destaque ${theme.accent} (pode variar tons próximos).`;
}

function buildPrompt(req, warnings) {
  const { product, formats, quantity, objective, theme, info, includeContact, business, assets, seed } = req;
  const formatList = formats.map(f => `${FORMATS[f].label} (${FORMATS[f].w}×${FORMATS[f].h})`).join(", ");
  const allowed = assets.map(a => `${a.id} [${a.category}]${a.label && a.label !== a.id ? " — " + a.label : ""}`);
  const contact = [
    includeContact && business.instagram ? `Instagram @${business.instagram.replace(/^@/, "")}` : "",
    includeContact && business.whatsappLabel ? `WhatsApp ${business.whatsappLabel}` : ""
  ].filter(Boolean);

  const productLines = [
    product.name ? `- Nome: ${product.name}` : "- Nome: (não informado — use um texto genérico de marca, sem inventar nome de produto)",
    product.category ? `- Categoria: ${product.category}` : "",
    product.description ? `- Descrição informada: ${product.description}` : "",
    product.price ? `- Preço informado: ${product.price}` : "- Preço: NÃO informado. Não escreva preço nenhum."
  ].filter(Boolean).join("\n");

  const variations = [
    "foto sangrada ocupando todo o fundo, texto em bloco sólido",
    "foto em janela recortada (arco, círculo ou retângulo arredondado) sobre fundo trabalhado",
    "composição dividida: metade foto, metade cor de fundo com textos",
    "foto centralizada com moldura fina e ornamentos nos cantos",
    "foto em cartão inclinado com sombra e etiqueta de preço",
    "foto pequena em destaque no alto e tipografia grande embaixo",
    "colagem editorial com dois blocos de cor e respiro grande",
    "foto em faixa horizontal no meio, textos acima e abaixo",
    "foto com degradê escuro na base e texto claro por cima",
    "foto com moldura dupla e selo circular de destaque"
  ];

  const schemaHint = `Cada arte é um objeto:
{
  "concept": "apelido curto do conceito (até 6 palavras)",
  "format": ${JSON.stringify(formats)},
  "theme": ${JSON.stringify(theme === "livre" ? THEME_HINTS.map(t => t.id) : [theme])},
  "bg": { "type": "solid|gradient", "from": "#hex", "to": "#hex", "angle": 0-360, "texture": "none|dots|grain|rings" },
  "photo": { "x":0..1, "y":0..1, "w":0..1, "h":0..1, "shape":"rect|arch|circle", "radius":0..240, "focus":"center|top|bottom|left|right", "ring":"#hex ou null", "shadow":true, "overlay":0..0.9, "overlayColor":"#hex" },
  "texts": [ { "role":"kicker|title|subtitle|cta|price|info|extra", "text":"...", "x":0..1, "y":0..1, "w":0.15..1, "size":14..190, "font":"serif|sans", "weight":400|500|600|700, "color":"#hex", "align":"left|center|right", "lineHeight":0.9..1.9, "caps":false, "maxLines":1..5, "letterSpacing":0..14, "pill":false, "pillBg":"#hex", "pillFg":"#hex" } ],
  "ornaments": [ { "id":"<id da lista de assets>", "x":0..1, "y":0..1, "size":0.03..0.7, "rotate":-180..180, "opacity":0.15..1 } ],
  "branding": { "logo":true, "logoX":0..1, "logoY":0..1, "logoSize":0.04..0.24, "footer":true },
  "footerText": "linha curta opcional (até 70 caracteres)"
}
Coordenadas são relativas ao quadro (0 = borda esquerda/topo, 1 = borda direita/base). "size" dos textos é em pixels de um quadro de 1080 de largura. Em "photo", x/y são o CENTRO da foto e w/h são a largura e a altura dela. Use no máximo um texto por role (title, subtitle, cta, price, kicker, info, extra).`;

  return `Você é o diretor de arte da ${business.name}, confeitaria artesanal brasileira. Sua tarefa: criar ${quantity} composições de arte COMPLETAMENTE DIFERENTES entre si para Instagram, descritas em JSON, seguindo exatamente o esquema abaixo.

IDENTIDADE DA MARCA
- Nome: ${business.name}
${business.about ? `- Sobre: ${business.about}` : ""}
${contact.length ? `- Contato que pode aparecer: ${contact.join(" · ")}` : "- Não inclua contato."}
- Estilo: artesanal, acolhedor, elegante, sem excesso de elementos. Tipografia serifada para títulos, sem serifa para apoios. Muito respiro e hierarquia clara.

PRODUTO
${productLines}

OBJETIVO DA PUBLICAÇÃO
${OBJECTIVE_LABEL[objective]}

${themeBlock(theme)}

FORMATOS PERMITIDOS
${formatList}
Distribua as ${quantity} artes entre esses formatos (a maioria no primeiro formato). O campo "format" de cada arte precisa ser um destes ids: ${JSON.stringify(formats)}.

O QUE PRECISA APARECER
${info ? `- ${info}` : "- Nada além do nome do produto e da marca."}
${product.price ? `- Preço: ${product.price} (pode aparecer em um texto com role "price" ou "pill").` : ""}

ASSETS DISPONÍVEIS (use SOMENTE estes ids em "ornaments"; se não precisar, deixe a lista vazia)
${allowed.length ? allowed.join("\n") : "- Nenhum asset disponível: deixe ornaments vazio e resolva tudo com cor, tipografia e recortes."}
Assets de "backgrounds" podem ser usados como fundo? NÃO por id: o fundo é sempre cor/grade (campo bg). Use somente "ornaments" e "elements" nos ornamentos.
${assets.filter(a => a.category === "backgrounds").length ? "- Fundos disponíveis (referência de textura, não use id): " + assets.filter(a => a.category === "backgrounds").map(a => a.label).join(", ") : ""}

REGRAS OBRIGATÓRIAS
1. Nunca invente sabor, ingrediente, recheio, peso, prazo, desconto ou preço. Só use o que foi informado acima.
2. Cada arte precisa de estrutura DIFERENTE: mude posição da foto, recorte, alinhamento do texto, fundo, uso de cor e quantidade de elementos. É proibido repetir a mesma composição com só a cor trocada.
3. Varie os conceitos entre estas direções (uma por arte): ${variations.slice(0, Math.max(quantity, 3)).join(" | ")}.
4. Textos curtos: título com no máximo 8 palavras, subtítulo com no máximo 14, CTA com no máximo 4. Escreva em português do Brasil.
5. Respeite a área segura: nada de texto colado nas bordas (mantenha x/y entre 0.07 e 0.93) e evite sobrepor textos. O rodapé com o contato ocupa a faixa inferior a partir de y≈0.84 em qualquer formato: não coloque título, preço nem CTA ali (o motor reajusta, mas o resultado fica melhor quando o plano já respeita).
6. A foto quando existir é a protagonista: não cubra o produto com texto. Se a foto for enviada, observe o enquadramento e escolha "focus" coerente.
7. Use no máximo 5 textos e no máximo 6 ornamentos por arte. Nem toda arte precisa de ornamento.
8. Cores em hexadecimal de 6 dígitos. Garanta contraste legível entre texto e fundo.
9. Responda APENAS o JSON, sem markdown, no formato {"arts": [ ... ${quantity} objetos ... ]}.

Semente de variação: ${req.seed}.

ESQUEMA
${schemaHint}`;
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    arts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          concept: { type: "string" },
          format: { type: "string", enum: FORMAT_IDS },
          theme: { type: "string" },
          bg: {
            type: "object",
            properties: {
              type: { type: "string" }, from: { type: "string" }, to: { type: "string" },
              angle: { type: "number" }, texture: { type: "string" }
            }
          },
          photo: {
            type: "object",
            properties: {
              x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, h: { type: "number" },
              shape: { type: "string" }, radius: { type: "number" }, focus: { type: "string" },
              ring: { type: "string" }, shadow: { type: "boolean" },
              overlay: { type: "number" }, overlayColor: { type: "string" }
            }
          },
          texts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                role: { type: "string", enum: TEXT_ROLES },
                text: { type: "string" },
                x: { type: "number" }, y: { type: "number" }, w: { type: "number" },
                size: { type: "number" }, font: { type: "string" }, weight: { type: "number" },
                color: { type: "string" }, align: { type: "string" },
                lineHeight: { type: "number" }, caps: { type: "boolean" },
                maxLines: { type: "number" }, letterSpacing: { type: "number" },
                pill: { type: "boolean" }, pillBg: { type: "string" }, pillFg: { type: "string" }
              },
              required: ["role", "text"]
            }
          },
          ornaments: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" }, x: { type: "number" }, y: { type: "number" },
                size: { type: "number" }, rotate: { type: "number" }, opacity: { type: "number" }
              },
              required: ["id"]
            }
          },
          branding: {
            type: "object",
            properties: {
              logo: { type: "boolean" }, logoX: { type: "number" }, logoY: { type: "number" },
              logoSize: { type: "number" }, footer: { type: "boolean" }
            }
          },
          footerText: { type: "string" }
        },
        required: ["concept", "format", "texts"]
      }
    }
  },
  required: ["arts"]
};

function extractJson(text) {
  const raw = String(text || "").trim();
  if (!raw) throw new Error("O Gemini não devolveu texto.");
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
  const body = fenced ? fenced[1].trim() : raw;
  try {
    return JSON.parse(body);
  } catch (e) {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(body.slice(start, end + 1));
    throw new Error("O Gemini devolveu um JSON inválido.");
  }
}

async function callGemini(model, apiKey, payload) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    const res = await fetch(ENDPOINT(model), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data?.error?.message || `A API do Gemini respondeu ${res.status}.`;
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map(p => p.text || "").join("");
    return { text, usage: data?.usageMetadata || null, model };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      configured: !!process.env.GEMINI_API_KEY,
      model: DEFAULT_MODEL,
      fallback: FALLBACK_MODEL,
      models: SUGGESTED_MODELS,
      formats: FORMAT_IDS
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "GEMINI_API_KEY não configurada. Adicione a variável de ambiente na Vercel (Project → Settings → Environment Variables) e faça um novo deploy.",
      code: "missing_key"
    });
  }

  let body;
  try {
    body = readBody(req);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }

  const request = sanitizeRequest(body);
  const warnings = [];
  if (!request.product.name) warnings.push("O produto chegou sem nome; os textos serão genéricos.");
  if (request.photo === null && body.photo) warnings.push("A foto do produto foi ignorada (formato ou tamanho inválido).");

  const allowedIds = request.assets.map(a => a.id);
  const prompt = buildPrompt(request, warnings);
  const parts = [];
  if (request.photo) parts.push(request.photo);
  parts.push({ text: prompt });

  const payload = {
    contents: [{ role: "user", parts }],
    systemInstruction: {
      parts: [{
        text: "Você é diretor de arte sênior de uma confeitaria artesanal. Responde sempre em JSON válido, no esquema pedido, com composições originais e legíveis."
      }]
    },
    generationConfig: {
      temperature: 1,
      topP: 0.95,
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA
    }
  };

  const requestedModel = pickModel(body.model);
  if (body.model && !requestedModel) warnings.push("O nome do modelo enviado é inválido; usei o modelo padrão.");

  let result;
  let model = requestedModel || DEFAULT_MODEL;
  const fallbackModel = FALLBACK_MODEL && FALLBACK_MODEL !== model ? FALLBACK_MODEL : "";
  try {
    result = await callGemini(model, apiKey, payload);
  } catch (err) {
    const retryable = err.status === 404 || /not found|not supported|not available|does not exist/i.test(err.message || "");
    if (!retryable) {
      const status = err.status === 429 ? 429 : err.status >= 500 ? 502 : 400;
      return res.status(status).json({
        error: err.status === 429
          ? "O Gemini está recebendo muitas solicitações agora. Tente de novo em alguns segundos."
          : `Falha ao falar com o Gemini: ${err.message}`,
        code: "gemini_error",
        model
      });
    }
    if (!fallbackModel) {
      return res.status(400).json({
        error: `O modelo "${model}" não está disponível para esta chave (${err.message}). Escolha outro no campo “Modelo da IA” e gere de novo.`,
        code: "model_not_found",
        model
      });
    }
    const failedModel = model;
    model = fallbackModel;
    try {
      result = await callGemini(model, apiKey, payload);
      warnings.push(`O modelo ${failedModel} não respondeu; usei ${model}. Se preferir outro, mude no campo “Modelo da IA”.`);
    } catch (second) {
      return res.status(400).json({
        error: `Nem o modelo "${failedModel}" nem o reserva "${model}" responderam (${second.message}). Escolha outro no campo “Modelo da IA” e gere de novo.`,
        code: "model_not_found",
        model: failedModel
      });
    }
  }

  let parsed;
  try {
    parsed = extractJson(result.text);
  } catch (err) {
    return res.status(502).json({ error: err.message, code: "invalid_json" });
  }

  const rawArts = Array.isArray(parsed?.arts) ? parsed.arts : Array.isArray(parsed) ? parsed : [];
  if (!rawArts.length) {
    return res.status(502).json({ error: "O Gemini não devolveu nenhuma arte.", code: "empty" });
  }

  const arts = [];
  const seen = new Set();
  for (const raw of rawArts.slice(0, MAX_ARTS)) {
    try {
      const plan = normalizePlan(raw, {
        assets: allowedIds,
        format: request.formats[0],
        theme: THEME_HINTS.find(t => t.id === request.theme) || THEME_HINTS[0]
      });
      if (!request.formats.includes(plan.format)) plan.format = request.formats[0];
      if (!planIsUsable(plan)) continue;
      const signature = planSignature(plan);
      if (seen.has(signature)) continue;
      seen.add(signature);
      arts.push(plan);
    } catch (e) { /* plano inválido: segue para o próximo */ }
  }

  if (!arts.length) {
    return res.status(502).json({
      error: "As artes vieram incompletas. Tente gerar novamente com outra direção de arte.",
      code: "unusable"
    });
  }

  const uniqueConcepts = new Set(arts.map(a => a.concept.toLowerCase())).size;
  if (uniqueConcepts < arts.length) warnings.push("Algumas artes ficaram com conceitos parecidos; use Regenerar para variar.");
  if (arts.length < request.quantity) warnings.push(`Pedimos ${request.quantity} artes e o modelo devolveu ${arts.length}.`);

  return res.status(200).json({
    arts,
    model: result.model,
    usage: result.usage,
    warnings
  });
}
