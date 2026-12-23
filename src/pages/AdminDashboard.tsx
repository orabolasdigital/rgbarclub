import React, { useState, useEffect } from "react";
import { db } from "../lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  getDocs,
} from "firebase/firestore";
import { GenericCrud, CrudSchema } from "../components/admin/GenericCrud";
import { AdminMercadoPagoConfig } from "../components/admin/AdminMercadoPagoConfig";
import { AdminMediaLibrary } from "../components/admin/AdminMediaLibrary";

import { AdminHomeConfig } from "../components/admin/AdminHomeConfig";
import { AdminSobreConfig } from "../components/admin/AdminSobreConfig";
import { AdminGalleryConfig } from "../components/admin/AdminGalleryConfig";
import { AdminAgendaConfig } from "../components/admin/AdminAgendaConfig";
import { AdminEmailFlowsConfig } from "../components/admin/AdminEmailFlowsConfig";
import { AdminLocationConfig } from "../components/admin/AdminLocationConfig";
import { AdminMassageConfig } from "../components/admin/AdminMassageConfig";
import { AdminBarberConfig } from "../components/admin/AdminBarberConfig";
import { AdminEventDetailsConfig } from "../components/admin/AdminEventDetailsConfig";
import { AdminDocumentConfig } from "../components/admin/AdminDocumentConfig";
import { DEFAULT_RULES_DATA } from "../data/defaultRules";
import { DEFAULT_POLICIES_DATA } from "../data/defaultPolicies";
import { DEFAULT_PRIVACY_DATA } from "../data/defaultPrivacy";

import AdminLayoutConfig from "../components/admin/AdminLayoutConfig";
import { AdminBarConfig } from "../components/admin/AdminBarConfig";
import { AdminProdutosConfig } from "../components/admin/AdminProdutosConfig";
import { AdminTributacaoConfig } from "../components/admin/AdminTributacaoConfig";

import { AdminToysConfig } from "../components/admin/AdminToysConfig";
import { AdminShippingConfig } from "../components/admin/AdminShippingConfig";
import { AdminVoucherConfig } from "../components/admin/AdminVoucherConfig";
import { AdminContatosConfig } from "../components/admin/AdminContatosConfig";
import { AdminTrackingConfig } from "../components/admin/AdminTrackingConfig";
import { AdminPageBanners } from "../components/admin/AdminPageBanners";
import { AdminMembersConfig } from "../components/admin/AdminMembersConfig";
import { AdminGuiasConfig } from "../components/admin/AdminGuiasConfig";

const SCHEMAS: Record<string, CrudSchema> = {
  events: {
    collectionName: "events",
    title: "Página Agenda",
    fields: [
      { name: "title", label: "Título da Festa", type: "text", required: true },
      {
        name: "category",
        label: "Categorias",
        type: "select",
        options: [
          { value: "semanal", label: "Semanal" },
          { value: "mensal", label: "Mensal" },
          { value: "especial", label: "Especial" },
          { value: "todos", label: "Todos" },
          { value: "feriado", label: "Feriado" },
        ],
      },
      {
        name: "date",
        label: "Data (YYYY-MM-DD)",
        type: "date",
        required: true,
      },
      { name: "time", label: "Horário", type: "text" },
      { name: "theme", label: "Tema Principal", type: "text" },
      {
        name: "highlight",
        label: "Destaque (ex: Troca-troca de cuecas)",
        type: "text",
      },
      { name: "publico", label: "Público Alvo", type: "text" },
      { name: "desafio", label: "Desafio da Noite", type: "text" },
      { name: "priceAdvance", label: "Valor Antecipado (R$)", type: "number" },
      { name: "priceDoor", label: "Valor Portaria (R$)", type: "number" },
      { name: "promo", label: "Promoção (Opcional)", type: "text" },
      { name: "dressCode", label: "Dress Code", type: "text" },
      {
        name: "imageUrl",
        label: "Banner da Festa (Transformado em WebP)",
        type: "image",
      },
      { name: "description", label: "Descrição Detalhada", type: "textarea" },
      { name: "tributacao", label: "Categoria Tributária (ID)", type: "text" },
    ],
  },
  guides: {
    collectionName: "guides",
    title: "Página Guias (Blog)",
    fields: [
      { name: "title", label: "Título do Guia", type: "text", required: true },
      { name: "excerpt", label: "Resumo Curto", type: "textarea" },
      { name: "imageUrl", label: "Imagem de Capa (WebP)", type: "image" },
      {
        name: "content",
        label: "Conteúdo (Visual)",
        type: "richtext",
        required: true,
      },
    ],
  },
  menuItems: {
    collectionName: "menuItems",
    title: "Página Cardápio",
    fields: [
      { name: "name", label: "Nome do Item", type: "text", required: true },
      {
        name: "category",
        label: "Categoria",
        type: "select",
        options: [
          { value: "drink", label: "Bebida" },
          { value: "food", label: "Comida" },
          { value: "combo", label: "Combos" },
          { value: "autoral", label: "Autorais" },
        ],
        required: true,
      },
      { name: "price", label: "Preço (R$)", type: "number", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "imageUrl", label: "Imagem (Opcional)", type: "image" },
      { name: "tributacao", label: "Categoria Tributária (ID)", type: "text" },
    ],
  },
  accessories: {
    collectionName: "accessories",
    title: "Página Toys",
    fields: [
      { name: "name", label: "Nome", type: "text", required: true },
      {
        name: "category",
        label: "Categoria",
        type: "select",
        options: [
          { value: "Lingerie", label: "Lingerie" },
          { value: "Toy", label: "Toys" },
          { value: "Acessorio", label: "Acessórios" },
        ],
        required: true,
      },
      { name: "price", label: "Preço (R$)", type: "number", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "imageUrl", label: "Imagem (WebP)", type: "image" },
      { name: "tributacao", label: "Categoria Tributária", type: "text" },
    ],
  },
  rules: {
    collectionName: "rules",
    title: "Página Regras",
    fields: [
      { name: "title", label: "Título da Regra", type: "text", required: true },
      { name: "order", label: "Ordem de Exibição", type: "number" },
      { name: "description", label: "Descrição", type: "textarea" },
    ],
  },

  crm: {
    collectionName: "leads",
    title: "CRM / Cadastros",
    fields: [
      { name: "name", label: "Nome", type: "text", required: true },
      { name: "email", label: "E-mail", type: "text" },
      { name: "phone", label: "Telefone / WhatsApp", type: "text" },
      { name: "origin", label: "Origem", type: "text" },
      { name: "reservationDate", label: "Data Reserva", type: "text" },
      { name: "reservationTime", label: "Hora Reserva", type: "text" },
      { name: "notes", label: "Observações", type: "textarea" },
    ],
  },
  compras: {
    collectionName: "compras",
    title: "Página Compras e Reservas",
    fields: [
      { name: "key", label: "Chave do Texto", type: "text", required: true },
      { name: "value", label: "Texto", type: "textarea", required: true },
    ],
  },
  termos: {
    collectionName: "termos",
    title: "Página Termos e Privacidade",
    fields: [
      {
        name: "key",
        label: "Identificador do Texto",
        type: "text",
        required: true,
      },
      { name: "value", label: "Conteúdo", type: "textarea", required: true },
    ],
  },
  tributacao: {
    collectionName: "tax_categories",
    title: "Categorias de Tributação",
    fields: [
      {
        name: "name",
        label: "Nome da Categoria (ex: Bebida Fria, Vestuário)",
        type: "text",
        required: true,
      },
      {
        name: "ncm",
        label: "NCM (Nomenclatura Comum do Mercosul)",
        type: "text",
        required: true,
      },
      {
        name: "cfop",
        label: "CFOP (Código Fiscal de Operações e Prestações)",
        type: "text",
        required: true,
      },
      { name: "cst", label: "CST", type: "text" },
      { name: "csosn", label: "CSOSN", type: "text" },
      { name: "icms", label: "ICMS", type: "text" },
      {
        name: "cest",
        label: "CEST (Código Especificador da Substituição Tributária)",
        type: "text",
      },
      { name: "cst_pis", label: "CST PIS", type: "text" },
      { name: "pis", label: "PIS", type: "text" },
      { name: "cst_cofins", label: "CST COFINS", type: "text" },
      { name: "cofins", label: "COFINS", type: "text" },
      { name: "cst_ibs_cbs", label: "CST IBS/CBS", type: "text" },
      { name: "class_trib", label: "Classe Trib.", type: "text" },
      { name: "cbs", label: "CBS", type: "text" },
      { name: "ibs_estadual", label: "IBS Estadual", type: "text" },
      { name: "ibs_municipal", label: "IBS Municipal", type: "text" },
    ],
  },
};

