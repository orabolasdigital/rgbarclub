import React, { useState, useMemo } from 'react';
import { WhatsappLogo, CopySimple, Check, MagnifyingGlass, X, ShareNetwork } from '@phosphor-icons/react';

export interface HankyItem {
  sigla: string;
  traducao: string;
  corNome: string;
  hex: string;
  bgColor: string;
  textColor: string;
  esquerda: string;
  direita: string;
  categoria: string;
  isSpecial: boolean;
}

export const HANKY_DATA: HankyItem[] = [
  {
    "sigla": "Anything",
    "traducao": "VALE TUDO",
    "corNome": "LARANJA",
    "hex": "#FFA500",
    "bgColor": "#FFA500",
    "textColor": "#000000",
    "esquerda": "Quem curte fazer tudo com consentimento",
    "direita": "Quem curte receber tudo com consentimento",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Armpit",
    "traducao": "AXILA",
    "corNome": "MAGENTA",
    "hex": "#FF0090",
    "bgColor": "#FF0090",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte ter as axilas exploradas",
    "direita": "Quem curte explorar axilas do outro",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Bears",
    "traducao": "PELUDOS",
    "corNome": "CASTANHO",
    "hex": "#8B4513",
    "bgColor": "#8B4513",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem peludo",
    "direita": "Quem curte servir homens peludos",
    "categoria": "corpos",
    "isSpecial": false
  },
  {
    "sigla": "Bondage",
    "traducao": "PRIVAÇÃO",
    "corNome": "CINZA",
    "hex": "#A9A9A9",
    "bgColor": "#A9A9A9",
    "textColor": "#000000",
    "esquerda": "Quem curte amarrar e privar",
    "direita": "Quem curte ser amarrado e privado",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Cam",
    "traducao": "GRAVAÇÃO",
    "corNome": "PRETO COM BOLAS VERMELHAS",
    "hex": "#000000 / #FF0000",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte filmar ou ser filmado",
    "direita": "",
    "categoria": "gear",
    "isSpecial": true
  },
  {
    "sigla": "CBT",
    "traducao": "TORTURAR GENITAIS",
    "corNome": "AZUL PETRÓLEO",
    "hex": "#003366",
    "bgColor": "#003366",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte torturar genitais (mestre)",
    "direita": "Quem curte ter os genitais torturados (submisso)",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Chubby",
    "traducao": "GORDOS",
    "corNome": "OLIVA",
    "hex": "#808000",
    "bgColor": "#808000",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem gordo",
    "direita": "Quem curte servir homens gordos",
    "categoria": "corpos",
    "isSpecial": false
  },
  {
    "sigla": "Cigar",
    "traducao": "FUMANTE",
    "corNome": "BRONZE",
    "hex": "#CD7F32",
    "bgColor": "#CD7F32",
    "textColor": "#000000",
    "esquerda": "Quem curte fumar e cinzas",
    "direita": "Quem curte receber fumaça e cinzas",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Cop",
    "traducao": "FARDAS POLICIAIS",
    "corNome": "AZUL",
    "hex": "#0000FF",
    "bgColor": "#0000FF",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo policial",
    "direita": "Quem curte servir policiais",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Cowboy",
    "traducao": "RÚSTICO",
    "corNome": "TERRACOTA",
    "hex": "#E2725B",
    "bgColor": "#E2725B",
    "textColor": "#000000",
    "esquerda": "Quem é homem rústico",
    "direita": "Quem curte servir homens rústicos",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Cross",
    "traducao": "CROSSDRESSER",
    "corNome": "LAVANDA",
    "hex": "#E8B3FF",
    "bgColor": "#E8B3FF",
    "textColor": "#000000",
    "esquerda": "Quem curte crossdressers",
    "direita": "Quem é crossdresser",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Cum",
    "traducao": "PORRA",
    "corNome": "PÁLIDO",
    "hex": "#FFFFE0",
    "bgColor": "#FFFFE0",
    "textColor": "#000000",
    "esquerda": "Quem curte gozar no outro",
    "direita": "Quem curte receber gozo",
    "categoria": "watersports",
    "isSpecial": false
  },
  {
    "sigla": "Cuts",
    "traducao": "CORTAR",
    "corNome": "CHOCOLATE",
    "hex": "#7B3F00",
    "bgColor": "#7B3F00",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte cortar (mestre)",
    "direita": "Quem curte ser cortado (submisso)",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Daddy",
    "traducao": "MADUROS",
    "corNome": "VERDE",
    "hex": "#008000",
    "bgColor": "#008000",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem maduro",
    "direita": "Quem curte servir homens maduros",
    "categoria": "corpos",
    "isSpecial": false
  },
  {
    "sigla": "Feet",
    "traducao": "PÉS",
    "corNome": "MOSTARDA",
    "hex": "#FFDB58",
    "bgColor": "#FFDB58",
    "textColor": "#000000",
    "esquerda": "Quem curte ter os pés explorados",
    "direita": "Quem curte explorar os pés do outro",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Fist",
    "traducao": "PUNHO",
    "corNome": "VERMELHO",
    "hex": "#FF0000",
    "bgColor": "#FF0000",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte introduzir punhos (fister)",
    "direita": "Quem curte receber punhos (fistee)",
    "categoria": "fisting",
    "isSpecial": false
  },
  {
    "sigla": "Fuck",
    "traducao": "METER",
    "corNome": "AZUL MARINHO",
    "hex": "#000080",
    "bgColor": "#000080",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte comer cus (ativo)",
    "direita": "Quem curte dar o cu (passivo)",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Furry",
    "traducao": "PENTELHUDOS",
    "corNome": "LISTRAS PRETO & VERMELHO",
    "hex": "#000000 / #8B0000",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem pentelhudo",
    "direita": "Quem curte servir homens pentelhudos",
    "categoria": "corpos",
    "isSpecial": true
  },
  {
    "sigla": "Inter",
    "traducao": "INTERRACIAL",
    "corNome": "LISTRAS PRETO & BRANCO",
    "hex": "#000000 / #FFFFFF",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte interracial",
    "direita": "",
    "categoria": "corpos",
    "isSpecial": true
  },
  {
    "sigla": "Kinky",
    "traducao": "ALTERNATIVO",
    "corNome": "PINK",
    "hex": "#FF69B4",
    "bgColor": "#FF69B4",
    "textColor": "#000000",
    "esquerda": "Quem tem fetiches específicos ou raros",
    "direita": "Quem topa experimentar fetiches raros",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Leather",
    "traducao": "COURO",
    "corNome": "LISTRAS AZUL ESCURO & PRETO",
    "hex": "#0A1A3A / #000000",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo leather",
    "direita": "Quem curte servir leathers",
    "categoria": "bdsm",
    "isSpecial": true
  },
  {
    "sigla": "Military",
    "traducao": "FARDAS MILITARES",
    "corNome": "MUSGO",
    "hex": "#556B2F",
    "bgColor": "#556B2F",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo militar",
    "direita": "Quem curte servir militares",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Muscle",
    "traducao": "MUSCULOSO",
    "corNome": "OURO",
    "hex": "#D4AF37",
    "bgColor": "#D4AF37",
    "textColor": "#000000",
    "esquerda": "Quem curte ter os músculos explorados",
    "direita": "Quem curte homens musculosos",
    "categoria": "corpos",
    "isSpecial": false
  },
  {
    "sigla": "Orgy",
    "traducao": "GRUPAL",
    "corNome": "BRANCO COM BOLAS PRETAS",
    "hex": "#FFFFFF / #000000",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte grupal",
    "direita": "",
    "categoria": "gear",
    "isSpecial": true
  },
  {
    "sigla": "Pervet",
    "traducao": "CORROMPER",
    "corNome": "VERDE NEON",
    "hex": "#39FF14",
    "bgColor": "#39FF14",
    "textColor": "#000000",
    "esquerda": "Quem curte corromper novatos",
    "direita": "Quem curte ser corrompido",
    "categoria": "extremos",
    "isSpecial": false
  },
  {
    "sigla": "Petplay",
    "traducao": "ANIMAIS",
    "corNome": "LISTRAS AZUL ESCURO & CINZA ESCURO",
    "hex": "#0A1A3A / #333333",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte treinar pets (dono)",
    "direita": "Quem curte ser treinado (pet)",
    "categoria": "bdsm",
    "isSpecial": true
  },
  {
    "sigla": "Pierce",
    "traducao": "PERFURAR",
    "corNome": "ROXO",
    "hex": "#800080",
    "bgColor": "#800080",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte perfurar (mestre)",
    "direita": "Quem curte ser perfurado (submisso)",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Pilot",
    "traducao": "FARDAS PILOTOS",
    "corNome": "AZUL CHUMBO",
    "hex": "#35556B",
    "bgColor": "#35556B",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo piloto",
    "direita": "Quem curte servir pilotos",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Piss",
    "traducao": "MIJO",
    "corNome": "AMARELO",
    "hex": "#FFD700",
    "bgColor": "#FFD700",
    "textColor": "#000000",
    "esquerda": "Quem curte fornecer mijo",
    "direita": "Quem curte receber mijo",
    "categoria": "watersports",
    "isSpecial": false
  },
  {
    "sigla": "Punch",
    "traducao": "PANCADAS",
    "corNome": "VINHO",
    "hex": "#800020",
    "bgColor": "#800020",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte dar pancadas no ânus (fister)",
    "direita": "Quem curte receber pancadas no ânus (fistee)",
    "categoria": "fisting",
    "isSpecial": false
  },
  {
    "sigla": "Rimming",
    "traducao": "CUNETE",
    "corNome": "BEGE",
    "hex": "#F5F5DC",
    "bgColor": "#F5F5DC",
    "textColor": "#000000",
    "esquerda": "Quem curte fornecer cunete",
    "direita": "Quem curte receber cunete",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Rubber",
    "traducao": "ROUPAS DE LÁTEX",
    "corNome": "CHUMBO",
    "hex": "#36454F",
    "bgColor": "#36454F",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar roupas de borracha",
    "direita": "Quem curte servir homens de borracha",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "S&M",
    "traducao": "MASOQUISTA OU SÁDICO",
    "corNome": "PRETO",
    "hex": "#1C1C1C",
    "bgColor": "#1C1C1C",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte dominar (sadismo)",
    "direita": "Quem curte obedecer (masoquismo)",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Safe",
    "traducao": "PROTEGIDO",
    "corNome": "XADREZ PRETO & BRANCO",
    "hex": "#000000 / #FFFFFF",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar camisinha",
    "direita": "",
    "categoria": "gear",
    "isSpecial": true
  },
  {
    "sigla": "Sailor",
    "traducao": "FARDAS MARINHEIROS",
    "corNome": "AZUL ROYAL",
    "hex": "#4169E1",
    "bgColor": "#4169E1",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo marinheiro",
    "direita": "Quem curte servir marinheiros",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Scat",
    "traducao": "MERDA",
    "corNome": "MARROM",
    "hex": "#5C4033",
    "bgColor": "#5C4033",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte cagar",
    "direita": "Quem curte comer merda",
    "categoria": "extremos",
    "isSpecial": false
  },
  {
    "sigla": "Shaver",
    "traducao": "DEPILADOS",
    "corNome": "LISTRAS BRANCO & VERMELHO",
    "hex": "#FFFFFF / #FF3B3B",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem depilado ou liso",
    "direita": "Quem curte servir homens depilados",
    "categoria": "corpos",
    "isSpecial": true
  },
  {
    "sigla": "Skinhead",
    "traducao": "CARECA",
    "corNome": "BANDEIRA UK",
    "hex": "#012169 / #C8102E",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo skinhead",
    "direita": "Quem curte servir skinheads",
    "categoria": "fardas",
    "isSpecial": true
  },
  {
    "sigla": "Smeg",
    "traducao": "CEBO",
    "corNome": "ÂMBAR",
    "hex": "#FFBF00",
    "bgColor": "#FFBF00",
    "textColor": "#000000",
    "esquerda": "Quem curte fornecer cebo",
    "direita": "Quem curte receber cebo",
    "categoria": "extremos",
    "isSpecial": false
  },
  {
    "sigla": "Snot",
    "traducao": "CATARRO",
    "corNome": "LIMA",
    "hex": "#32CD32",
    "bgColor": "#32CD32",
    "textColor": "#000000",
    "esquerda": "Quem curte fornecer catarro",
    "direita": "Quem curte receber catarro",
    "categoria": "extremos",
    "isSpecial": false
  },
  {
    "sigla": "Spank",
    "traducao": "BATER",
    "corNome": "FÚCSIA",
    "hex": "#FF00FF",
    "bgColor": "#FF00FF",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte bater (ativo)",
    "direita": "Quem curte apanhar (passivo)",
    "categoria": "bdsm",
    "isSpecial": false
  },
  {
    "sigla": "Spit",
    "traducao": "CUSPE",
    "corNome": "PALHA",
    "hex": "#FFFACD",
    "bgColor": "#FFFACD",
    "textColor": "#000000",
    "esquerda": "Quem curte fornecer cuspe",
    "direita": "Quem curte receber cuspe",
    "categoria": "watersports",
    "isSpecial": false
  },
  {
    "sigla": "Sport",
    "traducao": "FARDAS ESPORTIVAS",
    "corNome": "PÚRPURA",
    "hex": "#6A0DAD",
    "bgColor": "#6A0DAD",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar estilo esportivo",
    "direita": "Quem curte servir atletas",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Suck",
    "traducao": "BOQUETE",
    "corNome": "AZUL CELESTE",
    "hex": "#79B9D3",
    "bgColor": "#79B9D3",
    "textColor": "#000000",
    "esquerda": "Quem curte mamar (ativo)",
    "direita": "Quem curte ser mamado (passivo)",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Suit",
    "traducao": "TERNOS",
    "corNome": "GRAFITE",
    "hex": "#474A51",
    "bgColor": "#474A51",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte usar ternos",
    "direita": "Quem curte servir executivos de terno",
    "categoria": "fardas",
    "isSpecial": false
  },
  {
    "sigla": "Tattoo",
    "traducao": "TATUAGEM",
    "corNome": "ANIMAL PRINT (LEOPARDO)",
    "hex": "#D4A373 / #000000",
    "bgColor": "#141414",
    "textColor": "#FFFFFF",
    "esquerda": "Quem é homem tatuado",
    "direita": "Quem curte servir homens tatuados",
    "categoria": "corpos",
    "isSpecial": true
  },
  {
    "sigla": "Teat",
    "traducao": "MAMILOS",
    "corNome": "LILÁS",
    "hex": "#C8A2C8",
    "bgColor": "#C8A2C8",
    "textColor": "#000000",
    "esquerda": "Quem curte ter os mamilos explorados",
    "direita": "Quem curte explorar mamilos do outro",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Toys",
    "traducao": "DILDOS",
    "corNome": "ROSA BEBÊ",
    "hex": "#F4C2C2",
    "bgColor": "#F4C2C2",
    "textColor": "#000000",
    "esquerda": "Quem curte introduzir dildos no outro",
    "direita": "Quem curte receber dildos",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Twink",
    "traducao": "NOVINHOS",
    "corNome": "AZUL BEBÊ",
    "hex": "#89CFF0",
    "bgColor": "#89CFF0",
    "textColor": "#000000",
    "esquerda": "Quem é homem novinho",
    "direita": "Quem curte servir homens novinhos",
    "categoria": "corpos",
    "isSpecial": false
  },
  {
    "sigla": "Undies",
    "traducao": "SUNGAS",
    "corNome": "VIOLETA",
    "hex": "#8F00FF",
    "bgColor": "#8F00FF",
    "textColor": "#FFFFFF",
    "esquerda": "Quem curte ter as cuecas exploradas",
    "direita": "Quem curte cheirar ou explorar cuecas",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Voyeur",
    "traducao": "OBSERVAR",
    "corNome": "BRANCO",
    "hex": "#FFFFFF",
    "bgColor": "#FFFFFF",
    "textColor": "#000000",
    "esquerda": "Quem curte observar outros homens",
    "direita": "Quem curte ser observado",
    "categoria": "gear",
    "isSpecial": false
  },
  {
    "sigla": "Wank",
    "traducao": "PUNHETA",
    "corNome": "AREIA",
    "hex": "#C2B280",
    "bgColor": "#C2B280",
    "textColor": "#000000",
    "esquerda": "Quem curte punheta mútua",
    "direita": "Quem curte ser masturbado",
    "categoria": "gear",
    "isSpecial": false
  }
];

