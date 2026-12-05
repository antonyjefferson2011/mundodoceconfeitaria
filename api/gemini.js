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
     model:    "gemini-3.8-flash" (opcional: troca o modelo do Gemini),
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

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
// Reservas conhecidas, da mais nova para a mais antiga. O servidor também
// descobre os modelos reais da chave em /v1beta/models antes de desistir.
const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
// Sugestões para o campo "Modelo da IA" do Studio. O usuário pode digitar outro.
const SUGGESTED_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-4-argon"
];
const MODEL_RE = /^[a-z0-9][a-z0-9._-]{2,63}$/i;
const ENDPOINT = model => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

/** Nome de modelo vindo do cliente: só letras, números, ponto, hífen e _. */
function pickModel(value) {
  const raw = clean(value, 80).replace(/^models\//i, "");
  return MODEL_RE.test(raw) ? raw : "";
}

const MODEL_CACHE_MS = 5 * 60 * 1000;
const MODEL_SKIP = /(tts|image|live|audio|embedding|vision|exp\b|preview)/i;
let modelCache = { at: 0, models: [] };
let lastGoodModel = "";

/** Ordena modelos: versão mais alta primeiro, flash antes de lite. */
function scoreModel(id) {
  const m = /^gemini-(\d+)(?:\.(\d+))?/.exec(id);
  if (!m) return -1;
  const version = Number(m[1]) * 100 + Number(m[2] || 0);
  const kind = /flash/.test(id) ? (/-lite/.test(id) ? 0 : 2) : /pro/.test(id) ? 1 : -1;
  return version * 10 + kind;
}

/** Modelos que a chave pode usar para gerar texto (lista ao vivo, com cache). */
async function listModels(apiKey) {
  if (modelCache.at && Date.now() - modelCache.at < MODEL_CACHE_MS) return modelCache.models;
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
      headers: { "x-goog-api-key": apiKey }
    });
    const data = await res.json().catch(() => ({}));
    const rows = Array.isArray(data?.models) ? data.models : [];
    const models = rows
      .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map(m => String(m.name || "").replace(/^models\//, ""))
      .filter(id => /^gemini-\d/.test(id) && !MODEL_SKIP.test(id));
    if (models.length) modelCache = { at: Date.now(), models };
    return models;
  } catch (e) { return []; }
}

/** A família 3+ removeu parâmetros de amostragem; 1.x/2.x ainda aceitam.
 *  Para uma única arte o teto de saída é menor: a resposta volta bem antes
 *  do limite de 60s da função na Vercel (evita 504). */
function generationConfigFor(model, quantity = 1, schema = RESPONSE_SCHEMA) {
  const modern = /^gemini-([3-9]|\d{2,})/.test(model);
  const config = {
    maxOutputTokens: modern ? (quantity > 1 ? 16384 : 4096) : 4096,
    responseMimeType: "application/json",
    responseSchema: schema
  };
  if (!modern) { config.temperature = 1; config.topP = 0.95; }
  return config;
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

async function callGemini(model, apiKey, payload, timeoutMs = 20000, quantity = 1, config = null) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(5000, timeoutMs));
  try {
    const res = await fetch(ENDPOINT(model), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ ...payload, generationConfig: config || generationConfigFor(model, quantity) }),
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

/* ================================================================
   Cadastro de produto com IA  (POST /api/gemini { task: "product" })
   Recebe uma descrição curta ("naked cake de morango") e devolve
   nome, categoria, descrição, preço (0 = a combinar) e tamanhos.
   A chave continua só aqui no servidor.
   ================================================================ */

const PRODUCT_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    category: { type: "string" },
    description: { type: "string" },
    price: { type: "number" },
    options: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, price: { type: "number" } },
        required: ["label", "price"]
      }
    }
  },
  required: ["name", "category", "description", "price", "options"]
};

