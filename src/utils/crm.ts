import { db } from '../lib/firebase';
import { collection, query, getDocs, doc, setDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

export interface CRMContact {
  id?: string;
  createdAt?: any;
  updatedAt?: any;
  nome: string;
  sobrenome?: string;
  whatsapp?: string;
  email?: string;
  documento?: string; // CPF or Passaporte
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
        const existing = await findContactDuplicate(data);
        const agora = new Date().toISOString();
        
        const historicoEntry = {
            date: agora,
            description: historyDesc,
            canal: originCanal
        };

        // Compute implicit tags based on current data
        let implicit: string[] = ['ATIVO', originCanal.toUpperCase()];
        const originUpper = originCanal.toUpperCase();
        if (originUpper === 'WHATSAPP') implicit.push('ZAP');
        if (originUpper === 'VOUCHER') implicit.push('NEW');
        if (originUpper === 'INGRESSOS') implicit.push('SITE');
        if (originUpper === 'PDV') implicit.push('BALCÃO');
        if (originUpper === 'LOCAÇÃO' || originUpper === 'LOCACAO') implicit.push('LOC');
        if (originUpper === 'LOJA') implicit.push('LOJA');

        if (originUpper !== 'WHATSAPP') implicit.push('MEMBRO');

        const docValue = (data.documento || '').trim();
        if (docValue) {
            if (docValue.length === 14 && docValue.includes('-')) implicit.push('CPF');
            else implicit.push('PASSAPORTE');
        }

        const ev = (data.eventoNome || '').toUpperCase();
        if (ev) {
            if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('HARD PLAY')) implicit.push('FRQ');
            if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT')) implicit.push('FIST');
            if (ev.includes('ALL LEATHER')) implicit.push('LEATHER');
            if (ev.includes('PISS PARTY') || ev.includes('PIG RUSH')) implicit.push('PISS');
            if (ev.includes('SCAT RAW')) implicit.push('SCAT');
            if (ev.includes('BLIND CONTROL') || ev.includes('THE HUNTERS')) implicit.push('BDSM');
            if (ev.includes('TRUCK BEERS')) implicit.push('BEAR');
        }

        if (addValue > 0 || (existing && existing.valorTotalGasto! > 0) || (data.tags && data.tags.includes('CLIENTE'))) {
            implicit.push('CLIENTE');
        }
        
        if (data.tags && data.tags.includes('NOVO')) {
            implicit.push('NOVO');
        }
        
        // Final explicit tags
        const explicitTags = data.tags || [];

        if (existing) {
            // Update
            const newCanais = Array.from(new Set([...(existing.canais || []), originCanal]));
            const newTags = Array.from(new Set([...(existing.tags || []), ...explicitTags, ...implicit]));
            const newTotal = (existing.valorTotalGasto || 0) + addValue;
            
            const updates: any = {
                updatedAt: serverTimestamp(),
                canais: newCanais,
                tags: newTags,
                valorTotalGasto: newTotal,
                historico: [historicoEntry, ...(existing.historico || [])]
            };

            // Merge fields if empty in existing
            if (data.nome && !existing.nome) updates.nome = data.nome;
            if (data.sobrenome && !existing.sobrenome) updates.sobrenome = data.sobrenome;
            if (data.whatsapp && !existing.whatsapp) updates.whatsapp = data.whatsapp;
            if (data.email && !existing.email) updates.email = data.email;
            if (data.documento && !existing.documento) updates.documento = data.documento;

            await updateDoc(doc(db, 'crm_contatos', existing.id!), updates);
            return { ...existing, ...updates };
        } else {
            // Insert
            const newTags = Array.from(new Set([...explicitTags, ...implicit]));
            const newContact = {
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                nome: data.nome || '',
                sobrenome: data.sobrenome || '',
                whatsapp: data.whatsapp || '',
                email: data.email || '',
                documento: data.documento || '',
                tags: newTags,
                canais: [originCanal],
                valorTotalGasto: addValue,
                historico: [historicoEntry],
                status: 'Ativo'
            };
            const docRef = await addDoc(collection(db, 'crm_contatos'), newContact);
            return { id: docRef.id, ...newContact };
        }
    } catch(e) {
        console.error("Error adding/update CRM contact", e);
        return null;
    }
};
