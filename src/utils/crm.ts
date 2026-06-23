import { db } from '../lib/firebase';
import { collection, query, getDocs, doc, setDoc, updateDoc, addDoc, serverTimestamp, where, limit } from 'firebase/firestore';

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
  
  // Replace multiple spaces and trim
  const trimmed = fullName.trim().replace(/\s+/g, ' ');
  
  // Brazilian connectors to exclude
  const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
  
  // Split into words
  const words = trimmed.split(' ');
  
  // Filter out connectors and apply capitalisation (first char upper, rest lower)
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
  
  // Examples:
  // "CARLOS DOS SANTOS" -> nome: "Carlos", sobrenome: "Santos"
  // "JOAO DA SILVA" -> nome: "Joao", sobrenome: "Silva"
  // "MARIA APARECIDA" -> nome: "Maria", sobrenome: "Aparecida"
  const nome = filteredWords[0] || '';
  const sobrenome = filteredWords.slice(1).join(' ') || '';
  
  return { nome, sobrenome };
}

// Standardization logic for Phone / WhatsApp
export function standardizeWhatsApp(phone: string | undefined): string {
  if (!phone) return '';
  // Keep only numbers
  let cleaned = phone.replace(/\D/g, '');
  if (!cleaned) return '';
  
  // If Brazilian format and no DGI (10 or 11 digits), prepend '55'
  if (cleaned.length === 10 || cleaned.length === 11) {
    if (!cleaned.startsWith('55')) {
      cleaned = '55' + cleaned;
    }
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

export const addOrUpdateCRMContact = async (data: Partial<CRMContact>, originCanal: string, historyDesc: string, addValue: number = 0) => {
    try {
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

        const ev = (data.eventoNome || '').toUpperCase();
        if (ev) {
          if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('FEET')) implicit.push('FRQ');
          else if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT')) implicit.push('FIST');
          else if (ev.includes('BLIND CONTROL') || ev.includes('HARD PLAY')) implicit.push('BDSM');
          else if (ev.includes('ALL LEATHER') || ev.includes('THE HUNTERS')) implicit.push('LEATHER');
          else if (ev.includes('TRUCK BEERS') || ev.includes('TRUCK & BEER')) implicit.push('BEAR');
          else if (ev.includes('PISS PARTY')) implicit.push('PISS');
          else if (ev.includes('PIG RUSH')) implicit.push('PIG');
          else if (ev.includes('SCAT RAW')) implicit.push('SCAT');
          else implicit.push('FRQ'); // Outros eventos = FRQ
        }

        // Final explicit tags mapping & cleaning
        const allowTags = [
          'NEW', 'MEMBROS', 'FRQ', 'FIST', 'BDSM', 'LEATHER', 'BEAR', 'PISS', 'PIG', 'SCAT', 'LOC', 'MASS', 'BARBER', 'LOJA', 'TOYS', 'ZAP', 'SITE', 'BALCÃO', 'BKP'
        ];
        
        // Ativo / inativo are statuses, not tags!
        const sanitizeTagList = (tgList: string[]) => {
          return tgList
            .map(t => t.trim().toUpperCase())
            .filter(t => allowTags.includes(t));
        };

        // Any explicitly passed tag that maps to the allowed list
        let explicitlyPassed = (data.tags || []).map(t => t.toUpperCase());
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
              status: proposedStatus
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

    // 4. Calculate earned points:
    let earnedPoints = 0;

    // Rule A: cada ingresso comprado online pelo site = 20 pontos
    const approvedTickets = ticketsList.filter(t => t.statusPagamento === "approved" || t.statusPagamento === "confirmed" || t.statusPagamento === "aprovado");
    earnedPoints += approvedTickets.length * 20;

    // Rule B: compra realizada na Loja = 10 pontos
    const approvedProducts = productsList.filter(p => p.status === "approved" || p.status === "confirmed" || p.status === "success");
    earnedPoints += approvedProducts.length * 10;

    // Rule C: compra realizada no PDV/Balcão = 5 pontos
    const pdvComandas = comandasList.filter(c => c.ingresso?.tipo !== "site");
    earnedPoints += pdvComandas.length * 5;

    // 5. Subtract redeemed vouchers (vouchers cost 100 points each)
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

    const redeemedVouchersCount = finalVouchers.filter((v: any) => v.code?.startsWith("RGVIP") || v.eventTitle).length;
    const finalPoints = Math.max(0, earnedPoints - (redeemedVouchersCount * 100));

    // 6. Update crm_contatos doc
    if (crmDoc) {
      await updateDoc(doc(db, "crm_contatos", crmDoc.id), { points: finalPoints });
    }
    
    return finalPoints;
  } catch (err) {
    console.error("Erro no cálculo de pontos:", err);
    return 0;
  }
};
