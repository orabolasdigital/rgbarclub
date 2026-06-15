import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, writeBatch, collection } from 'firebase/firestore';

const app = initializeApp({
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: "AIzaSyDHgiGXN8VyQEvGzleTgK6KDhxT8Gd6Z7A",
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
  storageBucket: "gen-lang-client-0089905952.firebasestorage.app",
  messagingSenderId: "458369863669"
});
const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

async function seed() {
  const batch = writeBatch(db);

  // Settings
  batch.set(doc(db, 'settings', 'contato'), {
    whatsapp: '11999999999',
    email: 'contato@rgbarclub.com',
    instagram: '@rgbarclub',
    address: 'Próximo do metrô republica, Centro, São Paulo'
  });

  batch.set(doc(db, 'settings', 'pdv_config'), {
    taxaServico: 10,
    markupPadrao: 50
  });

  batch.set(doc(db, 'settings', 'store_config'), {
    active: true,
    localPickupDiscount: 5,
    cepOrigem: '01041001'
  });

  // Produtos teste loja
  const p1Ref = doc(collection(db, 'produtos'));
  batch.set(p1Ref, {
    nome: 'Camiseta RG Essential',
    grupo: 'Loja',
    categoria: 'Vestuário',
    custo: 40,
    venda: 89.90,
    estoqueAtual: 50,
    estoqueMaximo: 100,
    showOnSite: true,
    ativo: true,
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto', 'Branco'],
    images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=500'],
    description: 'Camiseta premium com silk em relevo.'
  });

  // Produtos teste bar
  const b1Ref = doc(collection(db, 'produtos'));
  batch.set(b1Ref, {
    nome: 'Cerveja Heineken',
    grupo: 'Bar',
    categoria: 'Bebidas',
    custo: 5,
    venda: 15,
    estoqueAtual: 100,
    showOnSite: false,
    ativo: true
  });
  
  // Leads (clientes teste)
  const l1Ref = doc(collection(db, 'leads'));
  batch.set(l1Ref, {
    name: 'Cliente Teste',
    email: 'teste@email.com',
    whatsapp: '11900000000',
    cpf: '00000000000',
    docType: 'cpf',
    createdAt: Date.now()
  });

  // Config de Combos
  const c1Ref = doc(db, 'settings', 'combos');
  batch.set(c1Ref, {
    items: []
  });

  try {
    await batch.commit();
    console.log("Configs seeded successfully!");
  } catch(e) {
    console.error("Error seeding configs:", e);
  }
  process.exit(0);
}

seed();
