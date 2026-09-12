import { db } from '../lib/firebase';
import { collection, query, getDocs, doc, setDoc, updateDoc, addDoc, serverTimestamp, where, limit } from 'firebase/firestore';
import { isBlockedEmail } from './formValidation';

export interface CRMContact {
  id?: string;
  createdAt?: any;
  updatedAt?: any;
  nome: string;
  sobrenome?: string;
  whatsapp?: string;
  email?: string;
  documento?: string; // CPF or Passaporte
  instagram?: string;
  comoNosConheceu?: string;
  tags: string[];
  canais: string[];
  valorTotalGasto: number;
  historico: { date: string; description: string; canal?: string }[];
  status: string;
  assuntoWhatsApp?: string;
  codigoVoucher?: string;
  validadeVoucher?: string;
  eventoNome?: string;
  eventoData?: string;
  produtoComprado?: string;
  dataAgendamento?: string;
  tipoAgendamento?: string;
  [key: string]: any;
}

// Normalized search fields
const normalize = (str: string | undefined) => {
  if (!str) return '';
  return str.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
};

// Standardization logic for Name and Surname
export function standardizeNameAndSurname(fullName: string | undefined): { nome: string; sobrenome: string } {
  if (!fullName) return { nome: '', sobrenome: '' };
  
  const cleaned = fullName.replace(/[^a-zA-Z\u00C0-\u00FF\s]/g, '');
  const trimmed = cleaned.trim().replace(/\s+/g, ' ');
  
  const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
  
  const words = trimmed.split(' ');
  const filteredWords = words
    .map(w => w.toLowerCase())
    .filter(w => !connectors.has(w))
    .map(w => {
      if (w.length === 0) return '';
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .filter(Boolean);
    
  if (filteredWords.length === 0) {
    return { nome: '', sobrenome: '' };
  }
  
  let nome = filteredWords[0] || '';
  let sobrenome = filteredWords.slice(1).join(' ') || '';
  
  if (nome.length > 15) nome = nome.substring(0, 15);
  if (sobrenome.length > 15) sobrenome = sobrenome.substring(0, 15);
  
  return { nome, sobrenome };
}

// Standardization logic for Phone / WhatsApp
export function standardizeWhatsApp(phone: string | undefined): string {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  if (!cleaned) return '';
  
  if ((cleaned.length === 10 || cleaned.length === 11) && !cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  return cleaned;
}

// Standardization logic for Email
export function standardizeEmail(email: string | undefined): string {
  if (!email) return '';
  return email.trim().toLowerCase();
}

// Validate basic email structure
export function isBasicEmailValid(email: string | undefined): boolean {
  if (!email) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Helper to fully standardize a CRM Contact state
export function standardizeContactData(contact: Partial<CRMContact>): Partial<CRMContact> {
  let nomeCompleto = '';
  if (contact.nome) {
    nomeCompleto += contact.nome;
  }
  if (contact.sobrenome) {
    nomeCompleto += ' ' + contact.sobrenome;
  }
  
  const { nome, sobrenome } = standardizeNameAndSurname(nomeCompleto || contact.nome);
  const whatsapp = standardizeWhatsApp(contact.whatsapp);
  const email = standardizeEmail(contact.email);
  const documento = contact.documento ? contact.documento.trim().replace(/\D/g, '') : '';
  
  return {
    ...contact,
    nome,
    sobrenome,
    whatsapp,
    email,
    documento
  };
}

export const findContactDuplicate = async (contact: Partial<CRMContact>): Promise<CRMContact | null> => {
  try {
    const q = query(collection(db, 'crm_contatos'));
    const snapshot = await getDocs(q);
    const allContacts = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CRMContact));

    const w1 = normalize(contact.whatsapp);
    const e1 = normalize(contact.email);
    const d1 = normalize(contact.documento);
    const n1 = normalize(contact.nome);
    const s1 = normalize(contact.sobrenome);
    
    for (const c of allContacts) {
      const w2 = normalize(c.whatsapp);
      const e2 = normalize(c.email);
      const d2 = normalize(c.documento);
      const n2 = normalize(c.nome);
      const s2 = normalize(c.sobrenome);

      // Check WhatsApp
      if (w1 && w2 && w1 === w2) return c;
      // Check E-mail
      if (e1 && e2 && e1 === e2) return c;
      // Check CPF/Passaporte
      if (d1 && d2 && d1 === d2) return c;
      // Check Name + WhatsApp
      if (n1 && w1 && n1 === n2 && w1 === w2) return c;
      // Check E-mail + Documento
      if (e1 && d1 && e1 === e2 && d1 === d2) return c;
      // Check Name + Surname (when no doc)
      if (n1 && s1 && n2 && s2 && n1 === n2 && s1 === s2 && !d1 && !d2) return c;
    }
  } catch(e) {
    console.error("Error finding duplicate", e);
  }
  return null;
};

export function isAndersonCredential(email?: string, phone?: string): boolean {
  if (email && email.trim().toLowerCase() === 'andergomes.sp@gmail.com') {
    return true;
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.includes('11983353793') || digits.includes('983353793')) {
      return true;
    }
  }
  return false;
}

export const addOrUpdateCRMContact = async (data: Partial<CRMContact>, originCanal: string, historyDesc: string, addValue: number = 0) => {
    try {
        // Strip Anderson's staff credentials if passed
        if (data.email && data.email.trim().toLowerCase() === 'andergomes.sp@gmail.com') {
          data.email = '';
        }
        if (data.whatsapp && (data.whatsapp.replace(/\D/g, '').includes('11983353793') || data.whatsapp.replace(/\D/g, '').includes('983353793'))) {
          data.whatsapp = '';
        }

        if (data.email && isBlockedEmail(data.email)) {
          console.warn('[CRM BLOCKED] Tentativa de cadastro com e-mail bloqueado/inválido ignorada:', data.email);
          return null;
        }

        // Standardize Name, Sobrenome, WhatsApp, Email, Documento
        const standardized = standardizeContactData(data);
        data.nome = standardized.nome;
        data.sobrenome = standardized.sobrenome;
        data.whatsapp = standardized.whatsapp;
        data.email = standardized.email;
        data.documento = standardized.documento;

        const existing = await findContactDuplicate(data);
        const agora = new Date().toISOString();
        
        const historicoEntry = {
            date: agora,
            description: historyDesc,
            canal: originCanal
        };

        // Compute implicit tags based on current data
        let implicit: string[] = [];
        const originUpper = originCanal.toUpperCase();
        
        let targetCanal = originCanal;
        if (originUpper === 'WHATSAPP') {
          implicit.push('WHATSAPP');
          implicit.push('ZAP');
          targetCanal = 'WhatsApp';
        } else if (originUpper === 'VOUCHER') {
          implicit.push('NEW');
          targetCanal = 'Voucher';
        } else if (originUpper === 'INGRESSOS' || originUpper === 'INGRESSO') {
          implicit.push('SITE');
          targetCanal = 'Ingresso';
        } else if (originUpper === 'PDV' || originUpper === 'BALCÃO' || originUpper === 'BALCAO') {
          implicit.push('BALCÃO');
          targetCanal = 'Balcão (pdv)';
        } else if (originUpper === 'LOCAÇÃO' || originUpper === 'LOCACAO') {
          implicit.push('LOCAÇÃO');
          implicit.push('SITE');
          implicit.push('LOC');
          targetCanal = 'Locação';
        } else if (originUpper === 'LOJA') {
          implicit.push('SITE');
          implicit.push('LOJA');
          targetCanal = 'Loja';
        } else if (originUpper === 'BARBEARIA') {
          implicit.push('SITE');
          implicit.push('BARBER');
          targetCanal = 'Barbearia';
        } else if (originUpper === 'MASSAGEM') {
          implicit.push('SITE');
          implicit.push('MASS');
          targetCanal = 'Massagem';
        } else if (originUpper === 'TOYS') {
          implicit.push('TOYS');
          targetCanal = 'Toys';
        }

        const ev = (data.eventoNome || '').trim().toUpperCase();
        if (ev) {
          implicit.push(ev); // Add exact event name as tag
          if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('FEET')) implicit.push('FRQ');
          else if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT')) implicit.push('FIST');
          else if (ev.includes('BLIND CONTROL') || ev.includes('HARD PLAY')) implicit.push('BDSM');
          else if (ev.includes('ALL LEATHER') || ev.includes('THE HUNTERS')) implicit.push('LEATHER');
          else if (ev.includes('TRUCK BEERS') || ev.includes('TRUCK & BEER')) implicit.push('BEAR');
          else if (ev.includes('PISS PARTY')) implicit.push('PISS');
          else if (ev.includes('PIG RUSH')) implicit.push('PIG');
          else if (ev.includes('SCAT RAW')) implicit.push('SCAT');
          else implicit.push('FRQ');
        }

        // Sanitize tag list while preserving custom event names, LOCAÇÃO, WHATSAPP, etc.
        const sanitizeTagList = (tgList: string[]) => {
          return tgList
            .map(t => t.trim().toUpperCase())
            .filter(t => t.length > 0 && t !== 'ATIVO' && t !== 'INATIVO');
        };

        // Any explicitly passed tag
        let explicitlyPassed = (data.tags || []).map(t => String(t).toUpperCase());
        if (explicitlyPassed.includes('NOVO') || explicitlyPassed.includes('VOUCHER CLIENTE NOVO')) explicitlyPassed.push('NEW');
        if (explicitlyPassed.includes('CLIENTE') || explicitlyPassed.includes('MEMBRO')) explicitlyPassed.push('MEMBROS');
        if (explicitlyPassed.includes('BACKUP')) explicitlyPassed.push('BKP');

        const cleanedExplicitTags = sanitizeTagList(explicitlyPassed);
        const cleanedImplicit = sanitizeTagList(implicit);

        // Status rule validation
        // ATIVO se tem WhatsApp ou Email AND (Nome e Sobrenome). But user said: "com nome, sobrenome, whatsapp e email (podendo ser só whatsapp ou só email)"
        // Let's implement function to get status. We recalculate it.
        const determineStatus = (currentData: any) => {
           if (currentData.status === 'BLOCK') return 'BLOCK';
           if (currentData.status === 'OPTOUT' || currentData.status === 'DESCADASTRADO') return 'OPTOUT';
           const hasRequired = !!(currentData.nome && currentData.sobrenome && (currentData.whatsapp || currentData.email));
           
           // Inactivity 6 months? We will just keep it Ativo right now, and a cron can switch to Inativo. Let's just set to 'Ativo' or 'Inativo' based on missing data.
           // Because we are updating this contact NOW, the activity is recent!
           if (!hasRequired) return 'INATIVO';
           return 'ATIVO';
        };

        if (existing) {
          // Update
          const newCanais = Array.from(new Set([...(existing.canais || []), targetCanal]));
          const combinedTags = Array.from(new Set([...(existing.tags || []), ...cleanedExplicitTags, ...cleanedImplicit]))
            .map(t => t.toUpperCase())
            .filter(t => allowTags.includes(t));
            
          const newTotal = (existing.valorTotalGasto || 0) + addValue;
          
          let proposedStatus = existing.status || 'ATIVO';
          if (proposedStatus === 'Ativo') proposedStatus = 'ATIVO';

          const updates: any = {
              updatedAt: serverTimestamp(),
              canais: newCanais.filter(ch => ch !== 'Planilha'),
              tags: combinedTags,
              valorTotalGasto: newTotal,
              historico: [historicoEntry, ...(existing.historico || [])]
          };

          // Merge fields if empty in existing
          if (data.nome && !existing.nome) updates.nome = data.nome;
          if (data.sobrenome && !existing.sobrenome) updates.sobrenome = data.sobrenome;
          if (data.whatsapp && !existing.whatsapp) updates.whatsapp = data.whatsapp;
          if (data.email && !existing.email) updates.email = data.email;
          if (data.documento && !existing.documento) updates.documento = data.documento;

          if (data.codigoVoucher) {
              updates.codigoVoucher = data.codigoVoucher;
              updates.validadeVoucher = data.validadeVoucher || '';
              updates.voucherStatus = data.voucherStatus || 'Ativo';
          }

          if (data.dataAgendamento !== undefined) updates.dataAgendamento = data.dataAgendamento;
          if (data.horaAgendamento !== undefined) updates.horaAgendamento = data.horaAgendamento;
          if (data.tipoAgendamento !== undefined) updates.tipoAgendamento = data.tipoAgendamento;
          if (data.concluido !== undefined) updates.concluido = data.concluido;
          if (data.profissional !== undefined) updates.profissional = data.profissional;
          if (data.comissao !== undefined) updates.comissao = data.comissao;
          if (data.valorNumerico !== undefined) updates.valorNumerico = data.valorNumerico;

          const testObj = { ...existing, ...updates };
          updates.status = determineStatus(testObj);

          await updateDoc(doc(db, 'crm_contatos', existing.id!), updates);
          return { ...testObj, status: updates.status };
        } else {
          // Insert
          const combinedTags = Array.from(new Set([...cleanedExplicitTags, ...cleanedImplicit]))
            .map(t => t.toUpperCase())
            .filter(t => allowTags.includes(t));

          const testObj = {
              nome: data.nome || '',
              sobrenome: data.sobrenome || '',
              whatsapp: data.whatsapp || '',
              email: data.email || ''
          };

          let proposedStatus = determineStatus(testObj);

          const newContact = {
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              nome: data.nome || '',
              sobrenome: data.sobrenome || '',
              whatsapp: data.whatsapp || '',
              email: data.email || '',
              documento: data.documento || '',
              tags: combinedTags,
              canais: [targetCanal],
              valorTotalGasto: addValue,
              historico: [historicoEntry],
              status: proposedStatus,
              codigoVoucher: data.codigoVoucher || '',
              validadeVoucher: data.validadeVoucher || '',
              voucherStatus: data.codigoVoucher ? (data.voucherStatus || 'Ativo') : '',
              dataAgendamento: data.dataAgendamento || '',
              horaAgendamento: data.horaAgendamento || '',
              tipoAgendamento: data.tipoAgendamento || '',
              concluido: data.concluido !== undefined ? data.concluido : false,
              profissional: data.profissional || '',
              comissao: data.comissao !== undefined ? data.comissao : 0,
              valorNumerico: data.valorNumerico !== undefined ? data.valorNumerico : 0
          };
          const docRef = await addDoc(collection(db, 'crm_contatos'), newContact);
          return { id: docRef.id, ...newContact };
        }
    } catch(e) {
        console.error("Error adding/update CRM contact", e);
        return null;
    }
};

