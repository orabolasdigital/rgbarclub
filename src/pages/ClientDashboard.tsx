import React, { useState, useEffect } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  signOut,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useWhatsApp } from "../hooks/useWhatsApp";
import { addOrUpdateCRMContact, calculateAndSyncPoints } from "../utils/crm";
import { Button } from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { Tabs } from "../components/ui/Tabs";
import { Modal } from "../components/ui/Modal";
import { Table, Thead, Tbody, Tr, Th, Td } from "../components/ui/Table";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { SEO } from "../components/seo/SEO";
import { 
  validateName, 
  validateSobrenome, 
  validatePhone, 
  validateEmail, 
  validateCPF, 
  formatPhone, 
  formatCPF 
} from "../lib/validations";

export function ClientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const { config: wppConfig } = useWhatsApp();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    | "profile"
    | "tickets"
    | "loyalty"
    | "purchases"
    | "reservations"
    | "consumption"
  >("profile");

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginCpf, setLoginCpf] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Form de Novo Cadastro
  const [regNome, setRegNome] = useState("");
  const [regSobrenome, setRegSobrenome] = useState("");
  const [regWhatsapp, setRegWhatsapp] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCpf, setRegCpf] = useState("");
  const [regErrors, setRegErrors] = useState<any>({});
  const [vipEvents, setVipEvents] = useState<any[]>([]);
  const [realTickets, setRealTickets] = useState<any[]>([]);
  const [realProductPurchases, setRealProductPurchases] = useState<any[]>([]);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [promocoes, setPromocoes] = useState<any[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<any[]>([]);
  const [realReservations, setRealReservations] = useState<any[]>([]);
  const [realConsumption, setRealConsumption] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [crmContact, setCrmContact] = useState<any>(null);

  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    whatsapp: "",
    cpf: "",
    address: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    zipCode: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvv: "",
    newsletter: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && profileData.firstName) {
      const cleanFirstName = (profileData.firstName || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      const cleanLastName = (profileData.lastName || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      const friendlyName = `${cleanFirstName}${cleanLastName}` || "cliente";
      const targetPath = `/cliente/${friendlyName}`;
      if (location.pathname !== targetPath) {
        navigate(targetPath, { replace: true });
      }
    }
  }, [user, profileData.firstName, profileData.lastName, location.pathname, navigate]);

  useEffect(() => {
    document.title = "Área do Cliente | RG Bar Club";

    // Check URL params for login methods and Magic Link
    const searchParams = new URLSearchParams(window.location.search);
    const loginMethod = searchParams.get("login");
    if (loginMethod === "google" && !user) {
      handleLogin();
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    // Check if handling a magic link callback
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let em = window.localStorage.getItem('emailForSignIn');
      if (!em) {
        em = window.prompt('Por favor, informe seu e-mail para confirmação:');
      }
      if (em) {
        setLoginLoading(true);
        signInWithEmailLink(auth, em, window.location.href)
          .then((result) => {
            window.localStorage.removeItem('emailForSignIn');
            // Log successful sign in
            window.history.replaceState({}, document.title, window.location.pathname);
          })
          .catch((error) => {
            console.error("Erro no magic link", error);
            alert("O link de acesso expirou ou é inválido. Tente enviar novamente.");
          })
          .finally(() => {
            setLoginLoading(false);
          });
      }
    }

    const fetchUserHistory = async (emailStr: string, userCpf?: string, userPhone?: string) => {
      if (!emailStr && !userCpf && !userPhone) return;
      setLoadingHistory(true);
      try {
        const cleanEmail = (emailStr || "").toLowerCase().trim();
        const cleanCpf = (userCpf || "").replace(/\D/g, "");
        const cleanPhone = (userPhone || "").replace(/\D/g, "");

        // Multi-field query for tickets (compras + orders)
        const ticketQueries: any[] = [];
        if (cleanEmail) {
          ticketQueries.push(query(collection(db, "compras"), where("email", "==", cleanEmail)));
          ticketQueries.push(query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail)));
          ticketQueries.push(query(collection(db, "compras"), where("customerDetails.email", "==", cleanEmail)));
          ticketQueries.push(query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail)));
          ticketQueries.push(query(collection(db, "orders"), where("email", "==", cleanEmail)));
        }
        if (cleanCpf && cleanCpf.length >= 11) {
          ticketQueries.push(query(collection(db, "compras"), where("clienteCpf", "==", cleanCpf)));
          ticketQueries.push(query(collection(db, "compras"), where("customerDetails.document", "==", cleanCpf)));
          ticketQueries.push(query(collection(db, "orders"), where("customerDetails.document", "==", cleanCpf)));
        }
        if (cleanPhone && cleanPhone.length >= 8) {
          ticketQueries.push(query(collection(db, "compras"), where("whatsapp", "==", cleanPhone)));
          ticketQueries.push(query(collection(db, "compras"), where("clienteWhatsapp", "==", cleanPhone)));
        }

        const ticketSnaps = await Promise.all(ticketQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
        const ticketMap = new Map<string, any>();
        
        ticketSnaps.forEach(snap => {
          (snap.docs || []).forEach((docSnap: any) => {
            const data = docSnap.data();
            
            // Segurança estrita: Garante que o documento pertence de fato ao usuário autenticado
            const docEmail = (data.email || data.clienteEmail || data.customerDetails?.email || "").toLowerCase().trim();
            const docCpf = (data.clienteCpf || data.customerDetails?.document || data.documento || data.cpf || "").replace(/\D/g, "");
            const docPhone = (data.whatsapp || data.clienteWhatsapp || data.customerDetails?.phone || data.phone || data.telefone || "").replace(/\D/g, "");

            const matchesUser = 
              (cleanEmail && docEmail === cleanEmail) ||
              (cleanCpf && cleanCpf.length >= 11 && docCpf === cleanCpf) ||
              (cleanPhone && cleanPhone.length >= 8 && docPhone.endsWith(cleanPhone.slice(-8)));

            if (!matchesUser) return;

            // Normalizar título do evento
            const titulo = data.titulo || data.eventTitle || data.ingresso?.eventoNome || data.eventoId || data.items?.title || (Array.isArray(data.items) ? data.items[0]?.title : null) || "Ingresso Site";
            // Normalizar código do voucher
            const codigoIngresso = data.codigoIngresso || data.voucherCode || data.ingresso?.codigoSite || docSnap.id;
            // Normalizar data do evento
            const eventDate = data.eventDate || data.dateStr || data.dataEvento || null;
            // Normalizar data de compra
            const dataCompra = data.dataCompra || data.createdAt || data.created_at || null;
            // Normalizar status e aprovação
            const isDocApproved = (data.statusPagamento === 'approved' || data.status === 'approved' || data.statusPagamento === 'confirmed' || data.usado === true || data.validadoNoPDV === true);
            const isDocRejected = (data.statusPagamento === 'rejected' || data.status === 'rejected' || data.statusPagamento === 'cancelled' || data.status === 'cancelled');
            const statusPagamento = isDocApproved ? 'approved' : (isDocRejected ? 'rejected' : (data.statusPagamento || data.status || 'pendente'));
            const usado = data.usado === true || data.validadoNoPDV === true || data.status === 'usado';
            
            // Chave única para desduplicação (código do voucher ou orderId)
            const dedupKey = (codigoIngresso && codigoIngresso !== docSnap.id) 
              ? codigoIngresso.trim().toUpperCase() 
              : (data.orderId || docSnap.id);

            if (ticketMap.has(dedupKey)) {
              const existing = ticketMap.get(dedupKey);
              const existingApproved = (existing.statusPagamento === 'approved' || existing.status === 'approved' || existing.statusPagamento === 'confirmed' || existing.usado === true || existing.validadoNoPDV === true);
              
              const finalApproved = existingApproved || isDocApproved;
              const finalUsado = existing.usado || usado;
              const finalStatusPagamento = finalApproved ? 'approved' : (isDocRejected ? 'rejected' : (existing.statusPagamento || statusPagamento));
              const finalStatus = finalApproved ? 'approved' : (isDocRejected ? 'rejected' : (existing.status || data.status || statusPagamento));

              ticketMap.set(dedupKey, {
                ...existing,
                ...(isDocApproved ? data : {}),
                id: isDocApproved ? docSnap.id : existing.id,
                titulo: (existing.titulo && existing.titulo !== "Ingresso Site") ? existing.titulo : titulo,
                codigoIngresso: existing.codigoIngresso || codigoIngresso,
                eventDate: isDocApproved ? (eventDate || existing.eventDate) : (existing.eventDate || eventDate),
                dataCompra: isDocApproved ? (dataCompra || existing.dataCompra) : (existing.dataCompra || dataCompra),
                statusPagamento: finalStatusPagamento,
                status: finalStatus,
                usado: finalUsado,
                clienteNome: existing.clienteNome || data.clienteNome || '',
                whatsapp: existing.whatsapp || data.whatsapp || data.clienteWhatsapp || '',
                email: existing.email || data.email || data.clienteEmail || ''
              });
            } else {
              ticketMap.set(dedupKey, { 
                id: docSnap.id, 
                ...data, 
                titulo, 
                codigoIngresso, 
                eventDate,
                dataCompra,
                statusPagamento: isDocApproved ? 'approved' : statusPagamento,
                status: isDocApproved ? 'approved' : (data.status || statusPagamento),
                usado
              });
            }
          });
        });

        // Filtrar apenas compras aprovadas ou já utilizadas (ignora tentativas rejeitadas isoladas)
        let ticketsList = Array.from(ticketMap.values()).filter(t => 
          t.statusPagamento === 'approved' || t.status === 'approved' || t.statusPagamento === 'confirmed' || t.usado === true
        );

        // Ordenar: Ingressos ativos primeiro, depois por data do evento mais recente
        ticketsList.sort((a, b) => {
          if (!a.usado && b.usado) return -1;
          if (a.usado && !b.usado) return 1;
          const dateA = a.dataCompra ? new Date(a.dataCompra).getTime() : 0;
          const dateB = b.dataCompra ? new Date(b.dataCompra).getTime() : 0;
          return dateB - dateA;
        });

        setRealTickets(ticketsList);

        // Fetch Real Product Purchases (orders_store)
        const productQueries: any[] = [];
        if (cleanEmail) {
          productQueries.push(query(collection(db, "orders_store"), where("customerDetails.email", "==", cleanEmail)));
          productQueries.push(query(collection(db, "orders_store"), where("email", "==", cleanEmail)));
        }
        if (cleanCpf && cleanCpf.length >= 11) {
          productQueries.push(query(collection(db, "orders_store"), where("customerDetails.document", "==", cleanCpf)));
        }
        const productSnaps = await Promise.all(productQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
        const productMap = new Map<string, any>();
        productSnaps.forEach(snap => {
          (snap.docs || []).forEach((docSnap: any) => {
            productMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
          });
        });
        setRealProductPurchases(Array.from(productMap.values()));

        // Fetch Real Reservations from leads
        const reservationQueries: any[] = [];
        if (cleanEmail) {
          reservationQueries.push(query(collection(db, "leads"), where("email", "==", cleanEmail)));
        }
        if (cleanCpf && cleanCpf.length >= 11) {
          reservationQueries.push(query(collection(db, "leads"), where("cpf", "==", cleanCpf)));
        }
        const reservationSnaps = await Promise.all(reservationQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
        const reservationMap = new Map<string, any>();
        reservationSnaps.forEach(snap => {
          (snap.docs || []).forEach((docSnap: any) => {
            const l = docSnap.data();
            if (l.origin && l.origin.toLowerCase().includes("reserva")) {
              reservationMap.set(docSnap.id, { id: docSnap.id, ...l });
            }
          });
        });
        setRealReservations(Array.from(reservationMap.values()));

        // Fetch Real Consumption from comandas
        const comandaQueries: any[] = [];
        if (cleanEmail) {
          comandaQueries.push(query(collection(db, "comandas"), where("clienteEmail", "==", cleanEmail)));
          comandaQueries.push(query(collection(db, "comandas"), where("email", "==", cleanEmail)));
        }
        if (cleanCpf && cleanCpf.length >= 11) {
          comandaQueries.push(query(collection(db, "comandas"), where("clienteCpf", "==", cleanCpf)));
        }
        const comandaSnaps = await Promise.all(comandaQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
        const comandaMap = new Map<string, any>();
        comandaSnaps.forEach(snap => {
          (snap.docs || []).forEach((docSnap: any) => comandaMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() }));
        });
        setRealConsumption(Array.from(comandaMap.values()));

        // Sincronização em tempo real com o CRM contatos
        let crmData: any = null;
        let snapCrm: any = { empty: true, docs: [] };
        if (cleanEmail) {
          snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1))).catch(() => ({ empty: true, docs: [] }));
        }
        if (snapCrm.empty && cleanCpf && cleanCpf.length >= 11) {
          snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("documento", "==", cleanCpf), limit(1))).catch(() => ({ empty: true, docs: [] }));
        }
        if (!snapCrm.empty) {
          const crmDoc = snapCrm.docs[0];
          crmData = { id: crmDoc.id, ...crmDoc.data() };
          
          // Ensure they get the 'MEMBRO' tag because they logged in to the client dashboard
          if (!crmData.tags) crmData.tags = [];
          if (!crmData.tags.includes('MEMBRO')) {
            const updatedTags = [...crmData.tags, 'MEMBRO'];
            await updateDoc(doc(db, "crm_contatos", crmDoc.id), { tags: updatedTags });
            crmData.tags = updatedTags;
          }
        } else {
          try {
            const names = (profileData.firstName ? `${profileData.firstName} ${profileData.lastName}` : emailStr.split("@")[0]).split(" ");
            const contactObj = {
              nome: names[0] || "",
              sobrenome: names.slice(1).join(" ") || "",
              email: emailStr.toLowerCase().trim(),
              whatsapp: profileData.whatsapp || "",
              tags: ['MEMBRO'],
              status: 'Ativo'
            };
            const created = await addOrUpdateCRMContact(contactObj, 'Membro', 'Cadastro automático de contato via Área de Clientes');
            if (created) {
              crmData = created;
            }
          } catch (crmErr: any) {
            console.error("Erro ao sincronizar contato automático no CRM:", crmErr);
          }
        }

        // Cálculo dinâmico do saldo de pontos com regras oficiais unificadas:
        const finalPoints = await calculateAndSyncPoints(
          emailStr,
          crmData?.whatsapp || profileData?.whatsapp,
          crmData?.nome || profileData?.firstName
        );

        if (crmData) {
          crmData.points = finalPoints;
        }

        if (user) {
          const userRef = doc(db, "users", user.uid);
          await updateDoc(userRef, { points: finalPoints }).catch(e => console.error(e));
        }

        setCrmContact(crmData);

        // Fetch promocoes ativas
        const qPromos = query(collection(db, "promocoes"), where("status", "==", "Ativa"));
        const snapPromos = await getDocs(qPromos);
        const fetchedPromos = snapPromos.docs.map(d => ({ id: d.id, ...d.data() }));
        if (fetchedPromos.length > 0) {
           setPromocoes(fetchedPromos);
        } else {
           setPromocoes([
              {
                 id: 'promo_junte_ganhe',
                 nome: 'Junte e Ganhe',
                 tipo: 'Pontos',
                 descricao: 'Acumule pontos em suas compras no RG Bar Club. Ao atingir 100 pontos você recebe automaticamente um voucher para utilizar em qualquer evento de sábado.',
                 regras: { pontosResgate: 100 },
                 beneficio: { tipo: 'Ingresso VIP', diasValidos: ['Sábados'] }
              },
              {
                 id: 'promo_vip_semanal',
                 nome: 'VIP Semanal',
                 tipo: 'Recorrencia',
                 descricao: 'Venha 2 vezes na mesma semana e ganhe a 3ª entrada VIP.',
                 regras: { entradasNecessarias: 2 },
                 beneficio: { tipo: 'Ingresso VIP', diasValidos: ['Qualquer dia'] }
              }
           ]);
        }

      } catch (err: any) {
        console.error("Erro ao carregar histórico do cliente:", err);
      }
      setLoadingHistory(false);
    };

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Fetch user data from Firestore
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setProfileData((prev) => ({ 
            ...prev, 
            email: currentUser.email || userSnap.data().email || "", 
            ...userSnap.data() 
          }));
        } else {
          // First time login
          const names = (currentUser.displayName || "").split(" ");
          const newProfile = {
            firstName: names[0] || "",
            lastName: names.slice(1).join(" ") || "",
            email: currentUser.email || "",
            whatsapp: "",
            cpf: "",
            address: "",
            photoData: "",
            cardNumber: "",
            cardExpiry: "",
            cardCvv: "",
            newsletter: true,
            points: 0,
            createdAt: Date.now(),
          };
          await setDoc(userRef, newProfile);
          setProfileData((prev) => ({ ...prev, ...newProfile }));
        }
        // Extract CPF/WhatsApp from fetched profile data (not stale React state)
        const fetchedProfile = userSnap.exists() ? userSnap.data() : {};
        let userCpf = fetchedProfile.cpf || fetchedProfile.documento || '';
        let userWhatsapp = fetchedProfile.whatsapp || fetchedProfile.phone || '';
        let userFirstName = fetchedProfile.firstName || '';
        let userLastName = fetchedProfile.lastName || '';

        // Se o perfil users não tem dados completos, buscar do CRM e compras
        const cleanEmail = (currentUser.email || '').toLowerCase().trim();
        if (cleanEmail && (!userFirstName || !userWhatsapp || !userCpf)) {
          try {
            // 1. Buscar no crm_contatos
            const crmQ = query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1));
            const crmSnap = await getDocs(crmQ).catch(() => ({ empty: true, docs: [] }));
            if (!crmSnap.empty) {
              const crmData = crmSnap.docs[0].data();
              if (!userFirstName) userFirstName = crmData.nome || '';
              if (!userLastName) userLastName = crmData.sobrenome || '';
              if (!userWhatsapp) userWhatsapp = crmData.whatsapp || '';
              if (!userCpf) userCpf = (crmData.documento || '').replace(/\D/g, '');
            }

            // 2. Se ainda faltam dados, buscar nas compras
            if (!userFirstName || !userWhatsapp || !userCpf) {
              const comprasQ = query(collection(db, "compras"), where("email", "==", cleanEmail), limit(1));
              const comprasSnap = await getDocs(comprasQ).catch(() => ({ empty: true, docs: [] }));
              let compraData: any = null;
              if (!comprasSnap.empty) {
                compraData = comprasSnap.docs[0].data();
              } else {
                const comprasQ2 = query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail), limit(1));
                const comprasSnap2 = await getDocs(comprasQ2).catch(() => ({ empty: true, docs: [] }));
                if (!comprasSnap2.empty) compraData = comprasSnap2.docs[0].data();
              }
              if (compraData) {
                const nomeCompleto = compraData.clienteNome || '';
                if (!userFirstName) userFirstName = compraData.customerDetails?.firstName || nomeCompleto.split(' ')[0] || '';
                if (!userLastName) userLastName = compraData.customerDetails?.lastName || nomeCompleto.split(' ').slice(1).join(' ') || '';
                if (!userWhatsapp) userWhatsapp = compraData.whatsapp || compraData.clienteWhatsapp || compraData.customerDetails?.phone || '';
                if (!userCpf) userCpf = (compraData.clienteCpf || compraData.customerDetails?.document || '').replace(/\D/g, '');
              }
            }

            // 3. Se ainda faltam dados, buscar nos orders
            if (!userFirstName || !userWhatsapp || !userCpf) {
              const ordersQ = query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail), limit(1));
              const ordersSnap = await getDocs(ordersQ).catch(() => ({ empty: true, docs: [] }));
              if (!ordersSnap.empty) {
                const orderData = ordersSnap.docs[0].data();
                if (!userFirstName) userFirstName = orderData.customerDetails?.firstName || '';
                if (!userLastName) userLastName = orderData.customerDetails?.lastName || '';
                if (!userWhatsapp) userWhatsapp = orderData.customerDetails?.phone || '';
                if (!userCpf) userCpf = (orderData.customerDetails?.document || '').replace(/\D/g, '');
              }
            }

            // Atualizar o profileData com os dados encontrados
            setProfileData((prev) => ({
              ...prev,
              firstName: prev.firstName || userFirstName,
              lastName: prev.lastName || userLastName,
              whatsapp: prev.whatsapp || userWhatsapp,
              cpf: prev.cpf || userCpf,
              email: cleanEmail
            }));

            // Salvar os dados complementados na coleção users para próximas visitas
            if (userFirstName || userWhatsapp || userCpf) {
              const updates: any = {};
              if (userFirstName && !fetchedProfile.firstName) updates.firstName = userFirstName;
              if (userLastName && !fetchedProfile.lastName) updates.lastName = userLastName;
              if (userWhatsapp && !fetchedProfile.whatsapp) updates.whatsapp = userWhatsapp;
              if (userCpf && !fetchedProfile.cpf) updates.cpf = userCpf;
              if (Object.keys(updates).length > 0) {
                const userRef2 = doc(db, "users", currentUser.uid);
                await updateDoc(userRef2, updates).catch(() => {});
              }
            }
          } catch (enrichErr) {
            console.error("[PROFILE ENRICH ERROR]", enrichErr);
          }
        }

        if (currentUser.email) {
          fetchUserHistory(currentUser.email, userCpf, userWhatsapp);
        } else if (fetchedProfile.email) {
          fetchUserHistory(fetchedProfile.email, userCpf, userWhatsapp);
        }
      } else {
        const savedAuth = window.localStorage.getItem("rg_member_auth");
        if (savedAuth) {
          try {
            const parsed = JSON.parse(savedAuth);
            if (parsed.email) {
              const memberUser = {
                uid: 'member_' + parsed.email.replace(/[^a-z0-9]/g, '_'),
                email: parsed.email,
                displayName: parsed.displayName || parsed.email.split('@')[0],
                isCustomAuth: true
              };
              setUser(memberUser);
              fetchUserHistory(parsed.email, parsed.cpf, parsed.whatsapp);
            } else {
              setUser(null);
            }
          } catch(e) {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      }
      setLoading(false);
    });

    // Fetch upcoming events for VIP selection (only Saturdays or generally 4 upcoming)
    const fetchEvents = async () => {
      try {
        const q = query(collection(db, "events"));
        const snap = await getDocs(q);
        const allEvts = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as any);
        setAllEvents(allEvts);
        
        const getVipSaturdays = (eventsList: any[]) => {
          const pad = (n: number) => n.toString().padStart(2, '0');
          const monthsLocale = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
          const vips: any[] = [];
          
          const referenceDate = new Date();
          referenceDate.setHours(12, 0, 0, 0); // avoid timezone shifts
          
          let current = new Date(referenceDate);
          
          const day = current.getDay();
          // Adjust to upcoming Saturday (getDay === 6)
          if (day !== 6) {
            current.setDate(current.getDate() + (6 - day));
          }
          
          for (let i = 0; i < 5; i++) {
            const satDate = new Date(current);
            const year = satDate.getFullYear();
            const month = satDate.getMonth();
            const dateNum = satDate.getDate();
            
            const filterDate = `${year}-${pad(month+1)}-${pad(dateNum)}`;
            const dayOfWeek = "6";
            const weekOfMonth = Math.ceil(dateNum / 7).toString();
            
            // PRIORITY 1: Special event
            let selected = eventsList.find((e: any) => e.frequencyType === 'especial' && e.specificDate === filterDate);
            
            // PRIORITY 2: Selected dates
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
                  return e.selectedDates.includes(filterDate);
                }
                return false;
              });
            }
            
            // PRIORITY 3: Monthly recurrent
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (e.frequencyType !== 'mensal') return false;
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                if (e.dayOfWeek !== dayOfWeek) return false;
                return Array.isArray(e.weekOfMonth) ? e.weekOfMonth.includes(weekOfMonth) : e.weekOfMonth === weekOfMonth;
              });
            }
            
            // PRIORITY 4: Weekly recurrent
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (e.frequencyType !== 'semanal') return false;
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                return e.dayOfWeek === dayOfWeek;
              });
            }
            
            const eventTitle = selected ? selected.title : "Festa de Sábado";
            const themeEmoji = selected ? (selected.emoji || "🔥") : "🔥";
            
            vips.push({
              id: selected ? selected.id : `sat-${filterDate}`,
              title: eventTitle,
              emoji: themeEmoji,
              date: filterDate,
              formattedDate: `${pad(dateNum)}/${pad(month+1)} - ${monthsLocale[month]}`,
              originalEvent: selected
            });
            
            current.setDate(current.getDate() + 7);
          }
          return vips;
        };

        const saturdays = getVipSaturdays(allEvts);
        setVipEvents(saturdays);
        console.log(`Buscados 5 Sábados consecutivos com temas mapeados do banco de eventos.`);
      } catch (err) {
        console.error("Erro ao buscar sábados da agenda:", err);
      }
    };
    fetchEvents();

    return unsub;
  }, []);

  useEffect(() => {
    if (loadingHistory || allEvents.length === 0) return;

    // Build user attendance history
    const attendedEventCounts: Record<string, number> = {};
    const attendedTags = new Set<string>();
    const attendedCategories = new Set<string>();

    // Analyze tickets
    realTickets.forEach((t: any) => {
      const eId = t.eventId || t.event || "";
      if (eId) {
        attendedEventCounts[eId] = (attendedEventCounts[eId] || 0) + 1;
      }
      if (t.tags && Array.isArray(t.tags)) {
        t.tags.forEach((tag: string) => attendedTags.add(tag));
      }
      if (t.category) attendedCategories.add(t.category);
    });

    // Analyze consumption/comandas
    realConsumption.forEach((c: any) => {
      const eId = c.eventId || c.festa || "";
      if (eId) {
        attendedEventCounts[eId] = (attendedEventCounts[eId] || 0) + 1;
      }
      if (c.tags && Array.isArray(c.tags)) {
        c.tags.forEach((tag: string) => attendedTags.add(tag));
      }
    });

    // Find if any event has > 3 visits
    const frequentEventIds = Object.keys(attendedEventCounts).filter(
      (eId) => attendedEventCounts[eId] > 3
    );

    let recommendations: any[] = [];

    if (frequentEventIds.length > 0) {
      // Recommend those frequent events if they are active/upcoming
      frequentEventIds.forEach((eId) => {
        const found = allEvents.find((e) => e.id === eId || e.title === eId);
        if (found) {
          recommendations.push({
            ...found,
            reason: "Você frequenta bastante este evento!"
          });
        }
      });
    }

    // Also recommend by tags / category correlation
    if (attendedTags.size > 0 || attendedCategories.size > 0) {
      const correlated = allEvents.filter((e) => {
        // Exclude already recommended
        if (recommendations.some((r) => r.id === e.id)) return false;
        
        // Check tag intersection
        const hasTagMatch = e.tags && Array.isArray(e.tags) && e.tags.some((t: string) => attendedTags.has(t));
        const hasCategoryMatch = e.category && attendedCategories.has(e.category);
        
        return hasTagMatch || hasCategoryMatch;
      });

      correlated.forEach((e) => {
        if (recommendations.length < 3) {
          recommendations.push({
            ...e,
            reason: "Com base no seu estilo de evento favorito"
          });
        }
      });
    }

    // Fallback: If not enough recommendations, fill with active/upcoming events
    if (recommendations.length < 3) {
      const upcoming = allEvents
        .filter((e) => !recommendations.some((r) => r.id === e.id))
        .slice(0, 3 - recommendations.length);

      upcoming.forEach((e) => {
        recommendations.push({
          ...e,
          reason: "Próximos eventos em destaque"
        });
      });
    }

    setRecommendedEvents(recommendations.slice(0, 3));
  }, [realTickets, realConsumption, allEvents, loadingHistory]);

  const handleEmailCpfLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!loginEmail.trim() || !loginCpf.trim()) {
      setLoginError("Por favor, preencha o e-mail e a senha (CPF).");
      return;
    }

    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanCpf = loginCpf.replace(/\D/g, "");

    if (cleanCpf.length < 5) {
      setLoginError("Digite os números do seu CPF como senha.");
      return;
    }

    setLoginLoading(true);

    try {
      // 1. Procurar no CRM Contatos primeiro (por email ou CPF)
      let snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1))).catch(() => ({ empty: true, docs: [] }));
      if (snapCrm.empty && cleanCpf) {
        snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("documento", "==", cleanCpf), limit(1))).catch(() => ({ empty: true, docs: [] }));
      }

      let matchedDoc: any = null;
      let matchedCrmId: string | null = null;

      if (!snapCrm.empty) {
        matchedCrmId = snapCrm.docs[0].id;
        matchedDoc = snapCrm.docs[0].data();
      } else {
        // 2. Procurar na coleção leads
        const leadsQueries = [
          query(collection(db, "leads"), where("email", "==", cleanEmail), limit(1))
        ];
        if (cleanCpf) {
          leadsQueries.push(query(collection(db, "leads"), where("cpf", "==", cleanCpf), limit(1)));
          leadsQueries.push(query(collection(db, "leads"), where("documento", "==", cleanCpf), limit(1)));
        }
        for (const qLead of leadsQueries) {
          const snapLead = await getDocs(qLead).catch(() => ({ empty: true, docs: [] }));
          if (!snapLead.empty) {
            matchedDoc = snapLead.docs[0].data();
            break;
          }
        }

        // 3. Procurar na coleção compras (por email, clienteEmail ou clienteCpf)
        if (!matchedDoc) {
          const comprasQueries = [
            query(collection(db, "compras"), where("email", "==", cleanEmail), limit(1)),
            query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail), limit(1)),
            query(collection(db, "compras"), where("customerDetails.email", "==", cleanEmail), limit(1))
          ];
          if (cleanCpf) {
            comprasQueries.push(query(collection(db, "compras"), where("clienteCpf", "==", cleanCpf), limit(1)));
          }
          for (const qComp of comprasQueries) {
            const snapComp = await getDocs(qComp).catch(() => ({ empty: true, docs: [] }));
            if (!snapComp.empty) {
              matchedDoc = snapComp.docs[0].data();
              break;
            }
          }
        }

        // 4. Procurar na coleção orders se ainda não encontrou
        if (!matchedDoc) {
          const ordersQueries = [
            query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail), limit(1)),
            query(collection(db, "orders"), where("email", "==", cleanEmail), limit(1))
          ];
          if (cleanCpf) {
            ordersQueries.push(query(collection(db, "orders"), where("customerDetails.document", "==", cleanCpf), limit(1)));
          }
          for (const qOrd of ordersQueries) {
            const snapOrd = await getDocs(qOrd).catch(() => ({ empty: true, docs: [] }));
            if (!snapOrd.empty) {
              matchedDoc = snapOrd.docs[0].data();
              break;
            }
          }
        }
      }

      if (!matchedDoc) {
        setLoginError("Nenhum cadastro encontrado para este e-mail/CPF. Se ainda não possui conta, clique na aba 'NOVO CADASTRO' para se cadastrar.");
        setLoginLoading(false);
        return;
      }

      // Validar CPF
      const storedDoc = (matchedDoc.documento || matchedDoc.document || matchedDoc.cpf || matchedDoc.customerDetails?.document || "").replace(/\D/g, "");

      if (storedDoc && storedDoc !== cleanCpf) {
        setLoginError("Senha (CPF) incorreta para este e-mail. Digite o CPF cadastrado.");
        setLoginLoading(false);
        return;
      }

      // Se o CPF não estava gravado anteriormente no CRM, atualiza o documento com o CPF digitado
      if (!storedDoc && matchedCrmId) {
        await updateDoc(doc(db, "crm_contatos", matchedCrmId), { documento: cleanCpf, cpf: cleanCpf }).catch(() => {});
      }

      const displayName = matchedDoc.nome 
        ? `${matchedDoc.nome} ${matchedDoc.sobrenome || ''}`.trim() 
        : (matchedDoc.name 
            ? matchedDoc.name 
            : (matchedDoc.customerDetails?.firstName 
                ? `${matchedDoc.customerDetails.firstName} ${matchedDoc.customerDetails.lastName || ''}`.trim() 
                : cleanEmail.split('@')[0]));

      const memberUser = {
        uid: 'member_' + cleanEmail.replace(/[^a-z0-9]/g, '_'),
        email: cleanEmail,
        displayName,
        isCustomAuth: true
      };

      window.localStorage.setItem("rg_member_auth", JSON.stringify({
        email: cleanEmail,
        cpf: cleanCpf,
        whatsapp: matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || '',
        displayName,
        loggedAt: Date.now()
      }));

      setUser(memberUser);
      setProfileData(prev => ({
        ...prev,
        firstName: matchedDoc.nome || matchedDoc.customerDetails?.firstName || displayName.split(' ')[0] || '',
        lastName: matchedDoc.sobrenome || matchedDoc.customerDetails?.lastName || displayName.split(' ').slice(1).join(' ') || '',
        email: cleanEmail,
        whatsapp: matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || prev.whatsapp || '',
        cpf: cleanCpf
      }));

      fetchUserHistory(cleanEmail, cleanCpf, matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || '');
    } catch (err: any) {
      console.error("Erro ao realizar login por E-mail + CPF:", err);
      setLoginError("Erro de autenticação: " + (err.message || 'Falha ao conectar'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const errors: any = {};

    const nameValidation = validateName(regNome, 'Nome');
    if (!nameValidation.isValid) errors.nome = nameValidation.message;

    let surnameValidation = { isValid: true, message: '', formatted: regSobrenome };
    if (regSobrenome.trim()) {
      surnameValidation = validateSobrenome(regSobrenome);
      if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
    }

    const phoneValidation = validatePhone(regWhatsapp);
    if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;

    const emailValidation = validateEmail(regEmail);
    if (!emailValidation.isValid) errors.email = emailValidation.message;

    const cpfValidation = validateCPF(regCpf);
    if (!cpfValidation.isValid) errors.cpf = cpfValidation.message;

    if (Object.keys(errors).length > 0) {
      setRegErrors(errors);
      return;
    }

    setRegErrors({});
    setLoginLoading(true);

    const cleanEmail = (emailValidation.formatted || regEmail).toLowerCase().trim();
    const cleanCpf = (cpfValidation.formatted || regCpf).replace(/\D/g, "");
    const cleanPhone = (phoneValidation.formatted || regWhatsapp).trim();
    const fullName = `${nameValidation.formatted} ${surnameValidation.formatted}`.trim();

    try {
      // 1. Verificar se e-mail já existe
      const snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1))).catch(() => ({ empty: true, docs: [] }));
      if (!snapCrm.empty) {
        setLoginError("Já existe uma conta com este e-mail. Por favor, acesse na aba 'ENTRAR' informando seu e-mail e CPF como senha.");
        setAuthMode("login");
        setLoginEmail(cleanEmail);
        setLoginLoading(false);
        return;
      }

      // 2. Verificar se CPF já existe
      const snapCrmCpf = await getDocs(query(collection(db, "crm_contatos"), where("documento", "==", cleanCpf), limit(1))).catch(() => ({ empty: true, docs: [] }));
      if (!snapCrmCpf.empty) {
        setLoginError("Já existe uma conta com este CPF. Por favor, acesse na aba 'ENTRAR' informando seu e-mail e CPF como senha.");
        setAuthMode("login");
        setLoginCpf(cleanCpf);
        setLoginLoading(false);
        return;
      }

      // 3. Salvar no CRM Contatos
      const newContactObj = {
        nome: nameValidation.formatted,
        sobrenome: surnameValidation.formatted,
        email: cleanEmail,
        whatsapp: cleanPhone,
        documento: cleanCpf,
        cpf: cleanCpf,
        tags: ['MEMBRO', 'SITE'],
        status: 'Ativo',
        createdAt: new Date().toISOString()
      };

      await addOrUpdateCRMContact(
        newContactObj,
        'Site',
        'Novo cadastro de membro realizado pelo site na Área de Membros.'
      );

      // 4. Salvar também em leads
      const newLeadRef = doc(collection(db, "leads"));
      await setDoc(newLeadRef, {
        name: fullName,
        email: cleanEmail,
        whatsapp: cleanPhone,
        cpf: cleanCpf,
        documento: cleanCpf,
        docType: "cpf",
        tags: ['MEMBRO', 'SITE'],
        createdAt: new Date().toISOString(),
        source: 'Site'
      });

      // 5. Salvar na coleção users
      const memberUid = 'member_' + cleanEmail.replace(/[^a-z0-9]/g, '_');
      const userRef = doc(db, "users", memberUid);
      const userProfile = {
        firstName: nameValidation.formatted,
        lastName: surnameValidation.formatted,
        email: cleanEmail,
        whatsapp: cleanPhone,
        cpf: cleanCpf,
        tags: ['MEMBRO'],
        points: 0,
        createdAt: Date.now()
      };
      await setDoc(userRef, userProfile);

      // 6. Iniciar sessão do membro
      const memberUser = {
        uid: memberUid,
        email: cleanEmail,
        displayName: fullName,
        isCustomAuth: true
      };

      window.localStorage.setItem("rg_member_auth", JSON.stringify({
        email: cleanEmail,
        cpf: cleanCpf,
        whatsapp: cleanPhone,
        displayName: fullName,
        loggedAt: Date.now()
      }));

      setUser(memberUser);
      setProfileData(prev => ({
        ...prev,
        ...userProfile
      }));

      fetchUserHistory(cleanEmail, cleanCpf, cleanPhone);
    } catch (err: any) {
      console.error("Erro ao registrar novo membro:", err);
      setLoginError("Erro ao criar cadastro: " + (err.message || 'Tente novamente.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPhotoPreview(base64String);
        setProfileData((prev) => ({ ...prev, photoData: base64String }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResgateVip = async (promo?: any) => {
    const pontosResgate = promo?.regras?.pontosResgate || 100;
    
    const select = document.getElementById("reward-event") as HTMLSelectElement;
    if (!select || !select.value) {
      alert("Por favor, selecione uma festa primeiro.");
      return;
    }
    
    const selectedDateStr = select.value;
    const selectedSat = vipEvents.find(e => e.date === selectedDateStr);
    if (!selectedSat) {
      alert("Festa não identificada.");
      return;
    }
    
    const currentPoints = points;
    if (currentPoints < pontosResgate) {
      alert("Pontos insuficientes para resgate.");
      return;
    }
    
    const userCPF = String(profileData?.cpf || crmContact?.documento || crmContact?.cpf || "").replace(/\D/g, "");
    const first3 = userCPF.length >= 3 ? userCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, "0");
    const dd = String(dtH.getDate()).padStart(2, "0");
    const promoId = promo?.id || "promo_junte_ganhe";
    const suffix = promoId === "promo_junte_ganhe" ? "P" : (promoId === "promo_vip_semanal" ? "R" : "V");
    const voucherCode = `RG${yy}${mm}${dd}-${first3}${suffix}`;
    const dateOfResgate = new Date().toISOString();
    
    try {
      setSaving(true);
      
      const voucherObj = {
        code: voucherCode,
        date: selectedSat.date,
        formattedDate: selectedSat.formattedDate,
        eventTitle: selectedSat.title,
        status: "Ativo",
        createdAt: dateOfResgate,
        promoId: promo?.id || 'promo_junte_ganhe',
        promoNome: promo?.nome || 'Junte e Ganhe'
      };
      
      // 1. Deduct points from users collection
      if (user) {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
          points: Math.max(0, currentPoints - pontosResgate)
        });
      }
      
      // 2. Add log entry to crm_contatos and update points
      let crmContactId = crmContact?.id;
      let finalCrmContact = crmContact;
      
      if (!crmContactId && user?.email) {
        const qCrm = query(
          collection(db, "crm_contatos"),
          where("email", "==", user.email.toLowerCase().trim()),
          limit(1)
        );
        const snapCrm = await getDocs(qCrm);
        if (!snapCrm.empty) {
          crmContactId = snapCrm.docs[0].id;
          finalCrmContact = { id: crmContactId, ...snapCrm.docs[0].data() };
        }
      }
      
      if (crmContactId) {
        const contactRef = doc(db, "crm_contatos", crmContactId);
        const currentVouchers = finalCrmContact.vouchers || [];
        const updatedVouchers = [voucherObj, ...currentVouchers];
        
        const currentHistorico = finalCrmContact.historico || [];
        const historicoEntry = {
          date: dateOfResgate,
          description: `Resgatou o Voucher VIP ${voucherCode} para a festa "${selectedSat.title}" do dia ${selectedSat.formattedDate}.`,
          canal: "Clientes"
        };
        const updatedHistorico = [historicoEntry, ...currentHistorico];
        
        await updateDoc(contactRef, {
          points: Math.max(0, currentPoints - pontosResgate),
          vouchers: updatedVouchers,
          historico: updatedHistorico
        });
        
        setCrmContact((prev: any) => ({
          ...prev,
          points: Math.max(0, currentPoints - pontosResgate),
          vouchers: updatedVouchers,
          historico: updatedHistorico
        }));
        
        console.log(`Voucher gravado no CRM com sucesso.`);
      } else {
        // Fallback para gravação direta no users profile
        if (user) {
          const userRef = doc(db, "users", user.uid);
          const currentProfileVouchers = (profileData as any).vouchers || [];
          const updatedProfileVouchers = [voucherObj, ...currentProfileVouchers];
          
          await updateDoc(userRef, {
            points: Math.max(0, currentPoints - pontosResgate),
            vouchers: updatedProfileVouchers
          });
          setProfileData(prev => ({
            ...prev,
            points: Math.max(0, currentPoints - pontosResgate),
            vouchers: updatedProfileVouchers
          } as any));
        }
      }
      
      let baseMsg =
        wppConfig?.msgResgateVip ||
        "Oi Rick,\nResgatei o voucher VIP para sábado, pode me confirmar?\n\nNome: {nome}\nWhatsApp: {whatsapp}\nE-mail: {email}\nVoucher: {codigo}\n\nEvento: {evento}\nData: {data}";

      const displayName = `${profileData.firstName || ""} ${profileData.lastName || ""}`.trim() || (user ? user.email.split("@")[0] : "Cliente");
      baseMsg = baseMsg
        .replace(/{nome}/gi, displayName)
        .replace(/{whatsapp}/gi, profileData.whatsapp || "")
        .replace(/{email}/gi, user ? user.email : "")
        .replace(/{codigo}/gi, voucherCode)
        .replace(/{evento}/gi, selectedSat.title)
        .replace(/{festa}/gi, selectedSat.title)
        .replace(/{data}/gi, selectedSat.formattedDate);

      const msg = encodeURIComponent(baseMsg);
      alert(
        `✅ Voucher VIP (${voucherCode}) resgatado com sucesso!\nOs 100 pontos foram debitados do seu saldo. Você será redirecionado para o WhatsApp do clube para confirmar o resgate.`
      );
      
      const wppNum = (wppConfig?.centralNumber || "5511925256659").replace(/\D/g, "");
      window.open(`https://wa.me/${wppNum}?text=${msg}`, "_blank");
      
    } catch (err: any) {
      console.error(err);
      alert("Erro ao realizar o resgate do voucher: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setLoginLoading(true);
    console.log("==================================================");
    console.log("AUDITORIA DE AUTENTICAÇÃO: INICIANDO FLUXO GOOGLE");
    console.log(`Domínio Atual: ${window.location.hostname}`);
    console.log(`Origem Atual: ${window.location.origin}`);
    console.log(`Provedor Utilizado: ${GoogleAuthProvider.PROVIDER_ID}`);
    console.log(`Firebase Project ID Configurado: ${auth.app.options.projectId}`);
    console.log(`Firebase Auth Domain Configurado: ${auth.app.options.authDomain}`);
    console.log(`Firebase App ID Configurado: ${auth.app.options.appId}`);
    console.log("==================================================");

    try {
      console.log("Abrindo popup Firebase Google Auth...");
      const result = await signInWithPopup(auth, provider);
      console.log(
        `✅ Login Google realizado com sucesso! Usuário: ${result.user.displayName || "Sem Nome"} - E-mail: ${result.user.email}`,
      );
      console.log(`UID do usuário no Firebase: ${result.user.uid}`);
    } catch (e: any) {
      const firebaseErrorDetails = {
        code: e.code || "unknown_code",
        message: e.message || "No message available",
        stack: e.stack || "No stack trace available",
        httpStatus: e.customData?.httpStatus || "N/A",
        origin: window.location.origin,
        domain: window.location.hostname,
        redirectUri: auth.app.options.authDomain ? `https://${auth.app.options.authDomain}/__/auth/handler` : "N/A",
        provider: GoogleAuthProvider.PROVIDER_ID,
        projectId: auth.app.options.projectId || "N/A",
        appId: auth.app.options.appId || "N/A",
        apiKey: auth.app.options.apiKey ? "PRESENT" : "MISSING"
      };

      console.error("❌ ERRO DETALHADO NO LOGIN GOOGLE:", firebaseErrorDetails);

      if (e.code === "auth/unauthorized-domain") {
        const errorMsg = `O domínio ${window.location.hostname} não está autorizado no Firebase Authentication.\n\nPara corrigir, adicione este domínio exato em: Console do Firebase > Authentication > Settings > Authorized domains.`;
        console.warn(`[DIAGNÓSTICO AUTORIZAÇÃO DE DOMÍNIO] ${errorMsg}`);
        alert(errorMsg);
      } else if (e.code === "auth/popup-blocked") {
        alert("O popup de autenticação do Google foi bloqueado pelo seu navegador. Por favor, permita popups para este site e tente novamente.");
      } else if (e.code === "auth/configuration-not-found") {
        alert(`O provedor de login do Google não está ativado no projeto Firebase '${auth.app.options.projectId}'. Os administradores precisam habilitar o provedor Google no Console do Firebase.`);
      } else {
        alert(`Erro de Autenticação [${e.code}]: ${e.message}`);
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    window.localStorage.removeItem("rg_member_auth");
    setUser(null);
    setProfileData({
      firstName: "",
      lastName: "",
      email: "",
      whatsapp: "",
      cpf: "",
      address: "",
      photoData: "",
      cardNumber: "",
      cardExpiry: "",
      cardCvv: "",
      newsletter: true,
      points: 0,
      createdAt: 0,
    });
    setRealTickets([]);
    setRealProductPurchases([]);
    setRealReservations([]);
    setRealConsumption([]);
    setCrmContact(null);
    setLoginError(null);
    try {
      await signOut(auth);
    } catch(e) {}
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const userRef = doc(db, "users", user.uid);
      const emailToSave = user.email || profileData.email;
      await updateDoc(userRef, { ...profileData, email: emailToSave });

      // Update the central CRM Contacts database
      await addOrUpdateCRMContact(
        {
          nome: profileData.firstName,
          sobrenome: profileData.lastName,
          email: emailToSave,
          whatsapp: profileData.whatsapp,
          documento: profileData.cpf,
        },
        "Site / Painel",
        "Atualização de Perfil de Membro",
        0,
      );

      alert("Perfil atualizado com sucesso!");
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-[#ff4d00] font-alfa text-xl uppercase animate-pulse">
        Carregando...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 pb-16 font-barlow overflow-hidden bg-black">
        {/* Fundo Desfocado (Tons Escuros e Destaque Laranja) */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#ff4d00]/10 via-black to-red-600/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#ff4d00]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-red-600/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/95 backdrop-blur-xl border border-white/10 p-6 md:p-8 flex flex-col items-center shadow-2xl relative z-10 rounded-2xl">
          <div className="w-14 h-14 rounded-full bg-[#ff4d00]/10 border border-[#ff4d00]/30 flex items-center justify-center text-[#ff4d00] mb-3 shadow-[0_0_15px_rgba(255,77,0,0.2)]">
            <svg viewBox="0 0 24 24" className="w-7 h-7" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
          
          <h1 className="font-oswald font-bold text-2xl md:text-3xl text-white uppercase tracking-widest relative z-10 mb-1">
            Área de Membros
          </h1>

          <p className="font-barlow text-gray-400 text-xs md:text-sm mb-6 relative z-10 text-center">
            Acesse seu histórico, ingressos, vouchers e benefícios exclusivos.
          </p>

          {/* Abas de Alternância: ENTRAR / NOVO CADASTRO */}
          <div className="w-full flex rounded-lg bg-white/5 p-1 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => { setAuthMode("login"); setLoginError(""); }}
              className={`flex-1 py-2.5 text-xs font-oswald uppercase tracking-wider font-bold rounded-md transition-all ${
                authMode === "login"
                  ? "bg-[#ff4d00] text-black shadow-md"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode("register"); setLoginError(""); }}
              className={`flex-1 py-2.5 text-xs font-oswald uppercase tracking-wider font-bold rounded-md transition-all ${
                authMode === "register"
                  ? "bg-[#ff4d00] text-black shadow-md"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Novo Cadastro
            </button>
          </div>

          {loginError && (
             <div className="w-full bg-red-950/70 border border-red-500/50 text-red-200 text-xs p-3 rounded mb-4 text-center font-medium">
                {loginError}
             </div>
          )}

          {authMode === "login" ? (
            /* FORMULÁRIO DE LOGIN (E-MAIL + CPF) */
            <form onSubmit={handleEmailCpfLogin} className="w-full text-left space-y-4 relative z-10">
               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 font-barlow">
                     E-mail de Cadastro
                  </label>
                  <input
                     type="email"
                     required
                     value={loginEmail}
                     onChange={(e) => setLoginEmail(e.target.value)}
                     placeholder="seu@email.com"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
               </div>

               <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest font-barlow">
                       Senha (Seu CPF)
                    </label>
                    <span className="text-[10px] text-gray-500">Apenas números</span>
                  </div>
                  <input
                     type="password"
                     required
                     value={loginCpf}
                     onChange={(e) => setLoginCpf(e.target.value)}
                     placeholder="Digite seu CPF"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
               </div>

               <Button
                  disabled={loginLoading}
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="mt-2 font-oswald text-xs uppercase tracking-widest bg-[#ff4d00] hover:bg-[#ff6a2a] py-3.5 font-bold rounded-lg"
               >
                  {loginLoading ? "VERIFICANDO DADOS..." : "ACESSAR ÁREA DE MEMBROS"}
               </Button>

               <div className="text-center pt-3 border-t border-white/10">
                 <button
                   type="button"
                   onClick={() => { setAuthMode("register"); setLoginError(""); }}
                   className="text-xs text-gray-400 hover:text-[#ff4d00] transition-colors"
                 >
                   Não tem cadastro? <span className="text-[#ff4d00] font-bold underline">Cadastre-se gratuitamente</span>
                 </button>
               </div>
            </form>
          ) : (
            /* FORMULÁRIO DE NOVO CADASTRO */
            <form onSubmit={handleRegisterMember} className="w-full text-left space-y-3.5 relative z-10">
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                 <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                       Nome *
                    </label>
                    <input
                       type="text"
                       required
                       value={regNome}
                       onChange={(e) => setRegNome(e.target.value)}
                       placeholder="Ex: Carlos"
                       className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                    />
                    {regErrors.nome && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.nome}</span>}
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                       Sobrenome
                    </label>
                    <input
                       type="text"
                       value={regSobrenome}
                       onChange={(e) => setRegSobrenome(e.target.value)}
                       placeholder="Ex: Silva"
                       className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                    />
                    {regErrors.sobrenome && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.sobrenome}</span>}
                 </div>
               </div>

               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                     WhatsApp *
                  </label>
                  <input
                     type="tel"
                     required
                     value={regWhatsapp}
                     onChange={(e) => setRegWhatsapp(formatPhone(e.target.value))}
                     placeholder="(11) 99999-9999"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  {regErrors.whatsapp && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.whatsapp}</span>}
               </div>

               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                     E-mail (Seu Login) *
                  </label>
                  <input
                     type="email"
                     required
                     value={regEmail}
                     onChange={(e) => setRegEmail(e.target.value)}
                     placeholder="seu@email.com"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  {regErrors.email && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.email}</span>}
               </div>

               <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest font-barlow">
                       CPF (Sua Senha) *
                    </label>
                    <span className="text-[10px] text-gray-500">Validação obrigatória</span>
                  </div>
                  <input
                     type="text"
                     required
                     value={regCpf}
                     onChange={(e) => setRegCpf(formatCPF(e.target.value))}
                     placeholder="000.000.000-00"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#ff4d00] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  {regErrors.cpf && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.cpf}</span>}
               </div>

               <Button
                  disabled={loginLoading}
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="mt-3 font-oswald text-xs uppercase tracking-widest bg-[#ff4d00] hover:bg-[#ff6a2a] py-3.5 font-bold rounded-lg"
               >
                  {loginLoading ? "CADASTRANDO..." : "CRIAR CADASTRO DE MEMBRO"}
               </Button>

               <div className="text-center pt-3 border-t border-white/10">
                 <button
                   type="button"
                   onClick={() => { setAuthMode("login"); setLoginError(""); }}
                   className="text-xs text-gray-400 hover:text-[#ff4d00] transition-colors"
                 >
                   Já tem cadastro? <span className="text-[#ff4d00] font-bold underline">Acesse aqui</span>
                 </button>
               </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Mock reservations & recommendations
  const mockTickets = [
    {
      id: "1",
      event: "Festa da Cabine",
      date: "30/12/2026",
      type: "Antecipado VIP",
    },
    { id: "2", event: "Noite Neon", date: "15/01/2027", type: "Antecipado" },
  ];

  const mockRecommendations = [
    { title: "Dark Room Especial", match: "95% de compatibilidade" },
    { title: "Festa do Branco", match: "80% de compatibilidade" },
  ];

  const points = crmContact?.points !== undefined ? Number(crmContact.points) : ((profileData as any).points !== undefined ? Number((profileData as any).points) : 150);

  // Unified customer history linked to email/CPF/whatsapp
  const unifiedHistory: any[] = [];

  // Vouchers
  let crmVouchers = crmContact?.vouchers || (profileData as any).vouchers || [];
  if (crmContact?.codigoVoucher) {
     const isVoucherActive = (validadeStr: string) => {
       if (!validadeStr) return false;
       const parts = validadeStr.split('/');
       if (parts.length === 3) {
         const d = parseInt(parts[0], 10);
         const m = parseInt(parts[1], 10) - 1;
         const y = parseInt(parts[2], 10);
         const validDate = new Date(y, m, d, 23, 59, 59);
         return validDate.getTime() >= Date.now();
       }
       return false;
     };

     const active = isVoucherActive(crmContact.validadeVoucher);
     const statusStr = crmContact.voucherStatus === 'Utilizado' ? 'Utilizado' : (active ? 'Ativo' : 'Expirado');

     if (!crmVouchers.some((v: any) => v.code === crmContact.codigoVoucher)) {
       crmVouchers = [{
         code: crmContact.codigoVoucher,
         eventTitle: 'R$30 Consumação Bar (Cliente Novo)',
         formattedDate: `Vence em: ${crmContact.validadeVoucher}`,
         status: statusStr,
         isConsumacao: true,
         createdAt: new Date().toISOString()
       }, ...crmVouchers];
     }
  }

  if (crmVouchers && Array.isArray(crmVouchers)) {
    crmVouchers.forEach((v: any) => {
      unifiedHistory.push({
        type: "Voucher",
        code: v.code,
        title: v.eventTitle || "Voucher VIP / Desconto",
        date: v.formattedDate || v.date || "Sem data",
        status: v.status || "Ativo",
        createdAt: v.createdAt || Date.now()
      });
    });
  }

  // Purchases (Tickets)
  realTickets.forEach((t: any) => {
    unifiedHistory.push({
      type: "Ingresso Online",
      code: t.codigoIngresso || t.id,
      title: t.titulo || t.eventTitle || "Ingresso Site",
      date: t.dataCompra ? new Date(t.dataCompra).toLocaleDateString("pt-BR") : "Data indisponível",
      status: t.statusPagamento === "approved" || t.statusPagamento === "confirmed" ? "Confirmado" : "Aguardando",
      createdAt: t.dataCompra || Date.now()
    });
  });

  // Product Purchases
  realProductPurchases.forEach((p: any) => {
    unifiedHistory.push({
      type: "Compra na Loja",
      code: p.id,
      title: (p.items || []).map((i: any) => `${i.title} (x${i.quantity})`).join(", ") || "Itens da Loja",
      date: p.createdAt ? new Date(p.createdAt).toLocaleDateString("pt-BR") : "Data indisponível",
      status: p.status === "approved" || p.status === "confirmed" ? "Aprovado" : "Aguardando",
      createdAt: p.createdAt || Date.now()
    });
  });

  // Consumption / Comandas
  realConsumption.forEach((c: any) => {
    unifiedHistory.push({
      type: "Consumo PDV",
      code: c.id,
      title: (c.itens || c.items || []).map((i: any) => `${i.nome || i.title || 'Item'} (x${i.quantidade || i.quantity || 1})`).join(", ") || "Consumo no Bar",
      date: c.dataFechamento || (c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : "Data indisponível"),
      status: c.status === "paga" || c.status === "fechada" ? "Pago" : "Pendente",
      createdAt: c.createdAt || Date.now()
    });
  });

  // Sort unifiedHistory by date/createdAt descending
  unifiedHistory.sort((a, b) => {
    const timeA = typeof a.createdAt === 'number' ? a.createdAt : new Date(a.createdAt).getTime();
    const timeB = typeof b.createdAt === 'number' ? b.createdAt : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  const isEmailMissing = !user?.email && (!profileData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email));

  return (
    <>
      <SEO title="Minha Conta | RG Bar Club" description="Área do cliente RG Bar Club." noindex />
    <div className="min-h-screen bg-black text-white pt-24 pb-20 font-barlow">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        
        {/* Alerta de Cadastro Incompleto */}
        {isEmailMissing && (
          <div className="bg-red-950/40 border-2 border-red-600 text-red-500 p-5 mb-8 rounded-sm font-barlow flex items-start gap-4 shadow-[0_0_20px_rgba(255,0,0,0.15)] animate-pulse">
            <i className="ph ph-warning-circle text-4xl text-red-500 flex-shrink-0 mt-0.5"></i>
            <div>
              <h3 className="font-oswald font-bold uppercase tracking-widest text-lg text-white mb-1">Aviso de Segurança</h3>
              <p className="text-gray-300 text-sm sm:text-base">
                Para concluir seu cadastro e acessar todos os benefícios, informe um e-mail válido.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 mb-8 gap-4">
          <div className="flex items-center gap-4">
            <div className="relative group cursor-pointer">
              {photoPreview || user.photoURL ? (
                <img
                  src={photoPreview || user.photoURL || null}
                  alt="User"
                  className="w-16 h-16 rounded-full border-2 border-[#ff4d00] object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-[#ff4d00] flex items-center justify-center text-2xl uppercase">
                  {user.email?.charAt(0)}
                </div>
              )}
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <i className="ph ph-camera text-white text-xl"></i>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>
            <div>
              <h1 className="font-oswald md:font-alfa font-bold text-3xl md:text-4xl text-white uppercase tracking-widest bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                {user.displayName ||
                  (profileData.firstName
                    ? `${profileData.firstName} ${profileData.lastName}`
                    : "Membro VIP")}
              </h1>
              <p className="text-[#ff4d00] font-oswald tracking-widest uppercase mt-1">
                {user.email}
              </p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            icon={<i className="ph ph-sign-out"></i>}
          >
            Sair
          </Button>
        </div>

        {(!profileData.email || !profileData.whatsapp || profileData.email === 'andergomes.sp@gmail.com' || (profileData.whatsapp && profileData.whatsapp.includes('983353793'))) && (
          <div className="w-full bg-amber-950/80 border border-amber-500/60 p-4 rounded-xl text-amber-200 text-xs font-barlow flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-6 shadow-lg">
            <div className="flex items-start gap-2.5">
              <i className="ph ph-warning text-2xl text-amber-400 shrink-0 mt-0.5"></i>
              <div>
                <p className="font-bold text-amber-300 font-oswald text-sm uppercase tracking-wider">Atenção: E-mail e WhatsApp de Cadastro</p>
                <p className="text-amber-200/90 text-xs mt-0.5">Para receber seus comprovantes de compra, ingressos e vouchers no seu WhatsApp e E-mail, por favor preencha ou atualize seu E-mail e WhatsApp na aba <strong>CADASTRO</strong>.</p>
              </div>
            </div>
            <button onClick={() => setActiveTab("profile")} className="bg-amber-500 hover:bg-amber-400 text-black font-oswald font-bold text-xs uppercase px-4 py-2 rounded shrink-0 transition-colors">
               Ir para Cadastro
            </button>
          </div>
        )}

        <div className="mb-8 border-b border-white/10 pb-4 overflow-x-auto scroller custom-scrollbar">
          <Tabs
            activeTab={activeTab}
            onChange={(id) => {
              if (isEmailMissing && id !== "profile") {
                alert("Para concluir seu cadastro e acessar todos os benefícios, informe um e-mail válido no Cadastro e salve!");
                setActiveTab("profile");
                return;
              }
              setActiveTab(id as any);
            }}
            tabs={[
              { id: "loyalty", label: "PREMIAÇÕES", icon: <i className="ph-fill ph-star"></i> },
              { id: "tickets", label: "INGRESSOS", icon: <i className="ph ph-ticket"></i> },
              { id: "purchases", label: "COMPRAS", icon: <i className="ph ph-shopping-bag"></i> },
              { id: "reservations", label: "RESERVAS", icon: <i className="ph ph-calendar-check"></i> },
              { id: "consumption", label: "CONSUMO", icon: <i className="ph ph-beer-stein"></i> },
              { id: "profile", label: "CADASTRO", icon: <i className="ph ph-user"></i> }
            ]}
          />
        </div>

        {activeTab === "profile" && (
          <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8">
            <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6">
              Informações Pessoais
            </h2>
            <form
              onSubmit={handleSaveProfile}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <Input
                label="Nome"
                type="text"
                value={profileData.firstName}
                onChange={(e) =>
                  setProfileData({
                    ...profileData,
                    firstName: e.target.value,
                  })
                }
                required
              />
              <Input
                label="Sobrenome"
                type="text"
                value={profileData.lastName}
                onChange={(e) =>
                  setProfileData({ ...profileData, lastName: e.target.value })
                }
                required
              />
              <Input
                label="WhatsApp"
                type="tel"
                value={profileData.whatsapp}
                onChange={(e) =>
                  setProfileData({ ...profileData, whatsapp: e.target.value })
                }
              />
              {user.email ? (
                <Input
                  label="E-mail"
                  type="email"
                  value={user.email}
                  disabled
                  className="opacity-50"
                  inputClassName="cursor-not-allowed"
                />
              ) : (
                <Input
                  label="E-mail (Preenchimento Obrigatório)"
                  type="email"
                  value={profileData.email || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, email: e.target.value })
                  }
                  required
                  className={isEmailMissing ? "border-red-600 border-2" : ""}
                  inputClassName={isEmailMissing ? "border-red-600 focus:border-red-600 focus:ring-red-600 text-red-500" : ""}
                />
              )}
              <Input
                label="CPF"
                type="text"
                value={profileData.cpf}
                onChange={(e) => {
                  let val = e.target.value.replace(/\D/g, "");
                  if (val.length > 3)
                    val = val.substring(0, 3) + "." + val.substring(3);
                  if (val.length > 7)
                    val = val.substring(0, 7) + "." + val.substring(7);
                  if (val.length > 11)
                    val = val.substring(0, 11) + "-" + val.substring(11, 13);
                  setProfileData({ ...profileData, cpf: val });
                }}
                maxLength={14}
              />
              {/* Endereço Separado */}
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <Input
                    label="Endereço / Logradouro"
                    type="text"
                    value={profileData.street || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, street: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Número"
                    type="text"
                    value={profileData.number || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, number: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-4">
                  <Input
                    label="Complemento"
                    type="text"
                    value={profileData.complement || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, complement: e.target.value })
                    }
                  />
                </div>

                <div className="md:col-span-4">
                  <Input
                    label="Bairro"
                    type="text"
                    value={profileData.neighborhood || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, neighborhood: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-4">
                  <Input
                    label="Cidade"
                    type="text"
                    value={profileData.city || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, city: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Estado"
                    type="text"
                    value={profileData.state || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, state: e.target.value })
                    }
                    maxLength={2}
                    placeholder="UF"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="CEP"
                    type="text"
                    value={profileData.zipCode || ""}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 5) {
                        val = val.substring(0, 5) + "-" + val.substring(5, 8);
                      }
                      setProfileData({ ...profileData, zipCode: val.slice(0, 9) });
                    }}
                    placeholder="00000-000"
                  />
                </div>
              </div>

              {/* Método de Pagamento */}
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 border border-white/10 p-6 bg-black/50 mt-2">
                <div className="md:col-span-3 mb-2">
                  <h3 className="font-oswald uppercase tracking-widest text-[#ff4d00] flex items-center gap-2">
                    <i className="ph-fill ph-lock-key"></i> Método de Pagamento
                    (Seguro)
                  </h3>
                  <p className="text-xs text-gray-400 font-oswald uppercase tracking-widest mt-1">
                    Apenas tokens encriptados são salvos no sistema. O CPF e
                    código de segurança não são armazenados (Conformidade PCI).
                  </p>
                </div>

                <div className="md:col-span-3">
                  <Input
                    label="Cartão de Crédito"
                    type="text"
                    value={profileData.cardNumber}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 0)
                        val = val.match(/.{1,4}/g)?.join(" ") || val;
                      setProfileData({
                        ...profileData,
                        cardNumber: val.slice(0, 19),
                      });
                    }}
                    placeholder={
                      profileData.cardNumber
                        ? "Cartão salvo seguro"
                        : "0000 0000 0000 0000"
                    }
                    inputClassName={`font-mono tracking-widest ${profileData.cardNumber && profileData.cardNumber.includes("final") ? "text-green-500 bg-white/5 cursor-not-allowed" : ""}`}
                    disabled={profileData.cardNumber.includes("final")}
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="Validade"
                    type="text"
                    value={profileData.cardExpiry || ""}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 2) {
                        val = val.substring(0, 2) + "/" + val.substring(2, 4);
                      }
                      setProfileData({
                        ...profileData,
                        cardExpiry: val,
                      });
                    }}
                    placeholder="MM/AA"
                    maxLength={5}
                  />
                </div>

                <div className="md:col-span-1">
                  <Input
                    label="CVC"
                    type="password"
                    value={profileData.cardCvv || ""}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      setProfileData({
                        ...profileData,
                        cardCvv: val.slice(0, 4),
                      });
                    }}
                    placeholder="***"
                    maxLength={4}
                  />
                </div>

                <div className="md:col-span-3">
                  {profileData.cardNumber &&
                    !profileData.cardNumber.includes("final") && (
                      <p className="text-xs text-[#ff4d00] font-oswald uppercase">
                        *O cartão será convertido para token na primeira compra.
                      </p>
                    )}
                  <p className="text-[10px] text-gray-500 font-oswald uppercase mt-1">
                    *Nota: Os dados sensíveis do cartão devem ser processados de forma segura via SDK/Gateway do Mercado Pago. O armazenamento local destina-se puramente ao preenchimento automático estático de checkouts futuros (em conformidade com regras PCI).
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 border-t border-white/10 pt-6 mt-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="newsletter"
                  checked={profileData.newsletter}
                  onChange={(e) =>
                    setProfileData({
                      ...profileData,
                      newsletter: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-[#ff4d00]"
                />
                <label
                  htmlFor="newsletter"
                  className="text-gray-300 font-oswald tracking-widest uppercase cursor-pointer"
                >
                  Receber por E-mail atualizações automáticas e a agenda semanal
                  de eventos
                </label>
              </div>

              <div className="md:col-span-2 mt-4">
                <Button
                  type="submit"
                  disabled={saving}
                  variant="primary"
                  size="lg"
                  className="px-8"
                >
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
                Ingressos Ativos
              </h2>
              {loadingHistory ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#ff4d00] animate-pulse uppercase tracking-widest">
                  Carregando Seus Ingressos...
                </div>
              ) : realTickets.length === 0 ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center">
                  <p className="text-gray-500 uppercase tracking-widest font-oswald">
                    Você ainda não comprou ingressos.
                  </p>
                </div>
              ) : (
                realTickets.map((t) => {
                  const isUsed = t.usado === true;
                  const isApproved = t.statusPagamento === "approved" || t.statusPagamento === "confirmed";
                  let statusLabel = "Aguardando";
                  let statusVariant: "success" | "warning" | "danger" | "secondary" = "warning";

                  if (isUsed) {
                    statusLabel = "Utilizado";
                    statusVariant = "secondary";
                  } else if (isApproved) {
                    let isExpired = false;
                    const evDateStr = t.eventDate;
                    if (evDateStr) {
                      let evD: Date | null = null;
                      if (typeof evDateStr === 'string' && evDateStr.includes('-')) {
                        const [y, m, d] = evDateStr.split('T')[0].split('-');
                        evD = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59);
                      } else if (typeof evDateStr === 'string' && evDateStr.includes('/')) {
                        const [d, m, y] = evDateStr.split('/');
                        evD = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59);
                      }
                      if (evD && !isNaN(evD.getTime())) {
                        const cutoff = new Date(evD.getTime() + 7 * 24 * 60 * 60 * 1000);
                        if (new Date() > cutoff) {
                          isExpired = true;
                        }
                      }
                    }
                    if (isExpired) {
                      statusLabel = "Encerrado";
                      statusVariant = "danger";
                    } else {
                      statusLabel = "Ativo";
                      statusVariant = "success";
                    }
                  } else if (t.statusPagamento === "rejected" || t.statusPagamento === "cancelled") {
                    statusLabel = "Encerrado";
                    statusVariant = "danger";
                  }

                  // Formatar data do evento para exibição
                  let eventDateDisplay = "Data não informada";
                  if (t.eventDate) {
                    if (typeof t.eventDate === 'string' && t.eventDate.includes('-')) {
                      const [y, m, d] = t.eventDate.split('T')[0].split('-');
                      eventDateDisplay = `${d}/${m}/${y}`;
                    } else if (typeof t.eventDate === 'string' && t.eventDate.includes('/')) {
                      eventDateDisplay = t.eventDate;
                    } else {
                      eventDateDisplay = t.eventDate;
                    }
                  }

                  // Formatar data da compra
                  let purchaseDateDisplay = "";
                  if (t.dataCompra) {
                    try {
                      purchaseDateDisplay = new Date(t.dataCompra).toLocaleDateString("pt-BR");
                    } catch { purchaseDateDisplay = ""; }
                  }

                  const voucherCode = t.codigoIngresso;
                  const whatsappNum = (wppConfig?.centralNumber || "5511925256659").replace(/\D/g, "");
                  
                  // Nome do cliente para a mensagem
                  const customerName = t.clienteNome || 
                    (t.customerDetails?.firstName ? `${t.customerDetails.firstName} ${t.customerDetails.lastName || ''}`.trim() : '') || 
                    (profileData.firstName ? `${profileData.firstName} ${profileData.lastName || ''}`.trim() : 'Cliente');
                  
                  const customerPhone = t.whatsapp || t.clienteWhatsapp || t.customerDetails?.phone || profileData.whatsapp || '';
                  const customerEmail = t.email || t.clienteEmail || t.customerDetails?.email || profileData.email || user?.email || '';

                  // Template oficial de mensagem de compra de ingresso
                  let rawTemplate = wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}';
                  if (!rawTemplate.includes('Orientações') && !rawTemplate.includes('portaria')) {
                    rawTemplate += '\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e possui validade de 7 dias a partir da data do evento.';
                  }

                  const formattedWhatsappMsg = rawTemplate
                    .replace(/{nome}/gi, customerName)
                    .replace(/{whatsapp}/gi, customerPhone)
                    .replace(/{email}/gi, customerEmail)
                    .replace(/{evento}/gi, t.titulo)
                    .replace(/{data}/gi, eventDateDisplay)
                    .replace(/{codigo}/gi, String(voucherCode));

                  const whatsappMsg = encodeURIComponent(formattedWhatsappMsg);

                  return (
                    <div
                      key={t.id}
                      className="bg-[#0A0A0A] border-l-4 border-l-[#ff4d00] border-y border-y-white/5 border-r border-r-white/5 p-6 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        {/* Informações do ingresso */}
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge variant={statusVariant}>
                              {statusLabel}
                            </Badge>
                            {purchaseDateDisplay && (
                              <span className="text-xs text-gray-500 font-mono">
                                Compra: {purchaseDateDisplay}
                              </span>
                            )}
                          </div>
                          <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase text-white mb-2">
                            🎫 {t.titulo}
                          </h3>
                          <div className="space-y-1">
                            <p className="text-sm text-gray-300 font-barlow flex items-center gap-2">
                              <span className="text-[#ff4d00]">📅</span>
                              <span className="font-semibold">Data do Evento:</span> {eventDateDisplay}
                            </p>
                            <p className="text-sm text-gray-300 font-barlow flex items-center gap-2">
                              <span className="text-[#ff4d00]">🎟️</span>
                              <span className="font-semibold">Voucher:</span> 
                              <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-white text-xs tracking-wider">{voucherCode}</span>
                            </p>
                          </div>
                        </div>

                        {/* QR Code */}
                        <div className="flex flex-col items-center gap-2">
                          <div className="bg-white p-2 rounded">
                            <img 
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${voucherCode}`} 
                              alt="QR Code do Ingresso"
                              className="w-20 h-20"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <span className="text-[10px] text-gray-500 font-mono">{voucherCode}</span>
                        </div>
                      </div>

                      {/* Botão WhatsApp para Validar Voucher */}
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <a
                          href={`https://wa.me/${whatsappNum}?text=${whatsappMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#25D366] font-oswald text-xs uppercase tracking-widest font-bold px-5 py-3 rounded transition-all duration-300 shadow-[0_0_15px_rgba(37,211,102,0.15)]"
                        >
                          <i className="ph-fill ph-whatsapp-logo text-base"></i>
                          Validar Voucher
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
              <h2 className="font-oswald font-bold text-lg md:text-xl uppercase tracking-widest mb-2 border-b border-white/10 pb-4 text-[#ff4d00]">
                Recomendações para você
              </h2>
              <p className="text-sm text-gray-400 italic mb-4">
                Com base no seu histórico de compras
              </p>

              <div className="space-y-4">
                {recommendedEvents.length === 0 ? (
                  <p className="text-xs text-gray-500 uppercase tracking-wider">Nenhuma recomendação disponível no momento.</p>
                ) : (
                  recommendedEvents.map((rec, idx) => (
                    <div
                      key={rec.id || idx}
                      className="border border-white/5 bg-black p-4 hover:border-white/20 transition-colors cursor-pointer group"
                    >
                      <h4 className="font-oswald font-bold uppercase text-gray-200 group-hover:text-white transition-colors">
                        {rec.emoji || "🔥"} {rec.title}
                      </h4>
                      <p className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest mt-1">
                        <i className="ph-fill ph-fire"></i> {rec.reason}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "purchases" && (
          <div className="grid grid-cols-1 gap-6 text-left">
            <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Minhas Compras na Loja
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#ff4d00] animate-pulse uppercase tracking-widest">
                Carregando Suas Compras...
              </div>
            ) : realProductPurchases.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
                <div>
                  <i className="ph ph-shopping-bag text-4xl text-gray-600 mb-4 block"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                    Nenhuma compra de produto em nossa loja registrada no momento.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {realProductPurchases.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#0A0A0A] border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-all"
                  >
                    <div>
                      <span className="text-[#ff4d00] font-oswald tracking-widest uppercase text-xs block mb-1">
                        ID do Pedido: #{p.id}
                      </span>
                      <h3 className="font-oswald font-bold text-lg text-white uppercase">
                        {(p.items || []).map((i: any) => `${i.title} (x${i.quantity})`).join(", ") || "Itens da Loja"}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 uppercase font-oswald tracking-wider">
                        Pagamento via ID: {p.paymentId || "Direto"}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <span className="font-mono text-[#ff4d00] font-bold text-sm">
                        R$ {Number(p.totalAmount || p.total || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      <Badge variant={p.status === "approved" || p.status === "confirmed" ? "success" : "warning"}>
                        {p.status === "approved" || p.status === "confirmed" ? "Aprovado" : "Aguardando"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "reservations" && (
          <div className="grid grid-cols-1 gap-6 text-left">
            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Minhas Reservas
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#ff4d00] animate-pulse uppercase tracking-widest">
                Carregando Suas Reservas...
              </div>
            ) : realReservations.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center w-full">
                <div>
                  <i className="ph ph-calendar-check text-4xl text-gray-600 mb-4 block text-center"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                    Nenhuma reserva localizada para o seu e-mail/contato.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                {realReservations.map((res) => (
                  <div
                    key={res.id}
                    className="bg-[#0A0A0A] border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-all"
                  >
                    <div>
                      <span className="text-[#ff4d00] font-oswald tracking-widest uppercase text-xs block mb-1">
                        Origem: {res.origin || "Reserva"}
                      </span>
                      <h3 className="font-oswald font-bold text-lg text-white uppercase">
                        Agendamento para o dia: {res.reservationDate || res.data || "Data não disponível"}
                      </h3>
                      <p className="text-sm text-gray-400 mt-1 uppercase font-oswald tracking-wider">
                        Horário: {res.reservationTime || res.hora || "Horário não especificado"}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <Badge variant="success">Confirmado</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "consumption" && (
          <div className="grid grid-cols-1 gap-6 text-left">
            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Histórico de Consumo (Clube)
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#ff4d00] animate-pulse uppercase tracking-widest">
                Carregando Seu Consumo...
              </div>
            ) : realConsumption.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center w-full">
                <div>
                  <i className="ph ph-beer-stein text-4xl text-gray-600 mb-4 block text-center"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                    Nenhum consumo registrado em comandas físicas de bar.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                {realConsumption.map((c) => (
                  <div
                    key={c.id}
                    className="bg-[#0A0A0A] border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-all"
                  >
                    <div>
                      <span className="text-[#ff4d00] font-oswald tracking-widest uppercase text-xs block mb-1">
                        Comanda #{c.id.substring(0, 8)}... (Armário {c.armarioNumero || c.locker || "Balcão"})
                      </span>
                      <h3 className="font-oswald font-bold text-lg text-white uppercase">
                        {(c.itens || c.items || []).map((i: any) => `${i.nome || i.title || 'Item'} (x${i.quantidade || i.quantity || 1})`).join(", ") || "Consumo no Bar"}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 uppercase font-oswald tracking-wider">
                        Fechada em: {c.dataFechamento || (c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : "Data indisponível")}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <span className="font-mono text-[#ff4d00] font-bold text-sm">
                        R$ {Number(c.totalPaid || c.total || c.totalAmount || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      <Badge variant={c.status === "paga" || c.status === "fechada" ? "success" : "warning"}>
                        {c.status === "paga" || c.status === "fechada" ? "Pago" : "Pendente"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "loyalty" && (
          <div>
            <div className="mb-12">
               <h2 className="font-oswald font-bold text-2xl md:text-4xl uppercase tracking-widest text-[#ff4d00] mb-4">
                 Minhas Premiações
               </h2>
               <p className="font-barlow text-gray-400">
                 Acompanhe seu progresso e resgate seus benefícios exclusivos.
               </p>
            </div>
            
            <div className="space-y-8 mb-12">
               {promocoes.map((promo: any) => {
                  if (promo.tipo === 'Pontos') {
                     const faltam = Math.max(0, (promo.regras?.pontosResgate || 100) - points);
                     const progressPct = Math.min(100, (points / (promo.regras?.pontosResgate || 100)) * 100);
                     return (
                        <div key={promo.id} className="bg-gradient-to-br from-[#0A0A0A] to-black border border-[#ff4d00]/30 p-8 rounded-sm">
                           <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start">
                              <div className="relative w-32 h-32 flex-shrink-0">
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                  <span className="font-alfa text-4xl text-white">
                                    {points.toLocaleString()}
                                  </span>
                                  <span className="font-oswald uppercase text-[#ff4d00] tracking-widest text-[10px] mt-1">
                                    Pontos
                                  </span>
                                </div>
                                <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                                  <defs>
                                    <linearGradient id={`grad-${promo.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                      <stop offset="0%" stopColor="#ff4d00" />
                                      <stop offset="100%" stopColor="#cc3e00" />
                                    </linearGradient>
                                  </defs>
                                  <circle cx="50" cy="50" r="48" fill="transparent" stroke="#ffffff10" strokeWidth="4" />
                                  <circle cx="50" cy="50" r="48" fill="transparent" stroke={`url(#grad-${promo.id})`} strokeWidth="5" strokeDasharray="301.59" strokeDashoffset={301.59 - (301.59 * progressPct) / 100} className="transition-all duration-1000" style={{ filter: "drop-shadow(0px 0px 4px rgba(255, 77, 0, 0.5))" }} />
                                </svg>
                              </div>
                              <div className="flex-1 text-center lg:text-left">
                                 <h3 className="font-oswald font-bold text-2xl uppercase tracking-widest mb-2">{promo.nome}</h3>
                                 <p className="font-barlow text-gray-400 mb-4">{promo.descricao}</p>
                                 <p className="font-oswald uppercase tracking-widest text-xs text-gray-300 mb-6">
                                    Faltam <strong className="text-[#ff4d00] text-lg">{faltam}</strong> pontos para seu próximo resgate.
                                 </p>
                                 
                                 {faltam === 0 ? (
                                    <div className="bg-[#ff4d00]/10 border border-[#ff4d00]/30 p-4 rounded text-left">
                                       <h4 className="font-oswald font-bold uppercase text-[#ff4d00] mb-2 flex items-center gap-2"><i className="ph-fill ph-ticket"></i> Benefício Liberado: {promo.beneficio?.tipo}</h4>
                                       <p className="text-sm font-barlow text-gray-300 mb-4">Parabéns! Você alcançou {promo.regras?.pontosResgate} pontos e pode gerar seu voucher agora. Válido para: {promo.beneficio?.diasValidos?.join(', ')}.</p>
                                       
                                       <div className="space-y-4 mb-4">
                                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs">Selecione o Evento:</label>
                                         <Select id="reward-event" options={[{ value: "", label: "Selecione uma festa..." }, ...vipEvents.map((evt) => ({ value: evt.date, label: `${evt.emoji} ${evt.title} (${evt.formattedDate})` }))]} />
                                       </div>
                                       
                                       <Button onClick={() => handleResgateVip(promo)} variant="primary" fullWidth className="!bg-[#ff4d00] hover:!bg-[#cc3e00] !text-white" icon={<i className="ph-fill ph-whatsapp logo"></i>}>Gerar e Resgatar Voucher</Button>
                                    </div>
                                 ) : (
                                    <div className="bg-white/5 border border-white/10 p-4 rounded text-center flex flex-col items-center">
                                       <i className="ph-duotone ph-lock-key text-3xl text-gray-600 mb-2"></i>
                                       <span className="font-oswald uppercase text-gray-500 text-sm tracking-widest">Resgate Bloqueado</span>
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     );
                  } else if (promo.tipo === 'Recorrencia') {
                     // Check if user has an active voucher for this promo
                     const activeVoucher = crmVouchers.find((v: any) => v.promoId === promo.id && (v.status === 'ativo' || v.status === 'disponível' || v.status === 'Ativo'));
                     
                     return (
                        <div key={promo.id} className="bg-gradient-to-br from-[#111] to-black border border-white/10 p-8 rounded-sm">
                           <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start">
                              <div className="flex-1 text-center lg:text-left">
                                 <h3 className="font-oswald font-bold text-2xl uppercase tracking-widest mb-2">{promo.nome}</h3>
                                 <p className="font-barlow text-gray-400 mb-4">{promo.descricao}</p>
                                 <div className="inline-block bg-white/5 rounded px-3 py-1 mb-6">
                                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-300">Regra: </span>
                                    <span className="font-oswald text-xs uppercase tracking-widest text-[#ff4d00]">{promo.regras?.entradasNecessarias} ENTRADAS NA MESMA SEMANA</span>
                                 </div>
                                 
                                 {activeVoucher ? (
                                    <div className="bg-green-500/10 border border-green-500/30 p-4 rounded text-left relative overflow-hidden">
                                       <div className="absolute -right-4 -top-4 opacity-10"><i className="ph-fill ph-check-circle text-8xl text-green-500"></i></div>
                                       <h4 className="font-oswald font-bold uppercase text-green-500 mb-2 flex items-center gap-2"><i className="ph-fill ph-ticket"></i> Benefício Disponível: {promo.beneficio?.tipo}</h4>
                                       <p className="text-sm font-barlow text-gray-300 mb-4">Você completou a meta desta promoção! Apresente o código abaixo na portaria.</p>
                                       
                                       <div className="bg-black/50 p-4 rounded border border-white/10 mb-2">
                                          <div className="text-center">
                                             <span className="block font-oswald text-gray-500 text-[10px] uppercase tracking-widest mb-1">CÓDIGO DO VOUCHER</span>
                                             <span className="font-alfa text-2xl tracking-wider text-white">{activeVoucher.code}</span>
                                          </div>
                                       </div>
                                       
                                       <div className="flex justify-between items-center text-xs font-barlow text-gray-400">
                                          <span>Válido para: {activeVoucher.diasValidos?.join(', ') || promo.beneficio?.diasValidos?.join(', ')}</span>
                                          <span>Expira em: {activeVoucher.validade ? new Date(activeVoucher.validade).toLocaleDateString('pt-BR') : activeVoucher.formattedDate || 'Consulte regras'}</span>
                                       </div>
                                    </div>
                                 ) : (
                                    <div className="bg-white/5 border border-white/10 p-6 rounded text-center">
                                       <p className="font-barlow text-gray-400 text-sm">Continue frequentando o clube nesta semana para liberar o benefício.</p>
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     );
                  }
                  return null;
               })}
               
               {promocoes.length === 0 && (
                  <div className="text-center p-12 border border-white/5 border-dashed rounded text-gray-500">
                     Nenhuma promoção ativa no momento.
                  </div>
               )}
            </div>

            <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-left mt-8">
              <h3 className="font-oswald font-bold text-lg md:text-xl uppercase mb-6 flex items-center gap-3 text-[#ff4d00]">
                <i className="ph-fill ph-ticket text-[#ff4d00]"></i>{" "}
                Meus Vouchers
              </h3>

                <div className="space-y-4">
                  {unifiedHistory && unifiedHistory.filter((i: any) => i.type === "Voucher").length > 0 ? (
                    unifiedHistory.filter((i: any) => i.type === "Voucher").map((item: any, index: number) => {
                      let statusColor = "border-l-red-500";
                      let statusText = item.status || "Ativo";
                      
                      // Handle expired vouchers logic simply based on status or date if needed, but here we just show all vouchers.
                      if (item.status === "Ativo" || item.status === "disponível") {
                          statusColor = "border-l-green-500";
                          statusText = "Disponível";
                      } else if (item.status === "Utilizado") {
                          statusColor = "border-l-gray-500";
                      } else if (item.status === "Expirado") {
                          statusColor = "border-l-red-500";
                      }
                      
                      return (
                        <div key={item.code || index} className={`border-l-4 ${statusColor} bg-black p-4 flex flex-col justify-between items-start gap-2 rounded-r`}>
                          <div>
                            <span className="text-xs font-oswald text-gray-500 uppercase tracking-widest block mb-1">
                              VOUCHER • GERADO EM: {item.date}
                            </span>
                            <h4 className="font-oswald font-bold uppercase text-white tracking-wide">
                              CÓDIGO: {item.code}
                            </h4>
                            <p className="text-sm font-barlow text-gray-400 mt-1">
                              {item.title}
                            </p>
                          </div>
                          <Badge variant={statusText === "Disponível" ? "success" : statusText === "Utilizado" ? "secondary" : "danger"}>
                            {statusText}
                          </Badge>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-gray-500 font-oswald uppercase tracking-widest text-sm border border-white/5 bg-black/40 rounded border-dashed">
                      Você ainda não possui nenhum voucher.
                    </div>
                  )}
                </div>
              </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
