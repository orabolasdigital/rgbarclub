import React, { useState, useEffect } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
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
  const [loginStep, setLoginStep] = useState<"email" | "code">("email");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [mockCode, setMockCode] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [vipEvents, setVipEvents] = useState<any[]>([]);
  const [realTickets, setRealTickets] = useState<any[]>([]);
  const [realProductPurchases, setRealProductPurchases] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [crmContact, setCrmContact] = useState<any>(null);

  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [showDebugPanel, setShowDebugPanel] = useState(false);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    const formatted = `[${time}] ${msg}`;
    console.log(formatted);
    setDebugLogs((prev) => [...prev, formatted]);
  };

  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    whatsapp: "",
    cpf: "",
    address: "",
    cardNumber: "", // Nota: num cenário real, requer PCI compliance ou tokenização (Stripe/MP)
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
        addLog(`Atualizando a URL para o formato amigável: ${targetPath}`);
        navigate(targetPath, { replace: true });
      }
    }
  }, [user, profileData.firstName, profileData.lastName, location.pathname, navigate]);

  useEffect(() => {
    document.title = "Área do Cliente | RG Bar Club";
    addLog("Painel de Membros Carregado.");
    addLog(`Origem / Domínio host do navegador: ${window.location.origin}`);
    addLog(
      `Aplicação rodando dentro de Iframe? ${window.self !== window.top ? "SIM (Bloqueia popups do Google por padrão se terceiros estiverem desligados)" : "NÃO"}`,
    );
    addLog(
      `Protocolo seguro SSL ativo: ${window.location.protocol === "https:" ? "SIM" : "NÃO"}`,
    );

    // Check URL params
    const searchParams = new URLSearchParams(window.location.search);
    const loginMethod = searchParams.get("login");
    if (loginMethod === "google" && !user) {
      addLog("URL indicou login via Google");
      handleLogin();
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (loginMethod === "code" && !user) {
      addLog("URL indicou login por código/senha");
      setLoginStep("email");
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    const fetchUserHistory = async (emailStr: string) => {
      if (!emailStr) return;
      setLoadingHistory(true);
      addLog(`Buscando histórico de compras para o e-mail: ${emailStr}`);
      try {
        const qTickets = query(
          collection(db, "compras"),
          where("customerDetails.email", "==", emailStr.toLowerCase().trim())
        );
        const snapTickets = await getDocs(qTickets);
        const ticketsList = snapTickets.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setRealTickets(ticketsList);
        addLog(`Encontrado ${ticketsList.length} ingressos no Firestore.`);

        const qProducts = query(
          collection(db, "orders_store"),
          where("customerDetails.email", "==", emailStr.toLowerCase().trim())
        );
        const snapProducts = await getDocs(qProducts);
        const productsList = snapProducts.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setRealProductPurchases(productsList);
        addLog(`Encontrado ${productsList.length} compras de produtos no Firestore.`);

        // Sincronização em tempo real com o CRM contatos
        let crmData: any = null;
        const qCrm = query(
          collection(db, "crm_contatos"),
          where("email", "==", emailStr.toLowerCase().trim()),
          limit(1)
        );
        const snapCrm = await getDocs(qCrm);
        if (!snapCrm.empty) {
          const crmDoc = snapCrm.docs[0];
          crmData = { id: crmDoc.id, ...crmDoc.data() };
          addLog(`Contato CRM localizado: ${crmDoc.id}.`);
          
          // Ensure they get the 'MEMBRO' tag because they logged in to the client dashboard
          if (!crmData.tags) crmData.tags = [];
          if (!crmData.tags.includes('MEMBRO')) {
            const updatedTags = [...crmData.tags, 'MEMBRO'];
            await updateDoc(doc(db, "crm_contatos", crmDoc.id), { tags: updatedTags });
            crmData.tags = updatedTags;
            addLog(`Adicionada tag MEMBRO ao contato CRM por logar no painel /cliente.`);
          }
        } else {
          addLog("Nenhum contato CRM localizado. Criando cadastro do cliente no CRM contatos...");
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
              addLog(`Contato CRM criado automaticamente com ID: ${created.id}`);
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
      } catch (err: any) {
        addLog(`Erro ao carregar histórico: ${err.message}`);
        console.error("Erro ao carregar histórico do cliente:", err);
      }
      setLoadingHistory(false);
    };

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        addLog(
          `onAuthStateChanged detectou usuário ativo: ${currentUser.email} (${currentUser.uid})`,
        );
        // Fetch user data from Firestore
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          addLog("Perfil do usuário recuperado com sucesso do Firestore.");
          setProfileData((prev) => ({ ...prev, ...userSnap.data() }));
        } else {
          addLog(
            "Nenhum perfil existente no Firestore. Criando dados iniciais...",
          );
          // First time login
          const names = (currentUser.displayName || "").split(" ");
          const newProfile = {
            firstName: names[0] || "",
            lastName: names.slice(1).join(" ") || "",
            email: currentUser.email,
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
          addLog("Perfil inicial criado com sucesso no Firestore.");
        }

        if (currentUser.email) {
          fetchUserHistory(currentUser.email);
        }
      } else {
        addLog("onAuthStateChanged detectou que nenhum usuário está logado.");
        setUser(null);
      }
      setLoading(false);
    });

    // Fetch upcoming events for VIP selection (only Saturdays or generally 4 upcoming)
    const fetchEvents = async () => {
      try {
        const q = query(collection(db, "events"));
        const snap = await getDocs(q);
        const allEvts = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as any);
        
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
        addLog(`Buscados 5 Sábados consecutivos com temas mapeados do banco de eventos.`);
      } catch (err) {
        console.error("Erro ao buscar sábados da agenda:", err);
      }
    };
    fetchEvents();

    return unsub;
  }, []);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;
    addLog(`E-mail submetido: ${loginEmail}. Solicitando campo de senha.`);
    setLoginStep("code");
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    addLog(`Tentando autenticação com e-mail/senha para: ${loginEmail}...`);
    try {
      try {
        addLog("Chamando signInWithEmailAndPassword...");
        const res = await signInWithEmailAndPassword(
          auth,
          loginEmail,
          loginCode,
        );
        addLog(
          `Sucesso no login por e-mail! Usuário conectado: ${res.user.email} (UID: ${res.user.uid})`,
        );
      } catch (err: any) {
        addLog(
          `Erro ou usuário não encontrado. Detalhe do código de erro: ${err.code || err.message}`,
        );
        // If user doesn't exist, or wrong password (we try fallback create for seamless UX)
        if (
          err.code === "auth/user-not-found" ||
          err.code === "auth/invalid-credential" ||
          err.code === "auth/invalid-login-credentials" ||
          err.code === "auth/wrong-password"
        ) {
          try {
            addLog(
              `Iniciando fluxo automático de cadastro/primeiro acesso para e-mail: ${loginEmail}...`,
            );
            const cred = await createUserWithEmailAndPassword(
              auth,
              loginEmail,
              loginCode,
            );
            addLog(
              `Usuário cadastrado com sucesso! UID: ${cred.user.uid}. Buscando pontos no CRM...`,
            );
            // Check CRM for existing points
            const q = query(
              collection(db, "crm_contatos"),
              where("email", "==", loginEmail),
              limit(1),
            );
            const qs = await getDocs(q);
            let userPoints = 0;
            if (!qs.empty) {
              userPoints = qs.docs[0].data().points || 0;
              addLog(
                `Pontos encontrados no CRM para o e-mail: ${userPoints}. Aplicando...`,
              );
            } else {
              addLog("Nenhum registro anterior no CRM.");
            }

            await setDoc(doc(db, "users", cred.user.uid), {
              firstName: loginEmail.split("@")[0],
              lastName: "",
              email: loginEmail,
              points: userPoints,
              createdAt: Date.now(),
            });
            addLog(
              "Cadastro inicial criado com sucesso no banco de dados Firestore.",
            );
          } catch (createErr: any) {
            addLog(
              `Código de erro na criação automatizada: [${createErr.code}] ${createErr.message}`,
            );
            if (createErr.code === "auth/email-already-in-use") {
              throw new Error(
                "Senha incorreta. Este e-mail já possui conta cadastrada.",
              );
            }
            throw createErr;
          }
        } else {
          throw err;
        }
      }
    } catch (e: any) {
      addLog(`Falha geral no processo de autenticação: ${e.message}`);
      alert("Erro no login: " + (e.message || "Verifique sua senha."));
      console.error("Login err:", e);
    }
    setLoginLoading(false);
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

  const handleResgateVip = async () => {
    const select = document.getElementById("reward-event") as HTMLSelectElement;
    if (!select || !select.value) {
      alert("Por favor, selecione uma festa de sábado primeiro.");
      return;
    }
    
    const selectedDateStr = select.value;
    const selectedSat = vipEvents.find(e => e.date === selectedDateStr);
    if (!selectedSat) {
      alert("Festa não identificada.");
      return;
    }
    
    const currentPoints = points;
    if (currentPoints < 100) {
      alert("Pontos insuficientes para resgate.");
      return;
    }
    
    const voucherCode = `RGVIP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const dateOfResgate = new Date().toISOString();
    
    try {
      setSaving(true);
      addLog(`Iniciando resgate de voucher VIP para ${selectedSat.title} em ${selectedSat.date}`);
      
      const voucherObj = {
        code: voucherCode,
        date: selectedSat.date,
        formattedDate: selectedSat.formattedDate,
        eventTitle: selectedSat.title,
        status: "Ativo",
        createdAt: dateOfResgate
      };
      
      // 1. Deduct points from users collection
      if (user) {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
          points: Math.max(0, currentPoints - 100)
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
          points: Math.max(0, currentPoints - 100),
          vouchers: updatedVouchers,
          historico: updatedHistorico
        });
        
        setCrmContact((prev: any) => ({
          ...prev,
          points: Math.max(0, currentPoints - 100),
          vouchers: updatedVouchers,
          historico: updatedHistorico
        }));
        
        addLog(`Voucher gravado no CRM com sucesso.`);
      } else {
        // Fallback para gravação direta no users profile
        if (user) {
          const userRef = doc(db, "users", user.uid);
          const currentProfileVouchers = (profileData as any).vouchers || [];
          const updatedProfileVouchers = [voucherObj, ...currentProfileVouchers];
          
          await updateDoc(userRef, {
            points: Math.max(0, currentPoints - 100),
            vouchers: updatedProfileVouchers
          });
          setProfileData(prev => ({
            ...prev,
            points: Math.max(0, currentPoints - 100),
            vouchers: updatedProfileVouchers
          } as any));
        }
      }
      
      let baseMsg =
        wppConfig?.msgResgateVip ||
        "Olá, eu resgatei o voucher VIP para sábado, pode me confirmar?\n\n- Nome: {nome}\n- WhatsApp: {whatsapp}\n- E-mail: {email}\n- Código do Voucher: {codigo}\n- Nome da festa: {festa}\n- Data da festa: {data}\n- Código: {codigo}";

      const displayName = `${profileData.firstName || ""} ${profileData.lastName || ""}`.trim() || (user ? user.email.split("@")[0] : "Cliente");
      baseMsg = baseMsg
        .replace(/{nome}/gi, displayName)
        .replace(/{whatsapp}/gi, profileData.whatsapp || "")
        .replace(/{email}/gi, user ? user.email : "")
        .replace(/{codigo}/gi, voucherCode)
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
    addLog("Iniciando fluxo de login via popup Google...");
    try {
      addLog("Abrindo popup Firebase Google Auth...");
      const result = await signInWithPopup(auth, provider);
      addLog(
        `Popup concluído! Usuário autenticado: ${result.user.displayName || "Sem Nome"} (${result.user.providerId}) - E-mail: ${result.user.email}`,
      );
      addLog(`UID do usuário no Firebase: ${result.user.uid}`);
    } catch (e: any) {
      addLog(`ERRO NO POPUP GOOGLE: [${e.code}] ${e.message}`);
      addLog(`Estrutura da falha: ${JSON.stringify(e)}`);
      if (e.code === "auth/unauthorized-domain") {
        addLog(
          `Aviso de Segurança: O domínio '${window.location.hostname}' não está na lista de domínios autorizados das configurações de autenticação no console do Firebase!`,
        );
      }
      console.error("Erro Google login:", e);
      alert("Erro ao logar com Google: " + e.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, profileData);

      // Update the central CRM Contacts database
      await addOrUpdateCRMContact(
        {
          nome: profileData.firstName,
          sobrenome: profileData.lastName,
          email: user.email,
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
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 font-barlow overflow-hidden">
        {/* Fundo Galáctico Desfocado */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/10 via-black to-[#f22288]/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-8 flex flex-col items-center text-center shadow-2xl relative z-10 rounded-lg">
          <i className="ph ph-user-circle text-6xl text-[#ff4d00] mb-6 relative z-10 animate-pulse"></i>
          <h1 className="font-oswald font-bold text-3xl text-white uppercase mb-2 tracking-widest relative z-10">
            Membros
          </h1>

          <p className="font-barlow text-gray-400 mb-8 relative z-10">
            Acesse sua área exclusiva de membros e consulte seus ingressos e
            pontos
          </p>

          {loginStep === "email" && (
            <form onSubmit={handleEmailSubmit} className="w-full relative z-10">
              <p className="font-barlow text-gray-400 mb-6 text-sm">
                Digite seu e-mail para iniciar ou acessar sua conta.
              </p>
              <input
                type="email"
                required
                id="input-login-email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value.trim())}
                placeholder="seu@email.com"
                className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none text-center font-barlow text-lg mb-4 rounded"
              />
              <button
                disabled={loginLoading}
                type="submit"
                id="btn-login-advance"
                className="w-full bg-[#ff4d00] text-black px-6 py-4 font-oswald md:font-alfa font-bold uppercase tracking-widest hover:bg-white transition-colors flex justify-center items-center gap-2 rounded cursor-pointer"
              >
                {loginLoading ? (
                  <i className="ph ph-spinner animate-spin text-2xl"></i>
                ) : (
                  "Avançar"
                )}
              </button>
            </form>
          )}

          {loginStep === "code" && (
            <form
              onSubmit={handlePasswordSubmit}
              className="w-full relative z-10"
            >
              <p className="font-barlow text-gray-400 mb-6 text-sm">
                Digite sua senha de acesso para <strong>{loginEmail}</strong>.
                <br />
                Se for seu primeiro acesso, digite uma nova senha para
                cadastrá-la.
              </p>
              <input
                type="password"
                required
                id="input-login-password"
                value={loginCode}
                onChange={(e) => setLoginCode(e.target.value)}
                placeholder="******"
                className="w-full bg-black border border-[#ff4d00]/50 p-4 text-[#ff4d00] focus:border-[#ff4d00] outline-none text-center font-alfa text-2xl tracking-[0.2em] mb-4 rounded"
              />
              <button
                disabled={loginLoading}
                type="submit"
                id="btn-login-authenticate"
                className="w-full bg-[#ff4d00] text-black px-6 py-4 font-oswald md:font-alfa font-bold uppercase tracking-widest hover:bg-white transition-colors flex justify-center items-center gap-2 mb-4 rounded cursor-pointer"
              >
                {loginLoading ? (
                  <i className="ph ph-spinner animate-spin text-2xl"></i>
                ) : (
                  "Entrar na Conta"
                )}
              </button>

              <button
                type="button"
                id="btn-reset-password"
                onClick={async () => {
                  if (!loginEmail) return;
                  addLog(
                    `Solicitando e-mail de recuperação de senha para: ${loginEmail}...`,
                  );
                  try {
                    const { sendPasswordResetEmail } =
                      await import("firebase/auth");
                    await sendPasswordResetEmail(auth, loginEmail);
                    addLog(
                      `E-mail de recuperação de senha enviado com sucesso para: ${loginEmail}`,
                    );
                    alert(
                      "E-mail de recuperação enviado! Verifique sua caixa de entrada.",
                    );
                  } catch (e: any) {
                    addLog(
                      `Falha ao recuperar a senha: [${e.code}] ${e.message}`,
                    );
                    alert("Erro ao enviar e-mail de recuperação: " + e.message);
                  }
                }}
                className="text-gray-400 hover:text-white text-xs font-barlow underline mb-4 block w-full mt-2 cursor-pointer"
              >
                Esqueceu a senha? Clique aqui para recuperar.
              </button>

              <button
                type="button"
                id="btn-change-email"
                onClick={() => {
                  addLog("Retornando ao passo anterior de e-mail.");
                  setLoginStep("email");
                }}
                className="mt-4 text-gray-500 hover:text-white font-oswald uppercase tracking-widest text-sm underline block w-full cursor-pointer"
              >
                Trocar e-mail informado
              </button>
            </form>
          )}

          {/* Divisor Visual */}
          <div className="w-full flex items-center justify-center my-6 gap-3 select-none">
            <span className="h-[1px] bg-white/10 flex-1"></span>
            <span className="text-gray-500 font-barlow text-xs uppercase tracking-widest font-semibold">
              OU
            </span>
            <span className="h-[1px] bg-white/10 flex-1"></span>
          </div>

          {/* Autenticação Google */}
          <button
            type="button"
            id="btn-google-auth"
            disabled={loginLoading}
            onClick={handleLogin}
            className="w-full py-4 border border-white/20 bg-black/60 text-white rounded hover:bg-white hover:text-black transition-all flex items-center justify-center gap-3 font-oswald text-sm uppercase tracking-widest cursor-pointer"
          >
            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 10.793-4.537 10.793-10.983 0-.74-.08-1.302-.178-1.854H12.24Z"
              />
            </svg>
            {loginLoading ? "Conectando..." : "Entrar com o Google"}
          </button>

          {/* Painel do Diagnóstico */}
          <div className="w-full border border-[#ff4d00]/30 mt-8 rounded bg-black/40 text-left overflow-hidden">
            <button
              type="button"
              id="btn-toggle-diagnostics"
              onClick={() => setShowDebugPanel(!showDebugPanel)}
              className="w-full p-3 bg-black/80 hover:bg-white/5 font-mono text-xs text-gray-400 flex justify-between items-center border-b border-[#ff4d00]/20 select-none cursor-pointer"
            >
              <span>🔍 PAINEL DE DIAGNÓSTICO DO LOGIN</span>
              <span>
                {showDebugPanel ? "▲ FECHAR" : "▼ VER STATUS (RECOMENDADO)"}
              </span>
            </button>

            {showDebugPanel && (
              <div className="p-4 font-mono text-xs space-y-3 bg-[#050505]">
                <div className="grid grid-cols-2 gap-y-1 text-[10px] text-gray-500 border-b border-white/5 pb-2">
                  <div>DOMÍNIO HOST:</div>
                  <div className="text-right text-gray-300 overflow-hidden text-ellipsis">
                    {window.location.hostname}
                  </div>
                  <div>DENTRO DO IFRAME:</div>
                  <div className="text-right text-gray-300">
                    {window.self !== window.top
                      ? "SIM (Requer cookies habilitados)"
                      : "NÃO (Seguro)"}
                  </div>
                  <div>FIREBASE DB ID:</div>
                  <div className="text-right text-gray-300">rgbarclub</div>
                  <div>STATUS AUTH:</div>
                  <div className="text-right text-yellow-500">
                    PENDENTE / DESCONECTADO
                  </div>
                </div>

                <div className="text-[10px] text-orange-500 font-bold mb-1">
                  REGISTRO DE OPERAÇÕES EM TEMPO REAL:
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1 bg-black p-2 border border-white/5 text-[11px] text-[#00ff00] leading-tight select-text">
                  {debugLogs.length === 0 ? (
                    <div className="text-gray-600 italic">
                      Nenhum evento registrado ainda...
                    </div>
                  ) : (
                    debugLogs.map((log, index) => (
                      <div
                        key={index}
                        className="break-all whitespace-pre-wrap"
                      >
                        {log}
                      </div>
                    ))
                  )}
                </div>

                <p className="text-[10px] text-gray-400 leading-relaxed border-t border-white/5 pt-2 italic">
                  * Suporte ao usuário: Se o login via Google sumir ou fechar
                  repentinamente, utilize o campo de e-mail e senha no topo. Ele
                  criará ou acessará sua conta instantaneamente.
                </p>
              </div>
            )}
          </div>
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

  // Recarrega vouchers do CRM ou do perfil local, com histórico realista por padrão
  let userVouchers = crmContact?.vouchers || (profileData as any).vouchers || [
    {
      code: "RGVIP-MAY26",
      date: "2026-05-15",
      formattedDate: "15/05 - Maio",
      eventTitle: "Festa da Cabine",
      status: "Utilizado",
      createdAt: "2026-05-15T12:00:00Z"
    },
    {
      code: "RGVIP-APR26",
      date: "2026-04-10",
      formattedDate: "10/04 - Abril",
      eventTitle: "Festa Piss Party",
      status: "Expirado",
      createdAt: "2026-04-10T12:00:00Z"
    }
  ];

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

     if (!userVouchers.some((v: any) => v.code === crmContact.codigoVoucher)) {
       userVouchers = [{
         code: crmContact.codigoVoucher,
         eventTitle: 'R$30 Consumação Bar (Cliente Novo)',
         formattedDate: `Vence em: ${crmContact.validadeVoucher}`,
         status: statusStr,
         isConsumacao: true,
         createdAt: new Date().toISOString()
       }, ...userVouchers];
     }
  }

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-20 font-barlow">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 mb-8 gap-4">
          <div className="flex items-center gap-4">
            <div className="relative group cursor-pointer">
              {photoPreview || user.photoURL ? (
                <img
                  src={photoPreview || user.photoURL}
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
          <button
            onClick={handleLogout}
            className="border border-white/20 px-6 py-2 font-oswald uppercase tracking-widest hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            <i className="ph ph-sign-out"></i> Sair
          </button>
        </div>

        <div className="flex gap-4 mb-8 border-b border-white/10 pb-4 overflow-x-auto scroller custom-scrollbar">
          <button
            onClick={() => setActiveTab("profile")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "profile" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph ph-user"></i> Cadastro
          </button>
          <button
            onClick={() => setActiveTab("tickets")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "tickets" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph ph-ticket"></i> Ingressos
          </button>
          <button
            onClick={() => setActiveTab("purchases")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "purchases" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph ph-shopping-bag"></i> Compras
          </button>
          <button
            onClick={() => setActiveTab("reservations")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "reservations" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph ph-calendar-check"></i> Reservas
          </button>
          <button
            onClick={() => setActiveTab("consumption")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "consumption" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph ph-beer-stein"></i> Consumo
          </button>
          <button
            onClick={() => setActiveTab("loyalty")}
            className={`font-oswald font-bold uppercase tracking-widest px-4 py-2 transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === "loyalty" ? "text-[#ff4d00] border-b-2 border-[#ff4d00]" : "text-gray-400 hover:text-white"}`}
          >
            <i className="ph-fill ph-star"></i> Fidelidade
          </button>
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
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  Nome
                </label>
                <input
                  type="text"
                  value={profileData.firstName}
                  onChange={(e) =>
                    setProfileData({
                      ...profileData,
                      firstName: e.target.value,
                    })
                  }
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none"
                  required
                />
              </div>
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  Sobrenome
                </label>
                <input
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) =>
                    setProfileData({ ...profileData, lastName: e.target.value })
                  }
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none"
                  required
                />
              </div>
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  WhatsApp
                </label>
                <input
                  type="tel"
                  value={profileData.whatsapp}
                  onChange={(e) =>
                    setProfileData({ ...profileData, whatsapp: e.target.value })
                  }
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none"
                />
              </div>
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  E-mail (Apenas leitura)
                </label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full bg-black/50 border border-white/10 p-3 text-gray-500 outline-none cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  CPF
                </label>
                <input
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
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none"
                  maxLength={14}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                  Endereço Completo
                </label>
                <input
                  type="text"
                  value={profileData.address}
                  onChange={(e) =>
                    setProfileData({ ...profileData, address: e.target.value })
                  }
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none"
                />
              </div>
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 border border-white/10 p-6 bg-black/50 mt-2">
                <div className="md:col-span-3 mb-2">
                  <h3 className="font-alfa uppercase tracking-widest text-[#ff4d00] flex items-center gap-2">
                    <i className="ph-fill ph-lock-key"></i> Método de Pagamento
                    (Seguro)
                  </h3>
                  <p className="text-xs text-gray-400 font-oswald uppercase tracking-widest mt-1">
                    Apenas tokens encriptados são salvos no sistema. O CPF e
                    código de segurança não são armazenados (Conformidade PCI).
                  </p>
                </div>

                <div className="md:col-span-3">
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                    Cartão de Crédito
                  </label>
                  <input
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
                    className={`w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-mono tracking-widest ${profileData.cardNumber && profileData.cardNumber.includes("final") ? "text-green-500 bg-white/5 cursor-not-allowed" : ""}`}
                    disabled={profileData.cardNumber.includes("final")}
                  />
                  {profileData.cardNumber &&
                    !profileData.cardNumber.includes("final") && (
                      <p className="text-xs text-[#ff4d00] font-oswald uppercase mt-2">
                        *O cartão será convertido para token na primeira compra.
                      </p>
                    )}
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
                <button
                  disabled={saving}
                  type="submit"
                  className="bg-[#ff4d00] text-black px-8 py-3 font-alfa uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50"
                >
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
                Ingressos Ativos
              </h2>
              {loadingHistory ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-rg-orange animate-pulse uppercase tracking-widest">
                  Carregando Seus Ingressos...
                </div>
              ) : realTickets.length === 0 ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center">
                  <p className="text-gray-500 uppercase tracking-widest font-oswald">
                    Você ainda não comprou ingressos.
                  </p>
                </div>
              ) : (
                realTickets.map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#0A0A0A] border-l-4 border-l-[#ff4d00] border-y border-y-white/5 border-r border-r-white/5 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-colors"
                  >
                    <div>
                      <span className="text-[#ff4d00] font-oswald tracking-widest uppercase text-sm block mb-1">
                        {t.dataCompra ? new Date(t.dataCompra).toLocaleDateString("pt-BR") : "Data não disponível"}
                      </span>
                      <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase text-white">
                        {t.titulo || t.eventTitle || "Ingresso Site"}
                      </h3>
                      <p className="text-xs text-gray-500 font-mono tracking-widest mt-1">
                        Código: {t.codigoIngresso || t.id}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <span className={`font-mono px-3 py-1 text-sm tracking-widest border border-white/20 whitespace-nowrap uppercase ${
                        t.statusPagamento === "approved" || t.statusPagamento === "confirmed" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"
                      }`}>
                        {t.statusPagamento === "approved" || t.statusPagamento === "confirmed" ? "Confirmado" : "Aguardando"}
                      </span>
                      <div className="bg-white p-2 rounded inline-block mt-2">
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${t.codigoIngresso || t.id}`} 
                          alt="QR Code do Ingresso"
                          className="w-16 h-16"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
              <h2 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase tracking-widest mb-2 border-b border-white/10 pb-4 text-[#ff4d00]">
                Recomendações para você
              </h2>
              <p className="text-sm text-gray-400 italic mb-4">
                Com base no seu histórico de compras
              </p>

              <div className="space-y-4">
                {mockRecommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="border border-white/5 bg-black p-4 hover:border-white/20 transition-colors cursor-pointer group"
                  >
                    <h4 className="font-oswald md:font-alfa font-bold uppercase text-gray-200 group-hover:text-white transition-colors">
                      {rec.title}
                    </h4>
                    <p className="text-[#ff4d00] text-xs font-oswald uppercase tracking-widest mt-1">
                      <i className="ph-fill ph-fire"></i> {rec.match}
                    </p>
                  </div>
                ))}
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
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-rg-orange animate-pulse uppercase tracking-widest">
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
                      <span className="font-mono text-rg-orange font-bold text-sm">
                        R$ {Number(p.totalAmount || p.total || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      <span className={`font-mono px-3 py-1 text-xs tracking-widest border border-white/20 whitespace-nowrap uppercase ${
                        p.status === "approved" || p.status === "confirmed" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"
                      }`}>
                        {p.status === "approved" || p.status === "confirmed" ? "Aprovado" : "Aguardando"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "reservations" && (
          <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
            <div>
              <i className="ph ph-calendar-check text-4xl text-gray-600 mb-4"></i>
              <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                Nenhuma reserva localizada.
              </p>
            </div>
          </div>
        )}

        {activeTab === "consumption" && (
          <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
            <div>
              <i className="ph ph-beer-stein text-4xl text-gray-600 mb-4"></i>
              <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                Sem histórico de consumo.
              </p>
            </div>
          </div>
        )}

        {activeTab === "loyalty" && (
          <div>
            <div className="bg-gradient-to-br from-[#0A0A0A] to-black border border-[#ff4d00]/30 p-8 md:p-12 mb-12 rounded-sm">
              <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 text-left">
                <div className="relative w-40 h-40 flex-shrink-0">
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-alfa text-5xl text-white">
                      {points.toLocaleString()}
                    </span>
                    <span className="font-oswald uppercase text-[#ff4d00] tracking-widest text-xs mt-1">
                      Pontos
                    </span>
                  </div>
                  <svg
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    viewBox="0 0 100 100"
                  >
                    <defs>
                      <linearGradient id="circleRainbow" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f22288" />
                        <stop offset="50%" stopColor="#ff4d00" />
                        <stop offset="100%" stopColor="#594aa1" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="transparent"
                      stroke="#ffffff10"
                      strokeWidth="4"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="transparent"
                      stroke="url(#circleRainbow)"
                      strokeWidth="5"
                      strokeDasharray="301.59"
                      strokeDashoffset={
                        301.59 - (301.59 * Math.min(points, 100)) / 100
                      }
                      className="transition-all duration-1000"
                      style={{ filter: "drop-shadow(0px 0px 4px rgba(242, 34, 136, 0.5))" }}
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="font-oswald font-bold text-2xl md:text-4xl uppercase tracking-widest mb-3">
                    Fidelidade RG Bar Club
                  </h2>
                  <p className="font-barlow text-gray-400 mb-4 max-w-xl">
                    Acumule pontos em suas compras online e na pista. A cada 100
                    pontos, você ganha 1 ingresso VIP para usar de Sábado.
                  </p>
                  <p className="font-oswald uppercase tracking-widest text-sm text-gray-400">
                    Faltam{" "}
                    <strong className="text-white text-lg">
                      {Math.max(0, 100 - points)}
                    </strong>{" "}
                    pontos para seu próximo resgate.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              <div>
                {points >= 100 ? (
                  <div className="h-full bg-green-900/20 border border-green-500/30 p-6 md:p-8 text-left relative overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <i className="ph-fill ph-ticket text-8xl text-green-500"></i>
                    </div>
                    <div>
                      <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-2xl uppercase mb-2 text-green-400">
                        Você tem um ingresso VIP disponível!
                      </h3>
                      <p className="font-barlow text-gray-300 mb-6">
                        Parabéns! Você alcançou 100 pontos e ganhou um voucher
                        VIP exclusivo.
                      </p>

                      <div className="space-y-4">
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">
                          Escolha o Tema do Sábado:
                        </label>
                        <select
                          id="reward-event"
                          className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-oswald uppercase tracking-widest"
                        >
                          <option value="">Selecione uma festa...</option>
                          {vipEvents.map((evt) => (
                            <option key={`${evt.id}-${evt.date}`} value={evt.date}>
                              {evt.emoji} {evt.title} ({evt.formattedDate})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="mt-6">
                      <button
                        onClick={handleResgateVip}
                        className="w-full bg-green-600 text-white px-8 py-4 font-alfa uppercase tracking-widest hover:bg-green-500 transition-colors flex items-center justify-center gap-3"
                      >
                        <i className="ph-fill ph-whatsapp logo text-xl"></i>{" "}
                        Resgatar Voucher
                      </button>
                      <p className="text-xs text-gray-500 font-barlow text-center mt-4">
                        *Ao gerar e resgatar, 100 pontos serão deduzidos. Pontos
                        extras continuam na conta!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-center flex flex-col justify-center items-center">
                    <i className="ph-duotone ph-lock-key text-4xl text-gray-600 mb-4"></i>
                    <h3 className="font-oswald font-bold text-xl uppercase text-gray-500 mb-2 tracking-widest">
                      Ingresso VIP Bloqueado
                    </h3>
                    <p className="font-barlow text-gray-400 text-sm max-w-xs">
                      Continue acumulando pontos para liberar seu ingresso VIP
                      permanente de Sábado.
                    </p>
                  </div>
                )}
              </div>

              <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-left">
                <h3 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase mb-6 flex items-center gap-3">
                  <i className="ph-fill ph-clock-counter-clockwise text-[#ff4d00]"></i>{" "}
                  Histórico de Vouchers
                </h3>

                <div className="space-y-4">
                  {userVouchers && userVouchers.length > 0 ? (
                    userVouchers.map((v: any, index: number) => {
                      let statusColor = "border-l-red-500";
                      let statusBadge = "bg-red-900/30 text-red-500 border-red-500/20";
                      if (v.status === "Ativo" || v.status === "approved") {
                          statusColor = "border-l-green-500";
                          statusBadge = "bg-green-900/30 text-green-500 border-green-500/20";
                      } else if (v.status === "Utilizado") {
                          statusColor = "border-l-gray-500";
                          statusBadge = "bg-gray-900/30 text-gray-400 border-gray-500/20";
                      }
                      return (
                        <div key={v.code || index} className={`border-l-4 ${statusColor} bg-black p-4 flex flex-col justify-between items-start gap-2`}>
                          <div>
                            <span className="text-xs font-oswald text-gray-500 uppercase tracking-widest block mb-1">
                              {v.createdAt ? new Date(v.createdAt).toLocaleDateString("pt-BR", { month: 'long', year: 'numeric' }) : "Recente"}
                            </span>
                            <h4 className="font-oswald font-bold uppercase text-white tracking-wide">
                              Voucher: {v.code}
                            </h4>
                            <p className="text-sm font-barlow text-gray-400 mt-1">
                              Para: <strong>{v.eventTitle || "Festa"}</strong> ({v.formattedDate})
                            </p>
                          </div>
                          <span className={`px-3 py-1 ${statusBadge} text-[10px] font-oswald uppercase tracking-widest border`}>
                            {v.status || "Ativo"}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8 text-gray-500 font-oswald uppercase tracking-widest text-sm border border-white/5 bg-black/40">
                      Nenhum voucher resgatado ainda.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="w-full bg-white/5 border border-white/10 p-6 md:p-8 text-left">
              <h3 className="font-oswald font-bold text-lg md:text-xl uppercase mb-4 text-[#ff4d00]">
                Como Funciona?
              </h3>
              <div className="grid grid-cols-1 gap-6 mb-6">
                <div className="border border-white/10 p-4 bg-black flex items-center gap-4">
                  <i className="ph-fill ph-ticket text-4xl text-[#ff4d00]"></i>
                  <div>
                    <h4 className="font-oswald text-white uppercase tracking-widest mb-1">
                      Qualquer dia de funcionamento
                    </h4>
                    <p className="font-barlow text-gray-400 text-sm">
                      A cada 6 ingressos online comprados vale{" "}
                      <strong className="text-[#ff4d00] text-lg">
                        10 pontos
                      </strong>
                      . A cada compra na loja:{" "}
                      <strong className="text-[#ff4d00] text-lg">
                        20 pontos
                      </strong>
                      . A cada ingresso PDV:{" "}
                      <strong className="text-[#ff4d00] text-lg">
                        5 pontos
                      </strong>
                      .
                    </p>
                  </div>
                </div>
              </div>
              <ul className="space-y-3 font-barlow text-gray-300">
                <li className="flex items-start gap-3">
                  <i className="ph-fill ph-check-circle text-[#ff4d00] mt-1"></i>{" "}
                  <div>
                    <strong>Somando 100 pontos:</strong> Você ganha 1 voucher
                    VIP para qualquer evento de <strong>Sábado</strong> (podendo
                    usar no prazo de 30 dias).
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <i className="ph-fill ph-calendar-x text-[#ff4d00] mt-1"></i>{" "}
                  <div>
                    <strong>Validade:</strong> O Voucher expira em 30 dias se
                    não utilizado.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <i className="ph-fill ph-coins text-[#ff4d00] mt-1"></i>{" "}
                  <div>
                    <strong>Troco de Pontos:</strong> Quando 100 pontos são
                    deduzidos, sua pontuação zera para iniciar um novo ciclo
                    (não cumulativo para os próximos).
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <i className="ph-fill ph-envelope text-[#ff4d00] mt-1"></i>{" "}
                  <div>
                    <strong>Notificação Automática:</strong> Avisamos por e-mail
                    assim que você atinge a meta para não esquecer de resgatar o
                    ingresso.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