export const calculateAndSyncPoints = async (
  emailStr: string | undefined, 
  whatsappStr: string | undefined, 
  nameStr: string | undefined
): Promise<number> => {
  if (!emailStr && !whatsappStr && !nameStr) {
    return 0;
  }

  try {
    let emailLower = emailStr?.toLowerCase().trim() || "";
    const wpClean = whatsappStr?.replace(/\D/g, "") || "";
    const nameNorm = nameStr?.toLowerCase().trim() || "";

    // If email is missing, resolve it from crm_contatos first
    if (!emailLower) {
      let resolvedContact: any = null;
      if (wpClean) {
        const qCrm = query(collection(db, "crm_contatos"), where("whatsapp", "==", wpClean), limit(1));
        const snapCrm = await getDocs(qCrm);
        if (!snapCrm.empty) {
          resolvedContact = snapCrm.docs[0].data();
        }
      }
      if (!resolvedContact && nameNorm) {
        const qCrm = query(collection(db, "crm_contatos"));
        const snapCrm = await getDocs(qCrm);
        const fbDoc = snapCrm.docs.find(d => {
          const dData = d.data();
          const dName = `${dData.nome || ""} ${dData.sobrenome || ""}`.toLowerCase().trim();
          return dName === nameNorm || (dData.nome || "").toLowerCase().trim() === nameNorm;
        });
        if (fbDoc) {
          resolvedContact = fbDoc.data();
        }
      }
      if (resolvedContact && resolvedContact.email) {
        emailLower = resolvedContact.email.toLowerCase().trim();
      }
    }

    // 1. Fetch online tickets from "compras"
    let ticketsList: any[] = [];
    if (emailLower) {
      const qTickets = query(collection(db, "compras"), where("email", "==", emailLower));
      const snapTickets = await getDocs(qTickets);
      ticketsList = snapTickets.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // 2. Fetch products from "orders_store"
    let productsList: any[] = [];
    if (emailLower) {
      const qProducts = query(collection(db, "orders_store"), where("customerDetails.email", "==", emailLower));
      const snapProducts = await getDocs(qProducts);
      productsList = snapProducts.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // 3. Fetch comandas from "comandas" with status == "paga"
    let comandasList: any[] = [];
    const qComm = query(collection(db, "comandas"), where("status", "==", "paga"));
    const snapComm = await getDocs(qComm);
    comandasList = snapComm.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter((c: any) => {
      const cEmail = c.clienteEmail?.toLowerCase().trim() || "";
      const cWp = c.clienteWhatsapp?.replace(/\D/g, "") || "";
      const cName = c.clienteNome?.toLowerCase().trim() || "";
      
      if (emailLower && cEmail === emailLower) return true;
      if (wpClean && cWp === wpClean) return true;
      if (nameNorm && cName === nameNorm) return true;
      return false;
    });

    // Fetch promotions
    const snapPromos = await getDocs(query(collection(db, "promocoes"), where("status", "==", "Ativa")));
    const promocoes = snapPromos.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

    const junteEGanhe = promocoes.find(p => p.tipo === 'Pontos');
    const vipSemanal = promocoes.find(p => p.tipo === 'Recorrencia');

    let crmDoc: any = null;
    let finalVouchers: any[] = [];
    
    if (emailLower) {
      const qCrm = query(collection(db, "crm_contatos"), where("email", "==", emailLower), limit(1));
      const snapCrm = await getDocs(qCrm);
      if (!snapCrm.empty) {
        crmDoc = snapCrm.docs[0];
        finalVouchers = crmDoc.data().vouchers || [];
      }
    }
    if (!crmDoc && wpClean) {
      const qCrm = query(collection(db, "crm_contatos"), where("whatsapp", "==", wpClean), limit(1));
      const snapCrm = await getDocs(qCrm);
      if (!snapCrm.empty) {
        crmDoc = snapCrm.docs[0];
        finalVouchers = crmDoc.data().vouchers || [];
      }
    }

    // 4. Calculate earned points:
    let earnedPoints = 0;
    
    if (junteEGanhe && junteEGanhe.regras) {
       const regras = junteEGanhe.regras;
       const approvedTickets = ticketsList.filter(t => t.statusPagamento === "approved" || t.statusPagamento === "confirmed" || t.statusPagamento === "aprovado");
       earnedPoints += approvedTickets.length * (regras.pontosAntecipado || 0);

       const approvedProducts = productsList.filter(p => p.status === "approved" || p.status === "confirmed" || p.status === "success");
       // For products, rule says "por compras na loja". Assuming points per order or points per money spent? 
       // The prompt says "Quantos pontos ganha por compras na loja. (Padrão = 1)". If 1, let's treat it as per order or money? Let's treat it as per R$ if specified, or per order. 
       // We'll treat it as per R$ spent.
       const totalLoja = approvedProducts.reduce((acc, p) => acc + Number(p.totalAmount || p.total || 0), 0);
       earnedPoints += totalLoja * (regras.pontosLoja || 0);

       const pdvComandas = comandasList.filter(c => c.ingresso?.tipo !== "site");
       
       for (const c of pdvComandas) {
          const ingressoSub = c.ingresso?.subTipo?.toLowerCase() || '';
          if (ingressoSub.includes('vip') || ingressoSub.includes('cortesia')) {
             earnedPoints += (regras.pontosVip || 0);
          } else if (ingressoSub.includes('promo')) {
             earnedPoints += (regras.pontosPromo || 0);
          } else {
             earnedPoints += (regras.pontosBalcao || 0);
          }
          
          const barTotal = c.itens?.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0) || 0;
          earnedPoints += barTotal * (regras.pontosBar || 0);
       }
    }

    // 5. Subtract redeemed vouchers
    let redeemedPoints = 0;
    if (junteEGanhe && junteEGanhe.regras) {
       const redeemedVouchersCount = finalVouchers.filter((v: any) => v.promoId === junteEGanhe.id || v.code?.startsWith("RGVIP")).length;
       redeemedPoints = redeemedVouchersCount * (junteEGanhe.regras.pontosResgate || 100);
    }
    
    const finalPoints = Math.max(0, earnedPoints - redeemedPoints);

    // 6. Calculate VIP SEMANAL (Recorrencia)
    let vouchersToAdd: any[] = [];
    if (vipSemanal && vipSemanal.regras && crmDoc) {
       // Check if there is an active VIP Semanal voucher
       const hasActiveVipSemanal = finalVouchers.some(v => v.promoId === vipSemanal.id && (v.status === 'ativo' || v.status === 'disponível') && new Date(v.validade) > new Date());
       
       if (!hasActiveVipSemanal) {
          // Analyze entries by week
          // Combine all valid entries (antecipado or balcao, NOT vip/promo/cortesia)
          const allEntries = [];
          
          for (const t of ticketsList) {
             if (t.statusPagamento === "approved" || t.statusPagamento === "confirmed" || t.statusPagamento === "aprovado") {
                allEntries.push({ date: new Date(t.date || t.dataCompra || t.createdAt), type: 'antecipado' });
             }
          }
          
          for (const c of comandasList) {
             const sub = c.ingresso?.subTipo?.toLowerCase() || '';
             if (!sub.includes('vip') && !sub.includes('cortesia') && !sub.includes('promo')) {
                allEntries.push({ date: new Date(c.horaEntrada || c.createdAt), type: 'balcao' });
             }
          }
          
          // Sort entries by date
          allEntries.sort((a, b) => a.date.getTime() - b.date.getTime());
          
          // Group by week (ISO week)
          const getWeekNumber = (d: Date) => {
             const date = new Date(d.getTime());
             date.setHours(0, 0, 0, 0);
             date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
             const week1 = new Date(date.getFullYear(), 0, 4);
             return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
          };
          
          let achievedVipSemanal = false;
          let issueDate = new Date();
          
          const entriesByWeek: Record<string, number> = {};
          for (const e of allEntries) {
             // Only consider entries that are not older than 1 year to avoid full history scanning issues
             if (Date.now() - e.date.getTime() > 365 * 24 * 60 * 60 * 1000) continue;
             
             const w = `${e.date.getFullYear()}-${getWeekNumber(e.date)}`;
             entriesByWeek[w] = (entriesByWeek[w] || 0) + 1;
             
             if (entriesByWeek[w] >= (vipSemanal.regras.entradasNecessarias || 2)) {
                // Determine if a voucher was ALREADY issued for this specific week
                // (To properly do this, we'd need to store the week in the voucher, but as a shortcut, we can check if they have any vip_semanal voucher created after the start of that week)
                
                // If they hit the threshold and don't have an active one right now, we can issue one.
                achievedVipSemanal = true;
                issueDate = e.date;
                // We should break if we just want to issue one right now. But we don't want to issue multiple for past weeks.
                // Let's only issue if the current week or very recent.
             }
          }
          
          // Simplified: if they have >= 2 entries in the CURRENT week, issue it.
          const currentWeek = `${new Date().getFullYear()}-${getWeekNumber(new Date())}`;
          if (entriesByWeek[currentWeek] >= (vipSemanal.regras.entradasNecessarias || 2)) {
             // Issue voucher
             const validade = new Date();
             validade.setDate(validade.getDate() + (vipSemanal.beneficio?.validadeDias || 21));
             
             const novoVoucher = {
                id: `VIPSEM_${Date.now()}`,
                code: (() => {
                   const userCPF = String(crmDoc.data()?.documento || crmDoc.data()?.cpf || "").replace(/\D/g, "");
                   const first3 = userCPF.length >= 3 ? userCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
                   const dtH = new Date();
                   const yy = dtH.getFullYear().toString().substring(2);
                   const mm = String(dtH.getMonth() + 1).padStart(2, "0");
                   const dd = String(dtH.getDate()).padStart(2, "0");
                   return `RG${yy}${mm}${dd}-${first3}R`;
                })(),
                promoId: vipSemanal.id,
                promoNome: vipSemanal.nome,
                tipo: vipSemanal.beneficio?.tipo || 'Ingresso VIP',
                diasValidos: vipSemanal.beneficio?.diasValidos || ['Quarta', 'Quinta', 'Sexta', 'Domingo'],
                emissao: new Date().toISOString(),
                validade: validade.toISOString(),
                status: 'disponível',
             };
             vouchersToAdd.push(novoVoucher);
          }
       }
    }

    // 7. Update crm_contatos doc
    if (crmDoc) {
      const updateData: any = { points: finalPoints };
      if (vouchersToAdd.length > 0) {
         updateData.vouchers = [...finalVouchers, ...vouchersToAdd];
      }
      await updateDoc(doc(db, "crm_contatos", crmDoc.id), updateData);
    }
    
    return finalPoints;
  } catch (err) {
    console.error("Erro no cálculo de pontos:", err);
    return 0;
  }
};
