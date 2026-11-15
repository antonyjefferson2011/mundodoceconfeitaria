// Configuração central do projeto Mundo Doce Confeitaria
export const firebaseConfig = {
  apiKey: "AIzaSyBzu1y9NAKdXgQZ33K19mBBT2TcykIIEG8",
  authDomain: "mundodoceconfeitaria-747ac.firebaseapp.com",
  projectId: "mundodoceconfeitaria-747ac",
  storageBucket: "mundodoceconfeitaria-747ac.firebasestorage.app",
  messagingSenderId: "38544494086",
  appId: "1:38544494086:web:7a2bc81507e4963c537d87",
  measurementId: "G-3RH5055PHE"
};

// Chave ImgBB padrão (pode ser trocada no painel: Configurações > ImgBB)
export const IMGBB_DEFAULT_KEY = "297f89c06ba3098a98c55de5cb4e4e82";

export const DEFAULT_BUSINESS = {
  name: "Mundo Doce Confeitaria",
  whatsapp: "5586999785285",
  whatsappLabel: "(86) 99978-5285",
  instagram: "mundo_doce_confeitariartesanal",
  instagramUrl: "https://www.instagram.com/mundo_doce_confeitariartesanal/",
  about: "Confeitaria artesanal feita com carinho: bolos, fatias e sobremesas para adoçar seus momentos especiais."
};

export const DEFAULT_CATEGORIES = ["Bolos de festa", "Bolos caseiros", "Fatias"];

// Catálogo inicial (fotos reais enviadas). Preço 0 = "sob consulta": defina os valores no painel.
export const SEED_PRODUCTS = [
  { name: "Naked Cake Red Velvet", category: "Bolos de festa", price: 0, image: "assets/img/bolo-1.jpg", description: "Camadas de red velvet com creme e morangos frescos, finalizado com laço dourado." },
  { name: "Red Velvet com Ganache", category: "Bolos de festa", price: 0, image: "assets/img/bolo-2.jpg", description: "Massa red velvet coberta com ganache de chocolate, granulado e morangos." },
  { name: "Bolo Red Velvet com Chantilly", category: "Bolos de festa", price: 0, image: "assets/img/bolo-6.jpg", description: "Red velvet recheado e coberto com chantilly, decorado com morangos." },
  { name: "Mini Naked Cake com Morangos", category: "Bolos de festa", price: 0, image: "assets/img/bolo-5.jpg", description: "Bolo pequeno com cobertura cremosa, morangos e laço." },
  { name: "Bolo Mesclado", category: "Bolos caseiros", price: 0, image: "assets/img/bolo-3.jpg", description: "Bolo artesanal de massa mesclada, fofinho e úmido." },
  { name: "Bolo com Cobertura de Chocolate", category: "Bolos caseiros", price: 0, image: "assets/img/bolo-4.jpg", description: "Bolo caseiro com calda cremosa de chocolate e granulado." },
  { name: "Bolo de Maracujá", category: "Bolos caseiros", price: 0, image: "assets/img/bolo-9.jpg", description: "Bolo com cobertura cremosa e calda de maracujá." },
  { name: "Fatia de Red Velvet", category: "Fatias", price: 0, image: "assets/img/bolo-8.jpg", description: "Fatia de red velvet com recheio cremoso e morango." }
];

export const SEED_GALLERY = [1,2,3,4,5,6,7,8,9].map(n => ({ url: `assets/img/bolo-${n}.jpg`, caption: "" }));