import { PDVProdutosConsolidado } from "./pdv/tabs/PDVProdutosConsolidado";
import { PDVRelatorios } from "./pdv/tabs/PDVRelatorios";
import { AdminAcessosConfig } from "../components/admin/AdminAcessosConfig";
import { AdminPageVisibility } from "../components/admin/AdminPageVisibility";
import { AdminCommercialModulesConfig } from "../components/admin/AdminCommercialModulesConfig";
import { AdminInterativosDjsConfig } from "../components/admin/AdminInterativosDjsConfig";

const DEMO_DURATION_SECONDS = 5 * 60; // 5 minutos de degustação demonstrativa

const ITEM_MODULES: Record<string, { module: 'presenca' | 'operacoes' | 'retencao' | 'expansao'; label: string }> = {
  // Presença (Todas as páginas + Pagamento + Vinculações + Drive)
  homeConfig: { module: 'presenca', label: 'Presença' },
  sobreConfig: { module: 'presenca', label: 'Presença' },
  galleryConfig: { module: 'presenca', label: 'Presença' },
  guidesConfig: { module: 'presenca', label: 'Presença' },
  rules: { module: 'presenca', label: 'Presença' },
  membersConfig: { module: 'presenca', label: 'Presença' },
  compras: { module: 'presenca', label: 'Presença' },
  termos: { module: 'presenca', label: 'Presença' },
  exibicao: { module: 'presenca', label: 'Presença' },
  eventDetailsConfig: { module: 'presenca', label: 'Presença' },
  mercadopago: { module: 'presenca', label: 'Presença' },
  trackingConfig: { module: 'presenca', label: 'Presença' },
  media: { module: 'presenca', label: 'Presença' },

  // Operações (Balcão PDV + Eventos + Bar + Tributação + Acessos)
  pdv: { module: 'operacoes', label: 'Operações' },
  events: { module: 'operacoes', label: 'Operações' },
  bar: { module: 'operacoes', label: 'Operações' },
  tributacaoConfig: { module: 'operacoes', label: 'Operações' },
  acessos: { module: 'operacoes', label: 'Operações' },

  // Retenção (Relatórios + Cadastros + Mensagens + Automações + Banners)
  relatorios: { module: 'retencao', label: 'Retenção' },
  crm: { module: 'retencao', label: 'Retenção' },
  voucherConfig: { module: 'retencao', label: 'Retenção' },
  emailConfig: { module: 'retencao', label: 'Retenção' },
  pageBanners: { module: 'retencao', label: 'Retenção' },

  // Expansão (Interativos e DJs + Barbearia + Massagem + Locações + Loja + Frete)
  interativosDjs: { module: 'expansao', label: 'Expansão' },
  barberConfig: { module: 'expansao', label: 'Expansão' },
  massageConfig: { module: 'expansao', label: 'Expansão' },
  locationConfig: { module: 'expansao', label: 'Expansão' },
  produtos: { module: 'expansao', label: 'Expansão' },
  shippingConfig: { module: 'expansao', label: 'Expansão' },
};


export const DEFAULT_PUBLIC_USERS = [
  { id: "suporte", name: "SUPORTE", email: "orabolasdigital" },
  { id: "anderson", name: "Anderson", email: "Anderson" },
  { id: "marcelo", name: "Marcelo", email: "Marcelo" },
  { id: "freela", name: "Freela", email: "Freela" }
];