const CATEGORIES = [
  { id: 'all', label: 'Todos (52)' },
  { id: 'fisting', label: 'Fisting & Impacto' },
  { id: 'bdsm', label: 'BDSM, Couro & Amarras' },
  { id: 'watersports', label: 'Watersports & Fluidos' },
  { id: 'gear', label: 'Underwear, Pés & Sexo' },
  { id: 'corpos', label: 'Corpos, Ursos & Pelos' },
  { id: 'fardas', label: 'Fardas & Uniformes' },
  { id: 'extremos', label: 'Extremos & Pig' }
];

export function HankyCodeTable() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [copiedSigla, setCopiedSigla] = useState<string | null>(null);

  // Normalização para busca insensível a acentos e maiúsculas
  const normalize = (str: string) => {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  };

  const filteredItems = useMemo(() => {
    const term = normalize(search);
    return HANKY_DATA.filter((item) => {
      const matchesCat = category === 'all' || item.categoria === category;
      if (!matchesCat) return false;
      if (!term) return true;

      const fullText = normalize(
        `${item.sigla} ${item.traducao} ${item.corNome} ${item.hex} ${item.esquerda} ${item.direita}`
      );
      return fullText.includes(term);
    });
  }, [search, category]);

  const generateShareText = (item: HankyItem) => {
    return `🧣 Código Hanky — RG Bar Club\n• Sigla: ${item.sigla}\n• Tradução: ${item.traducao}\n• Cor: ${item.corNome} (${item.hex})\n• Lado Esquerdo (Ativo/Dominador): ${item.esquerda || 'N/A'}\n• Lado Direito (Passivo/Submisso): ${item.direita || 'N/A'}\n\nConfira o guia completo no RG Bar Club:\nhttps://rgbarclub.com/guias/codigohankylinguagemsecreta`;
  };

  const handleShareWhatsapp = (item: HankyItem) => {
    const text = generateShareText(item);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCopy = (item: HankyItem) => {
    const text = generateShareText(item);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedSigla(item.sigla);
      setTimeout(() => setCopiedSigla(null), 2000);
    } else {
      alert('Texto copiado!');
    }
  };

  return (
    <div className="w-full my-8 not-prose font-barlow text-white">
      {/* CARD DE BUSCA E FILTROS RÁPIDOS */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#090909] border border-[#ff4d00]/40 shadow-[0_4px_30px_rgba(255,77,0,0.18)] mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 mb-4">
          <div className="relative flex-1 w-full">
            <MagnifyingGlass
              size={20}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar fetiche, tradução, cor ou sigla (ex: Fist, Piss, Couro, Vermelho)..."
              className="w-full bg-black/90 border border-white/20 focus:border-[#ff4d00] text-white pl-11 pr-24 py-3 rounded-xl text-base sm:text-lg font-barlow outline-none transition-all placeholder:text-gray-500 shadow-inner"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-gray-400 hover:text-[#ff4d00] font-oswald text-xs uppercase px-2 py-1 rounded bg-white/5 transition-colors"
                title="Limpar busca"
              >
                <X size={14} />
                <span>LIMPAR</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-center px-4 py-3 rounded-xl bg-[#ff4d00]/15 border border-[#ff4d00]/30 text-xs sm:text-sm font-oswald uppercase text-[#ff4d00] tracking-wider font-bold whitespace-nowrap">
            {filteredItems.length} de 52 opções
          </div>
        </div>

        {/* BOTÕES DE FILTRO RÁPIDO */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
          <span className="text-xs font-oswald text-gray-400 uppercase tracking-widest mr-1">
            Filtros Rápidos:
          </span>
          {CATEGORIES.map((cat) => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-oswald uppercase tracking-wider rounded-lg border transition-all cursor-pointer font-bold ${
                  isActive
                    ? 'bg-[#ff4d00] text-black border-[#ff4d00] shadow-[0_0_12px_rgba(255,77,0,0.4)] scale-105'
                    : 'bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* FEEDBACK CASO NENHUM ITEM SEJA ENCONTRADO */}
      {filteredItems.length === 0 && (
        <div className="p-8 text-center rounded-2xl bg-black/60 border border-white/10 my-6">
          <p className="font-oswald text-lg text-gray-300 uppercase">
            Nenhuma prática ou cor encontrada para "{search}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-[#ff4d00] text-black font-oswald uppercase tracking-widest text-xs font-bold hover:bg-white transition-colors"
          >
            Limpar filtros e ver todos os 52 itens
          </button>
        </div>
      )}

      {/* TABELA DESKTOP (VISÍVEL EM TELAS >= 900px) */}
      <div className="hidden lg:block overflow-x-auto rounded-2xl border-2 border-[#ff4d00]/30 shadow-[0_0_30px_rgba(255,77,0,0.12)] bg-black">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#ff4d00] text-black font-oswald uppercase text-sm tracking-wider font-bold">
              <th className="py-4 px-4 border-r border-black/20 text-center w-[12%]">SIGLA</th>
              <th className="py-4 px-4 border-r border-black/20 text-center w-[16%]">TRADUÇÃO</th>
              <th className="py-4 px-4 border-r border-black/20 text-center w-[20%]">COR &amp; HEX</th>
              <th className="py-4 px-4 border-r border-black/20 w-[24%]">
                ESQUERDA
                <span className="block text-[11px] font-barlow font-semibold normal-case tracking-normal opacity-90">
                  (Ativo / Dominador / Fornece)
                </span>
              </th>
              <th className="py-4 px-4 border-r border-black/20 w-[20%]">
                DIREITA
                <span className="block text-[11px] font-barlow font-semibold normal-case tracking-normal opacity-90">
                  (Passivo / Submisso / Recebe)
                </span>
              </th>
              <th className="py-4 px-3 text-center w-[8%]">COMPARTILHAR</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item, idx) => {
              const isCopied = copiedSigla === item.sigla;

              return (
                <tr
                  key={`${item.sigla}-${idx}`}
                  style={{
                    backgroundColor: item.bgColor,
                    color: item.textColor
                  }}
                  className="border-b border-black/20 hover:brightness-110 transition-all group"
                >
                  {/* SIGLA */}
                  <td className="py-3.5 px-4 text-center font-oswald font-bold uppercase tracking-wider text-base md:text-lg border-r border-black/15 shadow-sm">
                    {item.sigla}
                  </td>

                  {/* TRADUÇÃO (MESMA FONTE E PROPORÇÃO DA SIGLA, SEM PARÊNTESES) */}
                  <td className="py-3.5 px-4 text-center font-oswald font-bold uppercase tracking-wider text-base md:text-lg border-r border-black/15">
                    {item.traducao}
                  </td>

                  {/* COR + CÓDIGO HEX (SEM IMAGENS, SÓ TEXTO EXPLICATIVO PARA ESPECIAIS) */}
                  <td className="py-3.5 px-4 text-center border-r border-black/15">
                    <span className="block font-oswald font-bold uppercase text-xs tracking-wider">
                      {item.corNome}
                    </span>
                    <span
                      className={`inline-block text-[11px] font-mono font-bold tracking-wider px-2 py-0.5 rounded mt-1 ${
                        item.textColor === '#000000'
                          ? 'bg-black/15 text-black'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {item.hex}
                    </span>
                  </td>

                  {/* ESQUERDA */}
                  <td className="py-3.5 px-4 font-barlow text-sm font-semibold border-r border-black/15 leading-snug">
                    {item.esquerda || '—'}
                  </td>

                  {/* DIREITA */}
                  <td className="py-3.5 px-4 font-barlow text-sm font-semibold border-r border-black/15 leading-snug">
                    {item.direita || '—'}
                  </td>

                  {/* COMPARTILHAMENTO (WHATSAPP E COPIAR) */}
                  <td className="py-3.5 px-2 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {/* Botão WhatsApp */}
                      <button
                        type="button"
                        onClick={() => handleShareWhatsapp(item)}
                        title={`Compartilhar ${item.sigla} por WhatsApp`}
                        className={`p-2 rounded-lg transition-transform active:scale-90 cursor-pointer shadow-md ${
                          item.textColor === '#000000'
                            ? 'bg-black text-[#25D366] hover:bg-black/80'
                            : 'bg-white text-[#25D366] hover:bg-white/90'
                        }`}
                      >
                        <WhatsappLogo size={18} weight="fill" />
                      </button>

                      {/* Botão Copiar */}
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        title={`Copiar informações de ${item.sigla}`}
                        className={`p-2 rounded-lg transition-transform active:scale-90 cursor-pointer shadow-md relative ${
                          item.textColor === '#000000'
                            ? 'bg-black text-[#ff4d00] hover:bg-black/80'
                            : 'bg-white text-[#ff4d00] hover:bg-white/90'
                        }`}
                      >
                        {isCopied ? (
                          <Check size={18} weight="bold" className="text-green-500" />
                        ) : (
                          <CopySimple size={18} weight="bold" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* CARDS VERTICAIS MOBILE / TABLET (VISÍVEL EM TELAS < 900px) */}
      <div className="block lg:hidden space-y-4">
        {filteredItems.map((item, idx) => {
          const isCopied = copiedSigla === item.sigla;

          return (
            <div
              key={`mob-${item.sigla}-${idx}`}
              style={{
                backgroundColor: item.bgColor,
                color: item.textColor
              }}
              className="rounded-2xl p-4 sm:p-5 border-2 border-black/30 shadow-lg flex flex-col gap-3 transition-transform active:scale-[0.99]"
            >
              {/* TOPO DO CARD: SIGLA + TRADUÇÃO + COR */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-black/20">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-oswald font-black uppercase text-2xl tracking-wider">
                      {item.sigla}
                    </span>
                    <span className="font-oswald font-bold uppercase text-lg tracking-wider opacity-90">
                      • {item.traducao}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-oswald uppercase text-xs tracking-wider font-bold">
                      {item.corNome}
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                        item.textColor === '#000000'
                          ? 'bg-black/15 text-black'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {item.hex}
                    </span>
                  </div>
                </div>

                {/* BOTÕES DE COMPARTILHAMENTO NO CARD */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleShareWhatsapp(item)}
                    title="Compartilhar por WhatsApp"
                    className={`p-2 rounded-lg transition-transform active:scale-90 cursor-pointer shadow ${
                      item.textColor === '#000000'
                        ? 'bg-black text-[#25D366]'
                        : 'bg-white text-[#25D366]'
                    }`}
                  >
                    <WhatsappLogo size={18} weight="fill" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    title="Copiar informações"
                    className={`p-2 rounded-lg transition-transform active:scale-90 cursor-pointer shadow ${
                      item.textColor === '#000000'
                        ? 'bg-black text-[#ff4d00]'
                        : 'bg-white text-[#ff4d00]'
                    }`}
                  >
                    {isCopied ? (
                      <Check size={18} weight="bold" className="text-green-500" />
                    ) : (
                      <CopySimple size={18} weight="bold" />
                    )}
                  </button>
                </div>
              </div>

              {/* CORPO DO CARD: ESQUERDA E DIREITA */}
              <div className="space-y-2 text-sm font-barlow font-semibold">
                <div className="p-2.5 rounded-lg bg-black/10 border border-black/15">
                  <span className="block font-oswald uppercase text-[11px] tracking-wider opacity-80 mb-0.5">
                    ⬅️ ESQUERDA (Ativo / Dominador / Fornece):
                  </span>
                  <span>{item.esquerda || '—'}</span>
                </div>

                <div className="p-2.5 rounded-lg bg-black/10 border border-black/15">
                  <span className="block font-oswald uppercase text-[11px] tracking-wider opacity-80 mb-0.5">
                    ➡️ DIREITA (Passivo / Submisso / Recebe):
                  </span>
                  <span>{item.direita || '—'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
