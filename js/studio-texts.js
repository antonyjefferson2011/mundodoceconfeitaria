/* ================================================================
   Mundo Doce Studio — textos automáticos
   Frases curtas de divulgação. Nada de preço, sabor, ingrediente,
   promoção ou disponibilidade inventados: só copy genérica de marca.
   ================================================================ */

import { hashString } from "./studio-engine.js";

const CTA = [
  "Faça sua encomenda",
  "Consulte as opções",
  "Peça pelo WhatsApp",
  "Garanta o seu doce",
  "Fale com a gente"
];

export const COPY = {
  divulgar: {
    titles: [
      "Um toque de doçura para o seu dia",
      "Doçura feita com carinho",
      "Para adoçar o seu momento",
      "Um doce para cada ocasião",
      "Feito à mão, com calma"
    ],
    subs: [
      "Escolha o seu favorito e fale com a gente.",
      "Cada detalhe pensado para você.",
      "Uma seleção especial da nossa cozinha.",
      "Doçura artesanal para celebrar o dia.",
      "Tem sempre um doce esperando por você."
    ]
  },
  encomendas: {
    titles: [
      "Já pensou no doce da sua festa?",
      "Sua celebração merece doçura",
      "Vamos combinar a sua encomenda?",
      "Reserve o seu doce",
      "O doce da sua data especial"
    ],
    subs: [
      "Fale com a gente e monte a sua encomenda.",
      "Conte a data e a gente combina os detalhes.",
      "Encomendas com data marcada, do seu jeito.",
      "Escolha o doce e deixe o resto com a gente.",
      "Momentos especiais pedem um doce à altura."
    ]
  },
  destaque: {
    titles: [
      "O escolhido do dia",
      "Conheça de perto",
      "Direto da nossa cozinha",
      "Um detalhe a mais",
      "Destaque da vitrine"
    ],
    subs: [
      "Feito artesanalmente, do começo ao fim.",
      "Uma sugestão da Mundo Doce para hoje.",
      "Repare nos detalhes — é tudo feito à mão.",
      "Do nosso ateliê para a sua mesa.",
      "Uma escolha difícil de resistir."
    ]
  },
  novidades: {
    titles: [
      "Tem novidade por aqui",
      "Novidade na nossa cozinha",
      "Chegou para a vitrine",
      "Olha o que preparamos",
      "Mais uma criação da casa"
    ],
    subs: [
      "Dê uma olhada no que preparamos.",
      "Novidade saindo da nossa cozinha.",
      "Atualizamos a vitrine — vem ver.",
      "Um novo doce para a sua lista de favoritos.",
      "A Mundo Doce tem sempre algo novo."
    ]
  },
  sequencia: {
    titles: [
      "Doçura em cada detalhe",
      "Mundo Doce, feito à mão",
      "Um doce, um carinho",
      "A doçura da casa",
      "Do nosso ateliê para você"
    ],
    subs: [
      "Continue vendo os próximos Stories.",
      "Arraste para o próximo e escolha o seu.",
      "Cada arte é um convite para experimentar.",
      "Acompanhe a nossa seleção de hoje.",
      "Deslize para ver mais da nossa vitrine."
    ]
  }
};

export const NATAL_TITLES = [
  "Um toque de doçura para o seu Natal",
  "O Natal fica mais doce assim",
  "Seu momento especial merece um doce",
  "Um presente que também se saboreia",
  "Prepare sua celebração com a Mundo Doce",
  "Já imaginou esse sabor na sua ceia?"
];

export const NATAL_SUBS = [
  "Doçura artesanal para a sua celebração.",
  "Encomende o seu e receba o carinho em casa.",
  "A ceia fica completa com um doce da casa.",
  "Feito à mão para os dias mais especiais.",
  "Um detalhe doce para lembrar do Natal."
];

function pickFrom(pool, seed, used) {
  if (!pool.length) return "";
  const start = hashString(seed) % pool.length;
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(start + i) % pool.length];
    if (!used || !used.has(candidate)) {
      if (used) used.add(candidate);
      return candidate;
    }
  }
  // todas já usadas: repete, mas com um deslocamento diferente
  const fallback = pool[(start + 3) % pool.length];
  if (used) used.add(fallback);
  return fallback;
}

export function autoCopy({ objective = "divulgar", theme = "natal", seed = "", used } = {}) {
  const bank = COPY[objective] || COPY.divulgar;
  const natal = theme === "natal";
  const titles = natal ? [...NATAL_TITLES, ...bank.titles] : bank.titles;
  const subs = natal ? [...NATAL_SUBS, ...bank.subs] : bank.subs;
  const ctas = CTA;
  return {
    kicker: "",
    title: pickFrom(titles, seed + "|t|" + objective, used),
    subtitle: pickFrom(subs, seed + "|s|" + objective, used),
    cta: pickFrom(ctas, seed + "|c|" + objective, used)
  };
}