const getInitialPublicUsers = (): any[] => {
  try {
    const cached = localStorage.getItem('rg_admin_public_users');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_PUBLIC_USERS;
};

export function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState(() => {
    const lastUser = sessionStorage.getItem("adminUsername");
    if (lastUser) return lastUser;
    const initialList = getInitialPublicUsers();
    return initialList[0]?.email || initialList[0]?.name || "orabolasdigital";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [adminCategory, setAdminCategory] = useState<string>("todos");
  const [modules, setModules] = useState<any>({
    presenca: true,
    operacoes: true,
    retencao: true,
    expansao: true
  });
  const [commercialModules, setCommercialModules] = useState<any>(null);

  const [currentAdminUser, setCurrentAdminUser] = useState<any>(null);

  const [publicUsers, setPublicUsers] = useState<any[]>(getInitialPublicUsers);
  const [demoSecondsLeft, setDemoSecondsLeft] = useState<number>(DEMO_DURATION_SECONDS);
  const [demoExpired, setDemoExpired] = useState<boolean>(false);
  const [showContractPopup, setShowContractPopup] = useState<boolean>(false);
  const [demoToast, setDemoToast] = useState<string | null>(null);
  const [supportWhatsapp, setSupportWhatsapp] = useState<string>("5511926596659");

  const storedAdminUser = (sessionStorage.getItem("adminUsername") || username || "").toLowerCase().trim();
  const isSuporte =
    currentAdminUser?.name?.toUpperCase() === "SUPORTE" ||
    currentAdminUser?.role === "suporte" ||
    storedAdminUser === "orabolasdigital" ||
    storedAdminUser === "suporte";
  const isAnderson =
    currentAdminUser?.name?.toUpperCase() === "ANDERSON" ||
    storedAdminUser === "anderson" ||
    currentAdminUser?.email?.toLowerCase() === "andergomes.sp@gmail.com";
  const isDemoMode = isAuthenticated && !isSuporte && !isAnderson;

  const triggerDemoReadOnlyNotice = () => {
    setDemoToast("Modo Degustação (Somente Leitura): gravações e alterações estão bloqueadas. Fale com o suporte para contratar!");
    window.setTimeout(() => {
      setDemoToast((prev) => (prev ? null : prev));
    }, 4500);
  };

  // Cronômetro de 5 minutos para logins demonstrativos (fora Suporte e Anderson)
  useEffect(() => {
    if (!isDemoMode) {
      setDemoExpired(false);
      setDemoSecondsLeft(DEMO_DURATION_SECONDS);
      return;
    }

    const storageKey = `rg_demo_start_${storedAdminUser || "guest"}`;
    let startMs = Number(sessionStorage.getItem(storageKey) || 0);
    if (!startMs || Number.isNaN(startMs)) {
      startMs = Date.now();
      sessionStorage.setItem(storageKey, String(startMs));
    }

    const updateTimer = () => {
      const elapsedSec = Math.floor((Date.now() - startMs) / 1000);
      const remaining = Math.max(0, DEMO_DURATION_SECONDS - elapsedSec);
      setDemoSecondsLeft(remaining);
      if (remaining <= 0) {
        setDemoExpired(true);
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [isDemoMode, storedAdminUser]);

  // Proteção extra contra requisições de escrita à API em modo degustação
  useEffect(() => {
    if (!isDemoMode) return;
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = (init?.method || "GET").toUpperCase();
      const isReadOnlyAllow =
        method === "GET" ||
        method === "HEAD" ||
        urlStr.includes("/api/admin/login") ||
        urlStr.includes("/api/admin/list-public-users") ||
        urlStr.includes("/api/public/") ||
        urlStr.includes("/api/admin/list");

      if (!isReadOnlyAllow && urlStr.includes("/api/")) {
        triggerDemoReadOnlyNotice();
        return new Response(
          JSON.stringify({ error: "Modo demonstração: alterações bloqueadas." }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(input, init);
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, [isDemoMode]);

  useEffect(() => {
    document.title = "Painel de Controle | RG Bar Club";
    const authStatus = sessionStorage.getItem("adminAuth");
    const adminUser = sessionStorage.getItem("adminUsername");
    if (authStatus === "true") {
      setIsAuthenticated(true);
      window.dispatchEvent(new Event("adminAuthChange"));
      // Buscar o usuário real no BD para pegar o nome e níveis de acesso
      const fetchUser = async () => {
         try {
            const { adminList } = await import("../utils/adminApi");
            const users = await adminList('admin_users');
            let found = null;
            for (const data of users) {
               const isEmailMatch = data.email && data.email.toLowerCase() === adminUser?.toLowerCase();
               const isNameMatch = data.name && data.name.toLowerCase() === adminUser?.toLowerCase();
               if (isEmailMatch || isNameMatch) {
                  found = data;
               }
            }
            if (found) setCurrentAdminUser(found);
         } catch (e) {
            console.error(e);
         }
      };
      fetchUser();
    } else {
      // Fetch public users for the login dropdown (non-blocking com timeout e cache)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      fetch('/api/admin/list-public-users', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      })
        .then(res => res.json())
        .then(data => {
            clearTimeout(timeoutId);
            if (data?.success && Array.isArray(data.users) && data.users.length > 0) {
               setPublicUsers(data.users);
               try {
                 localStorage.setItem('rg_admin_public_users', JSON.stringify(data.users));
               } catch (err) {}
               setUsername(prev => {
                  if (prev && data.users.some((u: any) => u.email === prev || u.name === prev)) {
                     return prev;
                  }
                  return data.users[0]?.email || data.users[0]?.name || prev;
               });
            }
        })
        .catch(e => {
            console.warn("Fetch public users falhou ou timeout, mantendo lista padrão ativa:", e);
        });
    }
    fetch('/api/public/checkout-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.modules) {
          setModules((prev: any) => ({
            ...prev,
            ...data.modules,
          }));
        }
        if (data && data.commercialModules) {
          setCommercialModules(data.commercialModules);
        }
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));

    // Carregar WhatsApp oficial do suporte
    getDoc(doc(db, 'settings', 'voucher_config'))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as any;
          const raw = d?.centralNumber || d?.whatsapp || d?.supportWhatsapp;
          if (raw) {
            const digits = String(raw).replace(/\D/g, '');
            if (digits.length >= 10) {
              setSupportWhatsapp(digits.startsWith('55') ? digits : `55${digits}`);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const effectiveModules = isSuporte
    ? { presenca: true, operacoes: true, retencao: true, expansao: true }
    : modules;

  const activeTabItemConfig = activeTab ? ITEM_MODULES[activeTab] : null;
  const isActiveTabLocked = Boolean(
    !isSuporte &&
      ((activeTabItemConfig && effectiveModules?.[activeTabItemConfig.module] === false) ||
        activeTab === "mercadopago")
  );
  const isRestrictedActiveTab = isDemoMode || isActiveTabLocked;

  // Para qualquer usuário com restrição (modo degustação ou módulo bloqueado),
  // deixa acessar e explorar a guia normalmente e exibe o pop-up de contratação após 5 segundos
  useEffect(() => {
    setShowContractPopup(false);
    if (!activeTab) return;
    if (!isRestrictedActiveTab) return;

    const timer = window.setTimeout(() => {
      setShowContractPopup(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [activeTab, isRestrictedActiveTab]);

  const handleCardClick = (tab: string, bypassRedirect?: boolean) => {
    return () => {
      if (demoExpired && isDemoMode) return;

      // Balcão PDV: permite acesso direto (em modo degustação abre normalmente com proteção somente leitura)
      if (tab === "pdv" || bypassRedirect) {
        window.location.href = '/pdv';
        return;
      }

      // Não exibe pop-up imediato ao clicar: abre a guia normalmente e o pop-up de contratação
      // aparece após 5 segundos de navegação caso o usuário tenha restrição
      setActiveTab(tab);
    };
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = (username || "").trim();
    const cleanPass = (password || "").trim();
    const lowerUser = cleanUser.toLowerCase();

    // 1. Verificação instantânea local para credenciais administrativas oficiais (resiliente a latências)
    const isDirectSuporte = (lowerUser === "orabolasdigital" || lowerUser === "suporte") && cleanPass === "2000&Trinta5";
    const isDirectAnderson = lowerUser === "anderson" && cleanPass === "anderson";
    const isDirectMarcelo = lowerUser === "marcelo" && cleanPass === "marcelo";
    const isDirectFreela = lowerUser === "freela" && cleanPass === "freela";

    if (isDirectSuporte || isDirectAnderson || isDirectMarcelo || isDirectFreela) {
      setIsAuthenticated(true);
      sessionStorage.setItem("adminAuth", "true");
      sessionStorage.setItem("adminUsername", cleanUser);
      sessionStorage.setItem("adminPassword", cleanPass);
      window.dispatchEvent(new Event("adminAuthChange"));
      return;
    }

    // 2. Tentativa via endpoint de autenticação
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUser, password: cleanPass })
      });
      if (res.ok) {
        setIsAuthenticated(true);
        sessionStorage.setItem("adminAuth", "true");
        sessionStorage.setItem("adminUsername", cleanUser);
        sessionStorage.setItem("adminPassword", cleanPass);
        window.dispatchEvent(new Event("adminAuthChange"));
        return;
      }
    } catch (apiErr) {
      console.warn("Aviso na chamada /api/admin/login, executando fallback Firestore:", apiErr);
    }

    // 3. Fallback resiliente direto via Firestore caso a API serverless demore ou esteja inacessível
    try {
      const { collection, getDocs } = await import("firebase/firestore");
      const { db } = await import("../lib/firebase");
      const snap = await getDocs(collection(db, "admin_users"));
      let foundUser = false;
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const emailMatches = data.email && data.email.toLowerCase() === lowerUser;
        const nameMatches = data.name && data.name.toLowerCase() === lowerUser;
        if (emailMatches || nameMatches) {
          if (data.password === cleanPass) {
            foundUser = true;
          }
        }
      });

      if (foundUser) {
        setIsAuthenticated(true);
        sessionStorage.setItem("adminAuth", "true");
        sessionStorage.setItem("adminUsername", cleanUser);
        sessionStorage.setItem("adminPassword", cleanPass);
        window.dispatchEvent(new Event("adminAuthChange"));
        return;
      }
    } catch (fsErr) {
      console.error("Erro na validação via Firestore:", fsErr);
    }

    alert("Credenciais inválidas");
  };

  const handleLogout = () => {
    const u = (sessionStorage.getItem("adminUsername") || username || "").toLowerCase().trim();
    if (u) sessionStorage.removeItem(`rg_demo_start_${u}`);
    setDemoExpired(false);
    setDemoSecondsLeft(DEMO_DURATION_SECONDS);
    setActiveTab(null);
    setIsAuthenticated(false);
    sessionStorage.removeItem("adminAuth");
    sessionStorage.removeItem("adminUsername");
    sessionStorage.removeItem("adminPassword");
    window.dispatchEvent(new Event("adminAuthChange"));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-rg-orange font-oswald text-xl uppercase animate-pulse">
        Carregando painel...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 font-barlow overflow-hidden">
        {/* Fundo Galáctico Desfocado */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/10 via-black to-[#f22288]/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-8 flex flex-col items-center text-center shadow-2xl relative z-10">
          <i className="ph ph-shield-check text-6xl text-rg-orange mb-6 relative z-10 animate-pulse"></i>
          <h1 className="font-oswald font-bold text-3xl text-white uppercase mb-2 tracking-widest relative z-10">
            Painel Interno
          </h1>
          <form
            onSubmit={handleLoginSubmit}
            className="w-full flex flex-col gap-6 relative z-10"
          >
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-left">
                Usuário
              </label>
              {publicUsers.length > 0 ? (
                <select
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-rg-orange outline-none transition-colors"
                  required
                >
                  {publicUsers.map((u, idx) => (
                    <option key={u.id || idx} value={u.email || u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-rg-orange outline-none transition-colors"
                  placeholder="Digite seu usuário..."
                  required
                />
              )}
            </div>
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-left">
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 pr-12 text-white focus:border-rg-orange outline-none transition-colors"
                  placeholder="Digite sua senha"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <i className={`ph ${showPassword ? 'ph-eye-slash' : 'ph-eye'} text-xl`}></i>
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-rg-orange text-black font-oswald font-bold uppercase tracking-widest py-4 mt-2 hover:bg-white transition-colors cursor-pointer"
            >
              Entrar
            </button>
          </form>
          <div className="text-xs text-gray-500/50 text-center mt-6 uppercase tracking-widest">
            {/* @ts-ignore */}
            VERSÃO {import.meta.env.VITE_APP_VERSION || '2.1'} (Atualização: {import.meta.env.VITE_APP_BUILD_DATE || '27/06/2026 12:30'})
          </div>
        </div>
      </div>
    );
  }

  const checkAccess = (tab: string | null) => {
    if (!tab) return true;
    if (isSuporte || isDemoMode) return true;
    const itemConfig = ITEM_MODULES[tab];
    if (itemConfig) {
      const isModuleActive = effectiveModules?.[itemConfig.module];
      if (isModuleActive === false) return false;
    }
    return true;
  };

  const currentAccess = checkAccess(activeTab);

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const supportWhatsappUrl = `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(
    "Olá Suporte! Acessei a demonstração do Painel de Controles do RG Bar Club e gostaria de contratar os módulos do sistema."
  )}`;

  const handleDemoSubmitCapture = (e: React.FormEvent) => {
    if (!isRestrictedActiveTab) return;
    e.preventDefault();
    e.stopPropagation();
    triggerDemoReadOnlyNotice();
  };

  const handleDemoClickCapture = (e: React.MouseEvent) => {
    if (!isRestrictedActiveTab) return;
    const target = e.target as HTMLElement | null;
    const btn = target?.closest('button, [role="button"], input[type="submit"], label[for]') as HTMLElement | null;
    if (!btn) return;
    // Permitir navegação de retorno / abas / filtros / busca
    const text = (btn.innerText || btn.getAttribute("title") || btn.getAttribute("aria-label") || "").toLowerCase();
    const isSafeNav =
      text.includes("voltar") ||
      text.includes("retornar") ||
      text.includes("fechar") ||
      text.includes("cancelar") ||
      text.includes("ver") ||
      text.includes("copiar") ||
      text.includes("sair") ||
      text.includes("whatsapp") ||
      text.includes("contratar");
    if (isSafeNav) return;

    const isMutationButton =
      (btn as HTMLButtonElement).type === "submit" ||
      /(salvar|gravar|excluir|apagar|deletar|remover|enviar|disparar|adicionar|criar|novo|nova|publicar|atualizar|importar|restaurar|substituir|mover|renomear|confirmar|aplicar|upload|subir|limpar|resetar|gerar|ativar|desativar|bloquear|banir)/i.test(text);

    if (isMutationButton) {
      e.preventDefault();
      e.stopPropagation();
      triggerDemoReadOnlyNotice();
    }
  };

  const moduleBadges: Array<{ key: 'presenca' | 'operacoes' | 'retencao' | 'expansao'; label: string }> = [
    { key: 'presenca', label: 'Presença' },
    { key: 'operacoes', label: 'Operações' },
    { key: 'retencao', label: 'Retenção' },
    { key: 'expansao', label: 'Expansão' },
  ];

  return (
    <div className="min-h-screen bg-[var(--theme-bg-primary,#000000)] text-[var(--theme-text-primary,#ffffff)] pt-24 pb-24 painel-controle">
      {/* Banner Fixo de Modo Degustação (5 min somente leitura) */}
      {isDemoMode && (
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 mb-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-r from-[#ff4d00]/20 via-[#1a0d00] to-[#ff4d00]/15 border border-[#ff4d00]/60 rounded-xl px-4 py-3 shadow-[0_0_20px_rgba(255,77,0,0.18)]">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-9 h-9 rounded-full bg-[#ff4d00]/20 border border-[#ff4d00] flex items-center justify-center shrink-0">
                <i className="ph-fill ph-timer text-[#ff4d00] text-lg animate-pulse"></i>
              </div>
              <div>
                <p className="font-oswald text-xs md:text-sm uppercase tracking-widest text-white font-bold">
                  Modo Degustação (Somente Leitura) — Tempo restante:{" "}
                  <span className="text-[#ff4d00] font-mono text-base ml-1">{formatCountdown(demoSecondsLeft)}</span>
                </p>
                <p className="font-barlow text-xs text-gray-300">
                  Você pode navegar e conhecer todos os módulos por 5 minutos. Gravações e alterações estão desativadas.
                </p>
              </div>
            </div>
            <a
              href={supportWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 bg-[#25D366] hover:bg-white text-black font-oswald font-bold text-xs uppercase tracking-widest px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <i className="ph-fill ph-whatsapp-logo text-base"></i> Contratar Agora
            </a>
          </div>
        </div>
      )}

      {/* Aviso Toast de Somente Leitura */}
      {demoToast && (
        <div className="fixed bottom-6 right-6 z-[9998] max-w-sm bg-[#111] border-2 border-[#ff4d00] text-white px-5 py-4 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.9)] flex items-start gap-3">
          <i className="ph-fill ph-lock-key text-[#ff4d00] text-2xl shrink-0 mt-0.5"></i>
          <div>
            <p className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00] font-bold mb-1">Ação Bloqueada</p>
            <p className="font-barlow text-xs text-gray-200 leading-snug">{demoToast}</p>
          </div>
        </div>
      )}

      {/* Pop-up de Contratação exibido após 5 segundos navegando em qualquer guia restrita */}
      {showContractPopup && !demoExpired && (
        <div className="fixed inset-0 z-[9997] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-lg w-full bg-[#0A0A0A] border-2 border-[#ff4d00] rounded-2xl p-7 md:p-8 text-center shadow-[0_0_50px_rgba(255,77,0,0.3)]">
            <button
              type="button"
              onClick={() => setShowContractPopup(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Fechar e continuar visualizando"
            >
              <i className="ph ph-x text-2xl"></i>
            </button>
            <div className="w-14 h-14 rounded-full bg-[#ff4d00]/15 border border-[#ff4d00] text-[#ff4d00] flex items-center justify-center mx-auto mb-4">
              <i className="ph-fill ph-lock-key text-2xl"></i>
            </div>
            <span className="inline-block text-[11px] font-oswald uppercase tracking-[0.2em] text-[#ff4d00] bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-3 py-1 rounded mb-3">
              {isActiveTabLocked ? `Módulo ${activeTabItemConfig?.label || "Restrito"}` : "Modo Demonstração (Somente Leitura)"}
            </span>
            <h2 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-wide mb-3">
              Contrate para Liberar Este Módulo
            </h2>
            <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed mb-6">
              Você está visualizando esta guia em modo de demonstração. Para liberar gravações, edições e todos os recursos dos módulos <strong className="text-white">Presença, Operações, Retenção e Expansão</strong>, fale com nosso suporte no WhatsApp.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#25D366] hover:bg-white text-black font-oswald font-bold uppercase tracking-widest py-3 px-5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <i className="ph-fill ph-whatsapp-logo text-xl"></i> Falar no WhatsApp do Suporte
              </a>
              <button
                type="button"
                onClick={() => setShowContractPopup(false)}
                className="border border-white/20 hover:border-white/50 text-gray-300 hover:text-white font-oswald uppercase tracking-widest py-3 px-5 rounded-lg transition-colors cursor-pointer text-xs"
              >
                Continuar Visualizando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup de Contratação após 5 minutos de degustação */}
      {isDemoMode && demoExpired && (
        <div className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#0A0A0A] border-2 border-[#ff4d00] rounded-2xl p-8 text-center shadow-[0_0_50px_rgba(255,77,0,0.35)]">
            <div className="w-16 h-16 rounded-full bg-[#ff4d00]/15 border border-[#ff4d00] text-[#ff4d00] flex items-center justify-center mx-auto mb-5">
              <i className="ph-fill ph-lock-key text-3xl"></i>
            </div>
            <span className="inline-block text-[11px] font-oswald uppercase tracking-[0.2em] text-[#ff4d00] bg-[#ff4d00]/10 border border-[#ff4d00]/30 px-3 py-1 rounded mb-3">
              Degustação Finalizada (05:00)
            </span>
            <h2 className="font-oswald md:font-alfa font-bold text-2xl md:text-3xl text-white uppercase tracking-wide mb-3">
              Tempo de Demonstração Encerrado
            </h2>
            <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed mb-7">
              Seus 5 minutos de degustação do Painel de Controles chegaram ao fim. Para liberar o acesso completo, ativar os módulos <strong className="text-white">Presença, Operações, Retenção e Expansão</strong> e habilitar gravações, fale agora com o nosso suporte no WhatsApp.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#25D366] hover:bg-white text-black font-oswald font-bold uppercase tracking-widest py-3.5 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <i className="ph-fill ph-whatsapp-logo text-xl"></i> Falar no WhatsApp do Suporte
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="border border-white/20 hover:border-red-500/60 hover:text-red-400 text-gray-300 font-oswald uppercase tracking-widest py-3.5 px-6 rounded-lg transition-colors cursor-pointer text-sm"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`w-full mx-auto ${activeTab === 'bar' || activeTab === 'relatorios' || activeTab === 'pdv' ? 'max-w-[98vw] px-2 md:px-4' : 'max-w-[1400px] px-4 md:px-8'}`}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 py-6 border-b border-white/10 gap-6">
          <div className="flex flex-col w-full md:w-auto">
            <div className="flex gap-2 mb-4 items-center flex-wrap">
              <span className="font-barlow text-xs text-gray-500 uppercase tracking-widest mr-2">Módulos Contratados:</span>
              {moduleBadges.map((m) => {
                const active = Boolean(effectiveModules?.[m.key]);
                return (
                  <span
                    key={m.key}
                    className={`inline-flex items-center gap-1.5 text-[10px] uppercase font-oswald tracking-widest px-2.5 py-1 rounded border ${
                      active
                        ? 'border-rg-orange bg-rg-orange/10 text-white shadow-[0_0_10px_rgba(255,77,0,0.3)]'
                        : 'border-gray-800 bg-gray-900/40 text-gray-500 opacity-75'
                    }`}
                  >
                    {!isSuporte && (
                      <i
                        className={`ph-fill ${active ? 'ph-lock-open text-emerald-400' : 'ph-lock text-amber-400'} text-xs`}
                        title={active ? 'Módulo liberado' : 'Módulo bloqueado / não contratado'}
                      ></i>
                    )}
                    {m.label}
                  </span>
                );
              })}
            </div>
            
            <h1 className="font-oswald md:font-alfa font-bold text-2xl md:text-3xl text-rg-orange uppercase mb-3 flex items-center gap-3">
              <i className="ph-fill ph-gear"></i> PAINEL DE CONTROLES
            </h1>
            
            <p className="font-oswald text-gray-300 tracking-widest text-sm uppercase flex items-center gap-3 flex-wrap">
              Bem-vindo, {currentAdminUser?.name || username}
              <span className="flex gap-2">
                 {currentAdminUser?.role === 'admin' ? (
                    <span className="text-rg-orange text-[10px] border border-rg-orange/30 bg-rg-orange/10 px-2 py-1 rounded">{currentAdminUser?.roleLabel || 'Admin / Proprietário'}</span>
                 ) : (
                    currentAdminUser?.accessLevels?.map((lvl: string) => (
                       <span key={lvl} className="text-white text-[10px] border border-white/20 bg-white/5 px-2 py-1 rounded">
                         {lvl === 'operacoes' ? 'Operações' : lvl === 'servicos' ? 'Fluxos' : lvl === 'configuracoes' ? 'Configurações' : lvl === 'paginas' ? 'Páginas' : lvl}
                       </span>
                    ))
                 )}
              </span>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="md:mt-0 border border-white/20 px-6 py-2 font-oswald uppercase tracking-widest hover:bg-red-600/20 hover:text-red-500 hover:border-red-600/50 transition-colors flex items-center gap-2 shrink-0"
          >
            <i className="ph ph-sign-out"></i> SAIR
          </button>
        </div>

        {activeTab ? (
          <div
            onClickCapture={handleDemoClickCapture}
            onSubmitCapture={handleDemoSubmitCapture}
          >
            {activeTab === "comercial" ? (
              <AdminCommercialModulesConfig onBack={() => setActiveTab(null)} />
            ) : !currentAccess && !isRestrictedActiveTab ? (
              <div className="flex flex-col items-center justify-center p-12 text-center border border-white/5 bg-[#0A0A0A] rounded-lg mt-8">
                <i className="ph-fill ph-lock-key text-6xl text-rg-orange mb-6"></i>
                <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">Módulo não contratado</h2>
                <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">Esta funcionalidade faz parte de um módulo adicional que não está ativo no seu plano atual.</p>
                <div className="flex gap-4 flex-wrap justify-center">
                  <button onClick={() => setActiveTab(null)} className="btn-admin-secondary">
                    RETORNAR
                  </button>
                  <a
                    href={supportWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-rg-orange text-black font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white transition-colors inline-flex items-center gap-2"
                  >
                    <i className="ph-fill ph-whatsapp-logo text-lg"></i> Contratar com Suporte
                  </a>
                </div>
              </div>
            ) : activeTab === "mercadopago" ? (
              <AdminMercadoPagoConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "media" ? (
              <AdminMediaLibrary onBack={() => setActiveTab(null)} />
            ) : activeTab === "emailConfig" ? (
              <AdminEmailFlowsConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "homeConfig" ? (
              <AdminHomeConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "sobreConfig" ? (
              <AdminSobreConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "galleryConfig" ? (
              <AdminGalleryConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "locationConfig" ? (
              <AdminLocationConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "massageConfig" ? (
              <AdminMassageConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "barberConfig" ? (
              <AdminBarberConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "interativosDjs" ? (
              <AdminInterativosDjsConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "membersConfig" ? (
              <AdminMembersConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "eventDetailsConfig" ? (
              <AdminEventDetailsConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "events" ? (
              <AdminAgendaConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "rules" ? (
              <AdminDocumentConfig
                onBack={() => setActiveTab(null)}
                title="Regras"
                documentId="rules"
                defaultData={DEFAULT_RULES_DATA}
              />
            ) : activeTab === "compras" ? (
              <AdminDocumentConfig
                onBack={() => setActiveTab(null)}
                title="Políticas Oficiais"
                documentId="policies"
                defaultData={DEFAULT_POLICIES_DATA}
              />
            ) : activeTab === "termos" ? (
              <AdminDocumentConfig
                onBack={() => setActiveTab(null)}
                title="Termos e Privacidade"
                documentId="privacy"
                defaultData={DEFAULT_PRIVACY_DATA}
              />
            ) : activeTab?.startsWith("layout_") ? (
              <AdminLayoutConfig activeTabId={activeTab.replace("layout_", "")} onBack={() => setActiveTab(null)} />
            ) : activeTab === "bar" ? (
              <AdminBarConfig
                onBack={() => setActiveTab(null)}
              />
            ) : activeTab === "produtos" ? (
              <AdminProdutosConfig
                onBack={() => setActiveTab(null)}
              />
            ) : activeTab === "relatorios" ? (
              <PDVRelatorios
                onBack={() => setActiveTab(null)}
                onNavigateToBar={() => setActiveTab("bar")}
              />
            ) : activeTab === "storeConfig" ? (
              <AdminToysConfig
                onBack={() => setActiveTab(null)}
                isStore={true}
              />
            ) : activeTab === "accessories" ? (
              <AdminToysConfig
                onBack={() => setActiveTab(null)}
              />
            ) : activeTab === "shippingConfig" ? (
              <AdminShippingConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "voucherConfig" ? (
              <AdminVoucherConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "trackingConfig" ? (
              <AdminTrackingConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "pageBanners" ? (
              <AdminPageBanners onBack={() => setActiveTab(null)} />
            ) : activeTab === "guidesConfig" ? (
              <AdminGuiasConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "crm" ? (
              <AdminContatosConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "acessos" ? (
              <AdminAcessosConfig onBack={() => setActiveTab(null)} />
            ) : activeTab === "exibicao" ? (
              <AdminPageVisibility onBack={() => setActiveTab(null)} />
            ) : activeTab === "tributacaoConfig" ? (
              <AdminTributacaoConfig onBack={() => setActiveTab(null)} />
            ) : (
              <GenericCrud
                schema={SCHEMAS[activeTab]}
                onBack={() => setActiveTab(null)}
              />
            )}
          </div>
        ) : (
          <div className="space-y-12">
            {/* CHIPS DE NAVEGAÇÃO RÁPIDA (TOUCH FRIENDLY) */}
            <div className="shrink-0 custom-scrollbar overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0">
              <div className="flex gap-2 min-w-max">
                {[
                  { id: "todos", label: "TODOS OS MÓDULOS" },
                  { id: "presenca", label: "PRESENÇA" },
                  { id: "operacoes", label: "OPERAÇÕES" },
                  { id: "retencao", label: "RETENÇÃO" },
                  { id: "expansao", label: "EXPANSÃO" },
                  ...(isSuporte ? [{ id: "personalizacao", label: "PERSONALIZAÇÃO" }] : [])
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setAdminCategory(cat.id)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl font-oswald text-xs uppercase tracking-wider transition-all select-none active:scale-95 cursor-pointer border ${
                      adminCategory === cat.id
                        ? "bg-[#ff4d00] text-black border-[#ff4d00] font-bold shadow-[0_0_12px_rgba(255,77,0,0.4)]"
                        : "bg-white/5 text-gray-400 hover:text-white border-white/10 hover:border-white/25"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* VISUALIZAÇÃO PADRÃO ("TODOS OS MÓDULOS") — MANTÉM EXATAMENTE OS GRUPOS ORIGINAIS */}
            {adminCategory === "todos" && (
              <>
                {/* OPERAÇÕES (Original: Balcão PDV, Relatórios, Cadastros) */}
                <div>
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Operações
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("pdv", true)}
                      title="BALCÃO PDV"
                      icon="monitor"
                      color="#ff4d00"
                      description="Controle de entrada, comandas, armários, bar e fechamentos."
                      variant="large"
                      inactive={!effectiveModules?.operacoes}
                      locked={!isSuporte && !effectiveModules?.operacoes}
                    />
                    <AdminCard
                      onClick={handleCardClick("relatorios")}
                      title="RELATÓRIOS"
                      icon="chart-line-up"
                      color="#ff4d00"
                      description="Visualizações detalhadas cruzando transações e dados consolidados."
                      variant="large"
                      inactive={!effectiveModules?.retencao}
                      locked={!isSuporte && !effectiveModules?.retencao}
                    />
                    <AdminCard
                      onClick={handleCardClick("crm")}
                      title="CADASTROS"
                      icon="users"
                      color="#ff4d00"
                      description="Visualizar e gerenciar cadastros, tags e histórico."
                      variant="large"
                      inactive={!effectiveModules?.retencao}
                      locked={!isSuporte && !effectiveModules?.retencao}
                    />
                  </div>
                </div>

                {/* SERVIÇOS (Original: Eventos, Locações, Bar, Loja, Massagem, Barbearia + Interativos e DJs) */}
                <div className="mt-12">
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Serviços
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("events")}
                      title="EVENTOS"
                      icon="calendar-blank"
                      color="#ff4d00"
                      description="Gerencie a programação e agenda de festas do clube."
                      inactive={!effectiveModules?.operacoes}
                      locked={!isSuporte && !effectiveModules?.operacoes}
                    />
                    <AdminCard
                      onClick={handleCardClick("locationConfig")}
                      title="LOCAÇÕES"
                      icon="map-pin"
                      color="#ff4d00"
                      description="Configuração de reservas, parcerias e gravação."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                    <AdminCard
                      onClick={handleCardClick("bar")}
                      title="BAR"
                      icon="brandy"
                      color="#ff4d00"
                      description="Gerencie as opções de vendas e estoque do Bar."
                      inactive={!effectiveModules?.operacoes}
                      locked={!isSuporte && !effectiveModules?.operacoes}
                    />
                    <AdminCard
                      onClick={handleCardClick("produtos")}
                      title="LOJA"
                      icon="package"
                      color="#ff4d00"
                      description="Gerencie opções da Loja Oficial."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                    <AdminCard
                      onClick={handleCardClick("massageConfig")}
                      title="MASSAGEM"
                      icon="hand-palm"
                      color="#ff4d00"
                      description="Configuração de reservas de massagem e relaxamento."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                    <AdminCard
                      onClick={handleCardClick("barberConfig")}
                      title="BARBEARIA"
                      icon="scissors"
                      color="#ff4d00"
                      description="Configuração de agendamento de cabelo e barba."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                    <AdminCard
                      onClick={handleCardClick("interativosDjs")}
                      title="INTERATIVOS E DJS"
                      icon="vinyl-record"
                      color="#ff4d00"
                      description="Line-up de DJs, playlists e experiências interativas das festas."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                  </div>
                </div>

                {/* FLUXOS (Original: Mensagens, Automações, Banners, Frete, Pagamento, Tributação, Vinculações, Acessos, Drive) */}
                <div className="mt-12">
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Fluxos
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("voucherConfig")}
                      title="MENSAGENS"
                      icon="chats-circle"
                      color="#ff4d00"
                      description="WhatsApp, Voucher, Tags e Número Central."
                      inactive={!effectiveModules?.retencao}
                      locked={!isSuporte && !effectiveModules?.retencao}
                    />
                    <AdminCard
                      onClick={handleCardClick("emailConfig")}
                      title="AUTOMAÇÕES"
                      icon="envelope"
                      color="#ff4d00"
                      description="Edite fluxos de automações e e-mails."
                      inactive={!effectiveModules?.retencao}
                      locked={!isSuporte && !effectiveModules?.retencao}
                    />
                    <AdminCard
                      onClick={handleCardClick("pageBanners")}
                      title="BANNERS"
                      icon="flag"
                      color="#ff4d00"
                      description="Configure banners no topo/final das 15 páginas."
                      inactive={!effectiveModules?.retencao}
                      locked={!isSuporte && !effectiveModules?.retencao}
                    />
                    <AdminCard
                      onClick={handleCardClick("shippingConfig")}
                      title="FRETE"
                      icon="truck"
                      color="#ff4d00"
                      description="Configure Correios e Entrega no local."
                      inactive={!effectiveModules?.expansao}
                      locked={!isSuporte && !effectiveModules?.expansao}
                    />
                    <AdminCard
                      onClick={handleCardClick("mercadopago")}
                      title="PAGAMENTO"
                      icon="credit-card"
                      color="#ff4d00"
                      description="Configurar chaves do Mercado Pago e Taxas."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("tributacaoConfig")}
                      title="TRIBUTAÇÃO"
                      icon="receipt"
                      color="#ff4d00"
                      description="Regras fiscais e exibição para todas categorias."
                      inactive={!effectiveModules?.operacoes}
                      locked={!isSuporte && !effectiveModules?.operacoes}
                    />
                    <AdminCard
                      onClick={handleCardClick("trackingConfig")}
                      title="VINCULAÇÕES"
                      icon="trend-up"
                      color="#ff4d00"
                      description="Google Analytics, Meta, TikTok e Catálogos XML."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("acessos")}
                      title="ACESSOS"
                      icon="users-three"
                      color="#ff4d00"
                      description="Gerenciar logins, senhas e níveis de permissão."
                      inactive={!effectiveModules?.operacoes}
                      locked={!isSuporte && !effectiveModules?.operacoes}
                    />
                    <AdminCard
                      onClick={handleCardClick("media")}
                      title="DRIVE"
                      icon="hard-drives"
                      color="#ff4d00"
                      description="Central de links de fotos, vídeos e mídias em uso no projeto."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                  </div>
                </div>

                {/* PÁGINAS (Original: Início, Sobre, Galeria, Guias, Regras, Promoções, Política, Privacidade, Exibição) */}
                <div className="mt-12">
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Páginas
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("homeConfig")}
                      title="INÍCIO"
                      icon="house"
                      color="#ff4d00"
                      description="Textos, avisos (eleições/manutenção/fechado) e tela inicial."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("sobreConfig")}
                      title="SOBRE"
                      icon="info"
                      color="#ff4d00"
                      description="SEO, Imagens e Textos da página sobre."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("galleryConfig")}
                      title="GALERIA"
                      icon="images"
                      color="#ff4d00"
                      description="Gerencie Categorias, Fotos e Mídias."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("guidesConfig")}
                      title="GUIAS"
                      icon="article"
                      color="#ff4d00"
                      description="Publique e edite conteúdos do blog."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("rules")}
                      title="REGRAS"
                      icon="shield-check"
                      color="#ff4d00"
                      description="Adicione ou remova regras do clube."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("membersConfig")}
                      title="PROMOÇÕES"
                      icon="tag"
                      color="#ff4d00"
                      description="Configurar promoções vigentes, benefícios, vouchers e tags."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("compras")}
                      title="POLÍTICA"
                      icon="ticket"
                      color="#ff4d00"
                      description="Configurar textos da página de compras e reservas."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("termos")}
                      title="PRIVACIDADE"
                      icon="file-text"
                      color="#ff4d00"
                      description="Alterar e corrigir os textos legais."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                    <AdminCard
                      onClick={handleCardClick("exibicao")}
                      title="EXIBIÇÃO"
                      icon="eye"
                      color="#ff4d00"
                      description="Ligar ou desligar o acesso público às páginas."
                      inactive={!effectiveModules?.presenca}
                      locked={!isSuporte && !effectiveModules?.presenca}
                    />
                  </div>
                </div>
              </>
            )}

            {/* COMBO PRESENÇA — Todas as Páginas + Pagamento + Vinculações + Drive */}
            {adminCategory === "presenca" && (
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-2.5">
                {!isSuporte && (
                  <i className={`ph-fill ${effectiveModules?.presenca ? 'ph-lock-open text-emerald-400' : 'ph-lock text-amber-400'} text-lg`}></i>
                )}
                Presença
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("homeConfig")}
                  title="INÍCIO"
                  icon="house"
                  color="#ff4d00"
                  description="Textos, avisos (eleições/manutenção/fechado) e tela inicial."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("sobreConfig")}
                  title="SOBRE"
                  icon="info"
                  color="#ff4d00"
                  description="SEO, Imagens e Textos da página sobre."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("galleryConfig")}
                  title="GALERIA"
                  icon="images"
                  color="#ff4d00"
                  description="Gerencie Categorias, Fotos e Mídias."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("guidesConfig")}
                  title="GUIAS"
                  icon="article"
                  color="#ff4d00"
                  description="Publique e edite conteúdos do blog."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("rules")}
                  title="REGRAS"
                  icon="shield-check"
                  color="#ff4d00"
                  description="Adicione ou remova regras do clube."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("membersConfig")}
                  title="PROMOÇÕES"
                  icon="tag"
                  color="#ff4d00"
                  description="Configurar promoções vigentes, benefícios, vouchers e tags."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("compras")}
                  title="POLÍTICA"
                  icon="ticket"
                  color="#ff4d00"
                  description="Configurar textos da página de compras e reservas."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("termos")}
                  title="PRIVACIDADE"
                  icon="file-text"
                  color="#ff4d00"
                  description="Alterar e corrigir os textos legais."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("exibicao")}
                  title="EXIBIÇÃO"
                  icon="eye"
                  color="#ff4d00"
                  description="Ligar ou desligar o acesso público às páginas."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("mercadopago")}
                  title="PAGAMENTO"
                  icon="credit-card"
                  color="#ff4d00"
                  description="Configurar chaves do Mercado Pago e Taxas."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("trackingConfig")}
                  title="VINCULAÇÕES"
                  icon="trend-up"
                  color="#ff4d00"
                  description="Google Analytics, Meta, TikTok e Catálogos XML."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
                <AdminCard
                  onClick={handleCardClick("media")}
                  title="DRIVE"
                  icon="hard-drives"
                  color="#ff4d00"
                  description="Central de links de fotos, vídeos e mídias em uso no projeto."
                  inactive={!effectiveModules?.presenca}
                  locked={!isSuporte && !effectiveModules?.presenca}
                />
              </div>
            </div>
            )}

            {/* COMBO OPERAÇÕES — Balcão PDV + Eventos + Bar + Tributação + Acessos */}
            {adminCategory === "operacoes" && (
            <div className="mt-12">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-2.5">
                {!isSuporte && (
                  <i className={`ph-fill ${effectiveModules?.operacoes ? 'ph-lock-open text-emerald-400' : 'ph-lock text-amber-400'} text-lg`}></i>
                )}
                Operações
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("pdv", true)}
                  title="BALCÃO PDV"
                  icon="monitor"
                  color="#ff4d00"
                  description="Controle de entrada, comandas, armários, bar e fechamentos."
                  variant="large"
                  inactive={!effectiveModules?.operacoes}
                  locked={!isSuporte && !effectiveModules?.operacoes}
                />
                <AdminCard
                  onClick={handleCardClick("events")}
                  title="EVENTOS"
                  icon="calendar-blank"
                  color="#ff4d00"
                  description="Gerencie a programação e agenda de festas do clube."
                  inactive={!effectiveModules?.operacoes}
                  locked={!isSuporte && !effectiveModules?.operacoes}
                />
                <AdminCard
                  onClick={handleCardClick("bar")}
                  title="BAR"
                  icon="brandy"
                  color="#ff4d00"
                  description="Gerencie as opções de vendas e estoque do Bar."
                  inactive={!effectiveModules?.operacoes}
                  locked={!isSuporte && !effectiveModules?.operacoes}
                />
                <AdminCard
                  onClick={handleCardClick("tributacaoConfig")}
                  title="TRIBUTAÇÃO"
                  icon="receipt"
                  color="#ff4d00"
                  description="Regras fiscais e exibição para todas categorias."
                  inactive={!effectiveModules?.operacoes}
                  locked={!isSuporte && !effectiveModules?.operacoes}
                />
                <AdminCard
                  onClick={handleCardClick("acessos")}
                  title="ACESSOS"
                  icon="users-three"
                  color="#ff4d00"
                  description="Gerenciar logins, senhas e níveis de permissão."
                  inactive={!effectiveModules?.operacoes}
                  locked={!isSuporte && !effectiveModules?.operacoes}
                />
              </div>
            </div>
            )}

            {/* COMBO RETENÇÃO — Relatórios + Cadastros + Mensagens + Automações + Banners */}
            {adminCategory === "retencao" && (
            <div className="mt-12">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-2.5">
                {!isSuporte && (
                  <i className={`ph-fill ${effectiveModules?.retencao ? 'ph-lock-open text-emerald-400' : 'ph-lock text-amber-400'} text-lg`}></i>
                )}
                Retenção
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("relatorios")}
                  title="RELATÓRIOS"
                  icon="chart-line-up"
                  color="#ff4d00"
                  description="Visualizações detalhadas cruzando transações e dados consolidados."
                  inactive={!effectiveModules?.retencao}
                  locked={!isSuporte && !effectiveModules?.retencao}
                />
                <AdminCard
                  onClick={handleCardClick("crm")}
                  title="CADASTROS"
                  icon="users"
                  color="#ff4d00"
                  description="Visualizar e gerenciar cadastros, tags e histórico."
                  inactive={!effectiveModules?.retencao}
                  locked={!isSuporte && !effectiveModules?.retencao}
                />
                <AdminCard
                  onClick={handleCardClick("voucherConfig")}
                  title="MENSAGENS"
                  icon="chats-circle"
                  color="#ff4d00"
                  description="WhatsApp, Voucher, Tags e Número Central."
                  inactive={!effectiveModules?.retencao}
                  locked={!isSuporte && !effectiveModules?.retencao}
                />
                <AdminCard
                  onClick={handleCardClick("emailConfig")}
                  title="AUTOMAÇÕES"
                  icon="envelope"
                  color="#ff4d00"
                  description="Edite fluxos de automações e e-mails."
                  inactive={!effectiveModules?.retencao}
                  locked={!isSuporte && !effectiveModules?.retencao}
                />
                <AdminCard
                  onClick={handleCardClick("pageBanners")}
                  title="BANNERS"
                  icon="flag"
                  color="#ff4d00"
                  description="Configure banners no topo/final das 15 páginas."
                  inactive={!effectiveModules?.retencao}
                  locked={!isSuporte && !effectiveModules?.retencao}
                />
              </div>
            </div>
            )}

            {/* COMBO EXPANSÃO — Interativos e DJs + Barbearia + Massagem + Locações + Loja + Frete */}
            {adminCategory === "expansao" && (
            <div className="mt-12">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-2.5">
                {!isSuporte && (
                  <i className={`ph-fill ${effectiveModules?.expansao ? 'ph-lock-open text-emerald-400' : 'ph-lock text-amber-400'} text-lg`}></i>
                )}
                Expansão
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("interativosDjs")}
                  title="INTERATIVOS E DJS"
                  icon="vinyl-record"
                  color="#ff4d00"
                  description="Line-up de DJs, playlists e experiências interativas das festas."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
                <AdminCard
                  onClick={handleCardClick("barberConfig")}
                  title="BARBEARIA"
                  icon="scissors"
                  color="#ff4d00"
                  description="Configuração de agendamento de cabelo e barba."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
                <AdminCard
                  onClick={handleCardClick("massageConfig")}
                  title="MASSAGEM"
                  icon="hand-palm"
                  color="#ff4d00"
                  description="Configuração de reservas de massagem e relaxamento."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
                <AdminCard
                  onClick={handleCardClick("locationConfig")}
                  title="LOCAÇÕES"
                  icon="map-pin"
                  color="#ff4d00"
                  description="Configuração de reservas, parcerias e gravação."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
                <AdminCard
                  onClick={handleCardClick("produtos")}
                  title="LOJA"
                  icon="package"
                  color="#ff4d00"
                  description="Gerencie opções da Loja Oficial."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
                <AdminCard
                  onClick={handleCardClick("shippingConfig")}
                  title="FRETE"
                  icon="truck"
                  color="#ff4d00"
                  description="Configure Correios e Entrega no local."
                  inactive={!effectiveModules?.expansao}
                  locked={!isSuporte && !effectiveModules?.expansao}
                />
              </div>
            </div>
            )}


            {isSuporte && (adminCategory === "todos" || adminCategory === "personalizacao") && (
              <div className="mb-16">
                <h2 className="font-oswald text-2xl text-white uppercase tracking-widest mb-6 flex items-center gap-3">
                  <i className="ph ph-paint-brush text-rg-orange"></i>
                  Personalização
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <AdminCard
                    onClick={handleCardClick("layout_colors")}
                    title="PALETA DE CORES"
                    icon="palette"
                    color="#ff4d00"
                    description="Configurar paleta de cores primárias e secundárias."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_fonts")}
                    title="FONTES E TÍTULOS"
                    icon="text-aa"
                    color="#ff4d00"
                    description="Configurar estilo das fontes do sistema."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_buttons")}
                    title="ESTILO DE BOTÕES"
                    icon="rectangle"
                    color="#ff4d00"
                    description="Formato, cores, contorno e animações de botões."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_lines")}
                    title="LINHAS & SEPARAÇÕES"
                    icon="rows"
                    color="#ff4d00"
                    description="Espessuras, cores e estilos de divisórias e bordas."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_icons")}
                    title="ESTILO DE ÍCONES"
                    icon="star"
                    color="#ff4d00"
                    description="Configurar estilo dos ícones."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_boxes")}
                    title="ESTILO DE BOXES & MODAIS"
                    icon="bounding-box"
                    color="#ff4d00"
                    description="Caixas de texto, cards, pop-ups e modais em etapas."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_bg")}
                    title="ESTILO DE FUNDO"
                    icon="image-square"
                    color="#ff4d00"
                    description="Configurar fundo de tela."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_anim")}
                    title="ESTILO DE ANIMAÇÕES"
                    icon="film-strip"
                    color="#ff4d00"
                    description="Configurar transições e animações."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_panels")}
                    title="LAYOUT PAINÉIS"
                    icon="layout"
                    color="#ff4d00"
                    description="Configurar visual dos painéis de controle e cliente."
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_preset")}
                    title="BANCO DE LAYOUTS"
                    icon="swatches"
                    color="#ff4d00"
                    description="Pré-definições de layout salvas."
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AdminCard({
  title,
  icon,
  color,
  description,
  onClick,
  href,
  variant = "compact",
  inactive = false,
  locked = false
}: {
  title: string;
  icon: string;
  color: string;
  description: string;
  onClick?: () => void;
  href?: string;
  variant?: "large" | "compact";
  inactive?: boolean;
  locked?: boolean;
}) {
  const isLarge = variant === "large";

  const content = (
    <>
      {locked && (
        <div
          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/85 border border-amber-400/60 text-amber-400 flex items-center justify-center shadow-[0_0_10px_rgba(245,158,11,0.28)] z-10"
          title="Módulo não contratado"
        >
          <i className="ph-fill ph-lock text-xs"></i>
        </div>
      )}
      <div
        className={`${isLarge ? 'w-16 h-16 rounded-full' : 'w-12 h-12 rounded'} ${inactive ? 'bg-gray-800 text-gray-500' : 'bg-rg-orange/10 border border-white/5 group-hover:border-transparent'} flex items-center justify-center shrink-0 transition-colors`}
        style={inactive ? {} : { color: color }}
      >
        <i className={`ph ph-${icon} ${isLarge ? 'text-3xl' : 'text-2xl'}`}></i>
      </div>
      <div className={`${isLarge ? "text-center" : ""} ${locked ? "pr-7" : ""}`}>
        <h3 className={`font-oswald md:font-alfa font-bold uppercase tracking-tight transition-colors ${inactive ? 'text-gray-500' : 'text-rg-orange'} ${isLarge ? 'text-lg md:text-xl mb-2' : 'text-lg mb-1'}`}>
          {title}
        </h3>
        <p className={`font-barlow text-sm leading-tight ${inactive ? 'text-gray-600' : 'text-gray-400'}`}>
          {description}
        </p>
      </div>
    </>
  );

  const className = `relative rounded-xl border p-4 md:p-6 flex transition-all cursor-pointer group shadow-sm h-full select-none touch-manipulation active:scale-[0.98] ${
    inactive
      ? "bg-gray-950/30 border-gray-800/80 opacity-65 hover:opacity-90 pointer-events-auto"
      : `bg-[#0A0A0A] border-white/5 hover:border-rg-orange/50 hover:shadow-[0_0_15px_rgba(255,77,0,0.15)] hover:bg-rg-orange/5 hover:-translate-y-1`
  } ${
    isLarge ? "flex-col items-center justify-center gap-4" : "items-start gap-4"
  }`;

  if (href && !inactive) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    );
  }

  return (
    <div onClick={onClick} className={className}>
      {content}
    </div>
  );
}
