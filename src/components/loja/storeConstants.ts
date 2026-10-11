export interface StoreEstampa {
  id: string;
  name: string;
  text: string;
  imageUrl?: string;
  ativo: boolean;
}

export interface StoreProduct {
  id: 'camiseta' | 'bone' | 'pochete';
  name: string;
  category: string;
  price: number;
  sizes: string[];
  colors: string[];
  icon: string;
  description: string;
  stock: number;
  active: boolean;
}

export const OFFICIAL_30_PRINT_WORDS = [
  'LEATHER',
  'MASTER',
  'OINK',
  'PIG',
  'PISS',
  'RUBBER',
  'SIR',
  'SLAVE',
  'SUB',
  'SLUT',
  'ALPHA',
  'BEAR',
  'CIGAR',
  'DADDY',
  'FISTER',
  'FISTEE',
  'KINK',
  'TWINK',
  'MASC',
  'FEMM TWINKER',
  'ATV',
  'PSS',
  'VRS',
  'BDSM',
  'PERV',
  'MARMITA',
  'BOOT',
  'FEET',
  'PUPPPY',
  'PET'
];

export const INITIAL_OFFICIAL_ESTAMPAS: StoreEstampa[] = OFFICIAL_30_PRINT_WORDS.map((word) => ({
  id: `est_${word.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
  name: word,
  text: word,
  imageUrl: '',
  ativo: true
}));

export const INITIAL_OFFICIAL_PRODUCTS: StoreProduct[] = [
  {
    id: 'camiseta',
    name: 'Camiseta Oficial RG',
    category: 'Vestuário',
    price: 99.00,
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto', 'Laranja'],
    icon: '/images/mockups/icons/icon_tshirt.png',
    description: 'Camiseta premium em algodão penteado com caimento impecável e estampa exclusiva.',
    stock: 100,
    active: true
  },
  {
    id: 'bone',
    name: 'Boné Oficial RG',
    category: 'Acessórios',
    price: 68.00,
    sizes: ['Único'],
    colors: ['Preto', 'Laranja'],
    icon: '/images/mockups/icons/icon_cap.png',
    description: 'Boné strapback estruturado de alta durabilidade com estampa frontal exclusiva.',
    stock: 100,
    active: true
  },
  {
    id: 'pochete',
    name: 'Pochete Slim RG',
    category: 'Acessórios',
    price: 73.00,
    sizes: ['Único'],
    colors: ['Preto', 'Laranja'],
    icon: '/images/mockups/icons/icon_bag.png',
    description: 'Pochete slim compacta crossbody de alta resistência à água e estampa frontal.',
    stock: 100,
    active: true
  }
];