function productPrompt(brief, categories) {
  return `Cadastre este produto no cardápio da Mundo Doce Confeitaria:
"${brief}"

Categorias já usadas no painel: ${categories.length ? categories.join(", ") : "nenhuma ainda"}.

Responda somente o JSON, sem markdown:
{
  "name": "nome comercial curto, com iniciais maiúsculas, até 60 caracteres",
  "category": "categoria curta (reuse uma das existentes quando fizer sentido)",
  "description": "1 ou 2 frases, até 220 caracteres, tom acolhedor e artesanal",
  "price": 0,
  "options": [ { "label": "P (15 cm)", "price": 0 } ]
}

Regras:
- "price" é o preço em reais. Use 0 quando o valor não foi informado — no painel 0 significa "a combinar".
- Em "options", liste apenas tamanhos, sabores ou variações citados no pedido. Sem preço informado use 0; sem variações devolva [].
- Não invente sabores, recheios, tamanhos, prazos, quantidades ou preços que não estejam no texto.
- Se o pedido trouxer apenas o nome (ex.: "naked cake"), descreva o produto de forma genérica e apetitosa, sem detalhes inventados.
- Português do Brasil, sem emojis.`;
}

function productPhotoPrompt(brief, categories) {
  return `Você está vendo a foto de um produto da Mundo Doce Confeitaria (confeitaria artesanal brasileira).
${brief ? `O dono também escreveu: "${brief}".` : ""}

Categorias já usadas no painel: ${categories.length ? categories.join(", ") : "nenhuma ainda"}.

Responda somente o JSON, sem markdown:
{
  "name": "nome comercial curto, com iniciais maiúsculas, até 60 caracteres",
  "category": "categoria curta (reuse uma das existentes quando fizer sentido)",
  "description": "1 ou 2 frases, até 220 caracteres, tom acolhedor e artesanal",
  "price": 0,
  "options": []
}

Regras:
- Identifique o produto pelo que está visível na foto: formato, andares, cobertura, acabamento, decoração, tema e cores.
- Descreva apenas o que a foto (ou o texto do dono) mostra. Na dúvida sobre o sabor, descreva a aparência (ex.: "massa clara", "cobertura de chantilly", "frutas frescas por cima") em vez de inventar recheios.
- Não invente tamanho, peso, prazo, quantidade nem preço. Deixe "price" 0 e "options" [].
- Se a foto não mostrar um produto de confeitaria, devolva "name" e "description" vazios.
- Português do Brasil, sem emojis.`;
}

function normalizeProduct(raw, brief) {
  const src = raw && typeof raw === "object"
    ? (raw.product && typeof raw.product === "object" ? raw.product : raw)
    : {};
  const num = value => {
    const n = Number(String(value == null ? "" : value).replace(",", "."));
    return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  };
  const options = (Array.isArray(src.options) ? src.options : []).slice(0, 8).map(item => {
    if (typeof item === "string") return { label: clean(item, 40), price: 0 };
    const label = clean(item && item.label, 40);
    return label ? { label, price: num(item && item.price) } : null;
  }).filter(Boolean);
  return {
    name: clean(src.name, 70) || clean(brief, 70),
    category: clean(src.category, 40),
    description: clean(src.description, 300),
    price: num(src.price),
    options
  };
}

