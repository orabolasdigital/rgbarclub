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

import { AdminMenuConfig } from "../components/admin/AdminMenuConfig";
import { AdminBarConfig } from "../components/admin/AdminBarConfig";
import { AdminProdutosConfig } from "../components/admin/AdminProdutosConfig";
import { AdminTributacaoConfig } from "../components/admin/AdminTributacaoConfig";

import { AdminStoreConfig } from "../components/admin/AdminStoreConfig";
import { AdminToysConfig } from "../components/admin/AdminToysConfig";
import { AdminShippingConfig } from "../components/admin/AdminShippingConfig";
import { AdminVoucherConfig } from "../components/admin/AdminVoucherConfig";
import { AdminContatosConfig } from "../components/admin/AdminContatosConfig";
import { AdminTrackingConfig } from "../components/admin/AdminTrackingConfig";
import { AdminPageBanners } from "../components/admin/AdminPageBanners";
import { AdminMembersConfig } from "../components/admin/AdminMembersConfig";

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

export function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [modules, setModules] = useState<any>({
    site: true,
    crm: true,
    pdv: true,
    fluxos: true
  });

  const [currentAdminUser, setCurrentAdminUser] = useState<any>(null);

  useEffect(() => {
    document.title = "Painel de Controle | RG Bar Club";
    const authStatus = sessionStorage.getItem("adminAuth");
    const adminUser = sessionStorage.getItem("adminUsername");
    if (authStatus === "true") {
      setIsAuthenticated(true);
      if (adminUser === "orabolasdigital") {
         setCurrentAdminUser({ name: "SUPORTE", role: "admin", roleLabel: "Proprietário" });
      } else {
         // Buscar o usuário real no BD para pegar o nome e níveis de acesso
         const fetchUser = async () => {
            const q = query(collection(db, "admin_users"));
            const snap = await getDocs(q);
            let found = null;
            snap.forEach((doc) => {
               const data = doc.data();
               const isEmailMatch = data.email && data.email.toLowerCase() === adminUser?.toLowerCase();
               const isNameMatch = data.name && data.name.toLowerCase() === adminUser?.toLowerCase();
               if (isEmailMatch || isNameMatch) {
                  found = data;
               }
            });
            if (found) setCurrentAdminUser(found);
         };
         fetchUser();
      }
    }
    fetch('/api/public/checkout-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.modules) {
          setModules(data.modules);
        }
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let userFound = false;
      const lowerUsername = username.trim().toLowerCase();

      // Ensure that default system users are registered in the db so they can log in immediately
      const qCheck = query(collection(db, "admin_users"));
      const snapCheck = await getDocs(qCheck);
      let foundSuporte = false;
      let foundAnderson = false;
      let foundMarcelo = false;
      let foundFreela = false;

      snapCheck.forEach((doc) => {
        const u = doc.data();
        const normalName = (u.name || '').toLowerCase();
        if (normalName.includes('suporte')) foundSuporte = true;
        if (normalName.includes('anderson')) foundAnderson = true;
        if (normalName.includes('marcelo')) foundMarcelo = true;
        if (normalName.includes('freela')) foundFreela = true;
      });

      if (!foundSuporte) {
        await setDoc(doc(db, "admin_users", "default_suporte"), {
          name: "Suporte",
          email: "orabolasdigital",
          password: "2000&Trinta5",
          role: "admin",
          accessLevels: ["operacoes", "servicos", "configuracoes", "paginas"]
        });
      }
      if (!foundAnderson) {
        await setDoc(doc(db, "admin_users", "default_anderson"), {
          name: "ANDERSON",
          email: "anderson@rgbarclub.com.br",
          password: "anderson",
          role: "admin",
          accessLevels: ["operacoes", "servicos", "configuracoes", "paginas"]
        });
      }
      if (!foundMarcelo) {
        await setDoc(doc(db, "admin_users", "default_marcelo"), {
          name: "MARCELO",
          email: "marcelo@rgbarclub.com.br",
          password: "marcelo",
          role: "admin",
          accessLevels: ["operacoes", "servicos", "configuracoes", "paginas"]
        });
      }
      if (!foundFreela) {
        await setDoc(doc(db, "admin_users", "default_freela"), {
          name: "FREELA",
          email: "freela@rgbarclub.com.br",
          password: "freela",
          role: "admin",
          accessLevels: ["operacoes", "servicos", "configuracoes", "paginas"]
        });
      }

      // Default system login requested by user
      if (lowerUsername === "orabolasdigital" && password === "2000&Trinta5") {
        userFound = true;
      } else {
        // Fetch again to get newly seeded users if needed (or simply search the current local check)
        const activeDocs = (!foundSuporte || !foundAnderson || !foundMarcelo || !foundFreela) 
          ? await getDocs(query(collection(db, "admin_users")))
          : snapCheck;

        activeDocs.forEach((doc) => {
          const data = doc.data();
          const emailMatches = data.email && data.email.toLowerCase() === lowerUsername;
          const nameMatches = data.name && data.name.toLowerCase() === lowerUsername;
          if (
            (emailMatches || nameMatches) &&
            data.password === password
          ) {
            userFound = true;
          }
        });
      }

      if (userFound) {
        setIsAuthenticated(true);
        sessionStorage.setItem("adminAuth", "true");
        sessionStorage.setItem("adminUsername", username);
      } else {
        alert("Credenciais inválidas");
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao validar credenciais");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("adminAuth");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-[#ff4d00] font-oswald text-xl uppercase animate-pulse">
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
          <i className="ph ph-shield-check text-6xl text-[#ff4d00] mb-6 relative z-10 animate-pulse"></i>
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
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors"
                placeholder="Digite seu usuário"
                required
              />
            </div>
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-left">
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none transition-colors"
                placeholder="Digite sua senha"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest py-4 mt-2 hover:bg-white transition-colors cursor-pointer"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    );
  }

  const checkAccess = (tab: string | null) => {
    if (!tab) return true;
    const currentUsername = sessionStorage.getItem("adminUsername");
    if (currentUsername === "orabolasdigital") return true;

    const siteTabs = ['events', 'locationConfig', 'bar', 'produtos', 'massageConfig', 'barberConfig', 'homeConfig', 'sobreConfig', 'galleryConfig', 'eventDetailsConfig', 'guides', 'rules', 'compras', 'termos', 'membersConfig', 'storeConfig', 'accessories', 'menuItems'];
    const crmTabs = ['crm'];
    const pdvTabs = ['relatorios', 'pdv_blocked']; 
    const fluxosTabs = ['voucherConfig', 'emailConfig', 'pageBanners', 'shippingConfig', 'acessos', 'trackingConfig', 'media', 'tributacaoConfig', 'mercadopago'];

    if (!modules?.site && siteTabs.includes(tab)) return false;
    if (!modules?.crm && crmTabs.includes(tab)) return false;
    if (!modules?.pdv && pdvTabs.includes(tab)) return false;
    if (!modules?.fluxos && fluxosTabs.includes(tab)) return false;

    return true;
  };

  const currentAccess = checkAccess(activeTab);

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-24">
      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 py-6 border-b border-white/10 gap-6">
          <div className="flex flex-col w-full md:w-auto">
            <div className="flex gap-2 mb-4 items-center flex-wrap">
              <span className="font-barlow text-xs text-gray-500 uppercase tracking-widest mr-2">Módulos Contratados:</span>
              <span className={`text-[10px] uppercase font-oswald tracking-widest px-2 py-1 rounded border ${modules?.site ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-white' : 'border-white/10 text-gray-600'}`}>Site</span>
              <span className={`text-[10px] uppercase font-oswald tracking-widest px-2 py-1 rounded border ${modules?.pdv ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-white' : 'border-white/10 text-gray-600'}`}>PDV</span>
              <span className={`text-[10px] uppercase font-oswald tracking-widest px-2 py-1 rounded border ${modules?.crm ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-white' : 'border-white/10 text-gray-600'}`}>CRM</span>
              <span className={`text-[10px] uppercase font-oswald tracking-widest px-2 py-1 rounded border ${modules?.fluxos ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-white' : 'border-white/10 text-gray-600'}`}>Fluxos</span>
            </div>
            
            <h1 className="font-oswald md:font-alfa font-bold text-2xl md:text-3xl text-[#ff4d00] uppercase mb-3 flex items-center gap-3">
              <i className="ph-fill ph-gear"></i> PAINEL DE CONTROLES
            </h1>
            
            <p className="font-oswald text-gray-300 tracking-widest text-sm uppercase flex items-center gap-3 flex-wrap">
              Bem-vindo, {currentAdminUser?.name || username}
              <span className="flex gap-2">
                 {currentAdminUser?.role === 'admin' ? (
                    <span className="text-[#ff4d00] text-[10px] border border-[#ff4d00]/30 bg-[#ff4d00]/10 px-2 py-1 rounded">{currentAdminUser?.roleLabel || 'Proprietário'}</span>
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

        {!currentAccess ? (
          <div className="flex flex-col items-center justify-center p-12 text-center border border-white/5 bg-[#0A0A0A] rounded-lg mt-8">
            <i className="ph-fill ph-lock-key text-6xl text-[#ff4d00] mb-6"></i>
            <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">Módulo não contratado</h2>
            <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">Esta funcionalidade faz parte de um módulo adicional que não está ativo no seu plano atual.</p>
            <div className="flex gap-4">
              <button onClick={() => setActiveTab(null)} className="btn-admin-secondary">
                VOLTAR AO PAINEL
              </button>
              <button onClick={() => alert('Entre em contato com o suporte para assinar este módulo.')} className="bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-bold px-8 py-3 hover:bg-white transition-colors">
                Fazer Upgrade do Projeto
              </button>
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
        ) : activeTab === "crm" ? (
          <AdminContatosConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "acessos" ? (
          <AdminAcessosConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "tributacaoConfig" ? (
          <AdminTributacaoConfig onBack={() => setActiveTab(null)} />
        ) : activeTab ? (
          <GenericCrud
            schema={SCHEMAS[activeTab]}
            onBack={() => setActiveTab(null)}
          />
        ) : (
          <div className="space-y-12">
            {/* OPERAÇÕES */}
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Operações
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={modules?.pdv || sessionStorage.getItem("adminUsername") === "orabolasdigital" ? () => window.location.href = '/pdv' : () => setActiveTab('pdv_blocked')}
                  title="PDV"
                  icon="monitor"
                  color="#ff4d00"
                  description="Controle de entrada, comandas, armários, bar e fechamentos."
                  variant="large"
                />
                <AdminCard
                  onClick={() => setActiveTab("relatorios")}
                  title="RELATÓRIOS"
                  icon="chart-line-up"
                  color="#ff4d00"
                  description="Visualizações detalhadas cruzando transações e dados consolidados."
                  variant="large"
                />
                <AdminCard
                  onClick={() => setActiveTab("crm")}
                  title="CADASTROS"
                  icon="users"
                  color="#ff4d00"
                  description="Visualizar e gerenciar cadastros, tags e histórico."
                  variant="large"
                />
              </div>
            </div>

            {/* FLUXOS */}
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Fluxos
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={() => setActiveTab("events")}
                  title="EVENTOS"
                  icon="calendar-blank"
                  color="#ff4d00"
                  description="Gerencie a programação do clube."
                />
                <AdminCard
                  onClick={() => setActiveTab("locationConfig")}
                  title="LOCAÇÃO"
                  icon="map-pin"
                  color="#ff4d00"
                  description="Configuração de reservas, parcerias e gravação."
                />
                <AdminCard
                  onClick={() => setActiveTab("bar")}
                  title="BAR"
                  icon="brandy"
                  color="#ff4d00"
                  description="Gerencie as opções de vendas do Bar."
                />
                <AdminCard
                  onClick={() => setActiveTab("produtos")}
                  title="LOJA"
                  icon="package"
                  color="#ff4d00"
                  description="Gerencie opções da Loja Oficial."
                />
                <AdminCard
                  onClick={() => setActiveTab("massageConfig")}
                  title="MASSAGEM"
                  icon="sparkle"
                  color="#ff4d00"
                  description="Configuração de reservas de massagem e relaxamento."
                />
                <AdminCard
                  onClick={() => setActiveTab("barberConfig")}
                  title="BARBEARIA"
                  icon="scissors"
                  color="#ff4d00"
                  description="Configuração de agendamento de cabelo e barba."
                />
              </div>
            </div>

            {/* CONFIGURAÇÕES */}
            <div className="mt-12">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Configurações
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={() => setActiveTab("voucherConfig")}
                  title="MENSAGENS"
                  icon="chats-circle"
                  color="#ff4d00"
                  description="WhatsApp, Voucher, Tags e Número Central."
                />
                <AdminCard
                  onClick={() => setActiveTab("emailConfig")}
                  title="AUTOMAÇÕES"
                  icon="envelope"
                  color="#ff4d00"
                  description="Edite fluxos de automações e e-mails."
                />
                <AdminCard
                  onClick={() => setActiveTab("pageBanners")}
                  title="BANNERS"
                  icon="flag"
                  color="#ff4d00"
                  description="Configure banners no topo/final das 15 páginas."
                />
                <AdminCard
                  onClick={() => setActiveTab("mercadopago")}
                  title="PAGAMENTO"
                  icon="credit-card"
                  color="#ff4d00"
                  description="Configurar chaves do Mercado Pago e Taxas."
                />
                <AdminCard
                  onClick={() => setActiveTab("shippingConfig")}
                  title="FRETE"
                  icon="truck"
                  color="#ff4d00"
                  description="Configure Correios e Entrega no local."
                />
                <AdminCard
                  onClick={() => setActiveTab("acessos")}
                  title="ACESSOS"
                  icon="users-three"
                  color="#ff4d00"
                  description="Gerenciar logins, senhas e níveis de permissão."
                />
                <AdminCard
                  onClick={() => setActiveTab("trackingConfig")}
                  title="VINCULAÇÕES"
                  icon="trend-up"
                  color="#ff4d00"
                  description="Google Analytics, Meta, TikTok e Catálogos XML."
                />
                <AdminCard
                  onClick={() => setActiveTab("media")}
                  title="DRIVE"
                  icon="hard-drives"
                  color="#ff4d00"
                  description="Banco de Imagens, Vídeos e Arquivos."
                />
                <AdminCard
                  onClick={() => setActiveTab("tributacaoConfig")}
                  title="TRIBUTAÇÃO"
                  icon="receipt"
                  color="#ff4d00"
                  description="Regras fiscais e exibição para todas categorias."
                />
              </div>
            </div>

            {/* PÁGINAS */}
            <div className="mt-12">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Páginas
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={() => setActiveTab("homeConfig")}
                  title="INÍCIO"
                  icon="house"
                  color="#ff4d00"
                  description="Textos, botões e grade da tela inicial."
                />
                <AdminCard
                  onClick={() => setActiveTab("sobreConfig")}
                  title="SOBRE"
                  icon="info"
                  color="#ff4d00"
                  description="SEO, Imagens e Textos da página sobre."
                />
                <AdminCard
                  onClick={() => setActiveTab("galleryConfig")}
                  title="GALERIA"
                  icon="images"
                  color="#ff4d00"
                  description="Gerencie Categorias, Fotos e Mídias."
                />
                <AdminCard
                  onClick={() => setActiveTab("eventDetailsConfig")}
                  title="AGENDA"
                  icon="calendar-star"
                  color="#ff4d00"
                  description="Avisos, Estrutura e Restrições de eventos."
                />
                <AdminCard
                  onClick={() => setActiveTab("guides")}
                  title="BLOG"
                  icon="article"
                  color="#ff4d00"
                  description="Publique e edite conteúdos do blog."
                />
                <AdminCard
                  onClick={() => setActiveTab("rules")}
                  title="REGRAS"
                  icon="shield-check"
                  color="#ff4d00"
                  description="Adicione ou remova regras do clube."
                />
                <AdminCard
                  onClick={() => setActiveTab("compras")}
                  title="POLÍTICAS"
                  icon="ticket"
                  color="#ff4d00"
                  description="Configurar textos da página de compras e reservas."
                />
                <AdminCard
                  onClick={() => setActiveTab("termos")}
                  title="TERMOS"
                  icon="file-text"
                  color="#ff4d00"
                  description="Alterar e corrigir os textos legais."
                />

                <div className="bg-[#0A0A0A] rounded-lg border border-white/5 hover:border-[#ff4d00]/50 p-6 flex flex-col justify-start transition-colors group cursor-pointer" onClick={() => setActiveTab("membersConfig")}>
                  <div className="flex items-start gap-4 h-full">
                    <div className="w-12 h-12 bg-[#ff4d00]/10 text-[#ff4d00] flex items-center justify-center rounded-sm shrink-0 border border-[#ff4d00]/20">
                      <i className="ph ph-plus-circle text-2xl"></i>
                    </div>
                    <div>
                      <h3 className="font-oswald md:font-alfa font-bold text-lg uppercase tracking-tight text-[#ff4d00] mb-1 group-hover:text-[#ff4d00] transition-colors">
                        Membros
                      </h3>
                      <div
                        className="font-barlow text-sm text-gray-500 hover:text-[#ff4d00] leading-tight"
                      >
                        Configurar área de benefícios e acessos.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
  variant = "compact"
}: {
  title: string;
  icon: string;
  color: string;
  description: string;
  onClick?: () => void;
  href?: string;
  variant?: "large" | "compact"
}) {
  const isLarge = variant === "large";

  const content = (
    <>
      <div
        className={`${isLarge ? 'w-16 h-16 rounded-full' : 'w-12 h-12 rounded'} bg-[#ff4d00]/10 flex items-center justify-center shrink-0 border border-white/5 group-hover:border-transparent transition-colors`}
        style={{ color: color }}
      >
        <i className={`ph ph-${icon} ${isLarge ? 'text-3xl' : 'text-2xl'}`}></i>
      </div>
      <div className={isLarge ? "text-center" : ""}>
        <h3 className={`font-oswald md:font-alfa font-bold uppercase tracking-tight text-[#ff4d00] transition-colors ${isLarge ? 'text-lg md:text-xl mb-2' : 'text-lg mb-1'}`}>
          {title}
        </h3>
        <p className="font-barlow text-sm text-gray-400 leading-tight">
          {description}
        </p>
      </div>
    </>
  );

  const className = `bg-[#0A0A0A] rounded-lg border border-white/5 hover:border-[#ff4d00]/50 p-6 flex transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_15px_rgba(255,77,0,0.15)] hover:bg-[#ff4d00]/5 h-full ${
    isLarge ? "flex-col items-center justify-center gap-4 hover:-translate-y-1" : "items-start gap-4 hover:-translate-y-1"
  }`;

  if (href) {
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