async function handleProduct(res, body, apiKey, clock) {
  const brief = clean(body.brief, 300) || clean(body.product && body.product.name, 80);
  const photo = dataUrlPart(body.image);
  if (body.image && !photo) {
    return res.status(400).json({
      error: "A foto enviada não pôde ser lida. Use JPG, PNG ou WebP.",
      code: "invalid_image"
    });
  }
  if (!brief && !photo) {
    return res.status(400).json({
      error: "Envie uma foto do produto ou descreva-o para a IA. Ex.: “naked cake de morango para 30 pessoas”.",
      code: "missing_brief"
    });
  }

  const warnings = [];
  const categories = (Array.isArray(body.categories) ? body.categories : [])
    .map(c => clean(c, 40)).filter(Boolean).slice(0, 20);

  const parts = [];
  if (photo) parts.push(photo);
  parts.push({ text: photo ? productPhotoPrompt(brief, categories) : productPrompt(brief, categories) });

  const payload = {
    contents: [{ role: "user", parts }],
    systemInstruction: {
      parts: [{ text: "Você organiza o cardápio de uma confeitaria artesanal brasileira. Responde sempre em JSON válido, no esquema pedido." }]
    }
  };

  const requested = pickModel(body.model);
  const primary = requested || DEFAULT_MODEL;
  if (body.model && !requested) warnings.push("O nome do modelo enviado é inválido; usei o modelo padrão.");

  const order = [];
  const seen = new Set();
  const addModel = id => {
    const name = String(id || "").replace(/^models\//i, "");
    if (!name || seen.has(name)) return;
    seen.add(name);
    order.push(name);
  };
  addModel(requested || lastGoodModel || primary);
  addModel(primary);
  FALLBACK_MODELS.forEach(addModel);
  // Não consulta /v1beta/models antes de tentar: isso gastava segundos à toa.
  // A lista da chave só entra se os modelos conhecidos falharem (abaixo).
  let listed = false;

  let text = null;
  let usedModel = "";
  let lastErr = null;
  let timedOut = false;

  for (let i = 0; i < order.length; i++) {
    const model = order[i];
    if (timeLeft(clock) < 6000) { timedOut = true; break; }
    try {
      const config = generationConfigFor(model, 1, PRODUCT_SCHEMA);
      config.maxOutputTokens = 1024;
      // Sem "raciocínio" longo: cadastro de produto é uma tarefa simples.
      // Modelos 2.5+/3 gastavam o tempo pensando e estouravam o 504.
      if (/^gemini-(2\.5|[3-9]|\d{2,})/.test(model)) config.thinkingConfig = /^gemini-2\.5-pro/.test(model) ? { thinkingBudget: 128 } : { thinkingBudget: 0 };
      const attempt = cfg => callGemini(model, apiKey, payload, Math.min(10000, timeLeft(clock) - 2000), 1, cfg);
      let result;
      try {
        result = await attempt(config);
      } catch (e1) {
        if (e1.status === 400 && config.thinkingConfig && timeLeft(clock) > 8000) {
          delete config.thinkingConfig;
          result = await attempt(config);
        } else throw e1;
      }
      text = result.text;
      usedModel = model;
      lastGoodModel = model;
      break;
    } catch (err) {
      lastErr = err;
      if (err.status === 429) {
        return res.status(429).json({
          error: "O Gemini está recebendo muitas solicitações agora. Tente de novo em alguns segundos.",
          code: "gemini_error"
        });
      }
      if (err.status === 401 || err.status === 403) {
        return res.status(400).json({
          error: `A chave do Gemini recusou a requisição (${err.message}). Confira a GEMINI_API_KEY na Vercel.`,
          code: "gemini_auth"
        });
      }
      const retryable = !err.status || err.status === 400 || err.status === 404 || err.status >= 500;
      if (!retryable) {
        return res.status(502).json({ error: `Falha ao falar com o Gemini: ${err.message}`, code: "gemini_error", model });
      }
      const hint = /models\/([a-z0-9][a-z0-9._-]{2,63})/i.exec(err.message || "");
      if (hint) addModel(hint[1]);
      if (i === order.length - 1 && !listed && timeLeft(clock) > 12000) {
        listed = true;
        (await listModels(apiKey))
          .slice()
          .sort((a, b) => scoreModel(b) - scoreModel(a))
          .slice(0, 2)
          .forEach(addModel);
      }
    }
  }

  if (!text) {
    if (timedOut) {
      return res.status(503).json({
        error: "O Gemini demorou demais para responder. Tente de novo em alguns segundos.",
        code: "gemini_timeout",
        models: order
      });
    }
    const detail = lastErr && lastErr.message ? ` (${lastErr.message})` : "";
    return res.status(400).json({
      error: `Nenhum modelo do Gemini respondeu${detail}. Tentei: ${order.join(", ")}.`,
      code: "model_not_found",
      models: order
    });
  }

  let parsed;
  try {
    parsed = extractJson(text);
  } catch (err) {
    return res.status(502).json({ error: err.message, code: "invalid_json" });
  }

  const product = normalizeProduct(parsed, brief);
  if (photo && !product.name) warnings.push("Não identifiquei um produto nesta foto; escreva o nome e a descrição manualmente.");
  if (!product.description) warnings.push("A IA não sugeriu descrição; escreva uma manualmente.");
  return res.status(200).json({ product, model: usedModel, warnings });
}

// Orçamento interno menor que os 60s de maxDuration: sobra tempo para
// tentar outro modelo e responder em vez de morrer com 504 do gateway.
const TIME_BUDGET_MS = 45000;

const startClock = () => ({ at: Date.now() });
const timeLeft = clock => TIME_BUDGET_MS - (Date.now() - clock.at);

export default async function handler(req, res) {
  const clock = startClock();
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "GET") {
    const available = process.env.GEMINI_API_KEY ? await listModels(process.env.GEMINI_API_KEY) : [];
    const models = available.length
      ? available.slice().sort((a, b) => scoreModel(b) - scoreModel(a)).slice(0, 12)
      : SUGGESTED_MODELS;
    return res.status(200).json({
      ok: true,
      configured: !!process.env.GEMINI_API_KEY,
      model: DEFAULT_MODEL,
      fallback: FALLBACK_MODELS[0],
      fallbacks: FALLBACK_MODELS,
      models,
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

  if (String(body.task || "") === "product") {
    return handleProduct(res, body, apiKey, clock);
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
  };

  const requestedModel = pickModel(body.model);
  const primaryModel = requestedModel || DEFAULT_MODEL;
  if (body.model && !requestedModel) warnings.push("O nome do modelo enviado é inválido; usei o modelo padrão.");

  // Ordem de tentativa: modelo pedido, reservas conhecidas e os modelos que a
  // própria chave informa em /v1beta/models (protege contra aposentadorias).
  const order = [];
  const seenModels = new Set();
  const addModel = id => {
    const name = String(id || "").replace(/^models\//i, "");
    if (!name || seenModels.has(name)) return;
    seenModels.add(name);
    order.push(name);
  };
  addModel(primaryModel);
  FALLBACK_MODELS.forEach(addModel);
  const available = await listModels(apiKey);
  available
    .slice()
    .sort((a, b) => scoreModel(b) - scoreModel(a))
    .slice(0, 3)
    .forEach(addModel);

  let result = null;
  let lastErr = null;
  let timedOut = false;
  for (const model of order) {
    if (timeLeft(clock) < 6000) { timedOut = true; break; }
    try {
      result = await callGemini(model, apiKey, payload, Math.min(20000, timeLeft(clock) - 2000), request.quantity);
      if (model !== primaryModel) {
        warnings.push(`O modelo ${primaryModel} não respondeu; usei ${model}. Se preferir outro, mude no campo “Modelo da IA”.`);
      }
      break;
    } catch (err) {
      lastErr = err;
      if (err.status === 429) {
        return res.status(429).json({
          error: "O Gemini está recebendo muitas solicitações agora. Tente de novo em alguns segundos.",
          code: "gemini_error"
        });
      }
      if (err.status === 401 || err.status === 403) {
        return res.status(400).json({
          error: `A chave do Gemini recusou a requisição (${err.message}). Confira a GEMINI_API_KEY na Vercel.`,
          code: "gemini_auth"
        });
      }
      const retryable = !err.status || err.status === 400 || err.status === 404 || err.status >= 500;
      if (!retryable) {
        return res.status(502).json({ error: `Falha ao falar com o Gemini: ${err.message}`, code: "gemini_error", model });
      }
      // Mensagens de modelo desligado indicam o substituto: "use models/gemini-3.8-flash".
      const hint = /models\/([a-z0-9][a-z0-9._-]{2,63})/i.exec(err.message || "");
      if (hint) addModel(hint[1]);
    }
  }

  if (!result) {
    if (timedOut) {
      return res.status(504).json({
        error: "O Gemini demorou demais para responder. Gere menos artes por vez ou tente de novo em alguns segundos.",
        code: "gemini_timeout",
        models: order
      });
    }
    const detail = lastErr?.message ? ` (${lastErr.message})` : "";
    return res.status(400).json({
      error: `Nenhum modelo do Gemini respondeu${detail}. Tentei: ${order.join(", ")}. Escolha outro no campo “Modelo da IA” ou apague o campo para usar o padrão.`,
      code: "model_not_found",
      models: order
    });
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
