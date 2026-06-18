import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, updateDoc, doc, addDoc, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { CRMContact, addOrUpdateCRMContact, findContactDuplicate } from '../../utils/crm';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

import { AdminCRMDashboard } from './AdminCRMDashboard';

const PREDEFINED_TAGS: Record<string, string> = {
  'MEMBRO': 'Aplicada automaticamente para toda pessoa que se cadastrar pelo site ou manualmente pelo PDV. Habilita a pessoa a participar da pontuação de compras online para futuramente trocar pontos por VIP.',
  'ZAP': 'Aplicada quando a pessoa entra na base pelo botão/formulário de WhatsApp do site.',
  'NOVO': 'Aplicada quando a pessoa informa no formulário de WhatsApp que é nova.',
  'NEW': 'Aplicada quando a pessoa se cadastra pelo formulário da página Voucher.',
  'SITE': 'Aplicada quando a pessoa compra ingresso pelo site.',
  'BALCÃO': 'Aplicada quando a pessoa é cadastrada manualmente ou atendida pelo PDV/balcão.',
  'LOC': 'Aplicada quando a pessoa preenche o formulário da página Locação.',
  'LOJA': 'Aplicada quando a pessoa compra ou se cadastra pela loja de produtos.',
  'CLIENTE': 'Aplicada quando a pessoa informa no formulário de WhatsApp que já é cliente ou quando já possui histórico confirmado de compra/visita.',
  'FRQ': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos HOT MAN, STANK GEAR ou HARD PLAY.',
  'FIST': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos FULL FISTERS ou FISTING NIGHT.',
  'LEATHER': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento ALL LEATHER.',
  'PISS': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos PISS PARTY ou PIG RUSH.',
  'SCAT': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento SCAT RAW.',
  'BDSM': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos BLIND CONTROL ou THE HUNTERS.',
  'BEAR': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento TRUCK BEERS.',
  'CPF': 'Aplicada quando o cadastro possui CPF como documento principal.',
  'PASSAPORTE': 'Aplicada quando o cadastro possui passaporte como documento principal.',
  'ATIVO': 'Aplicada para contatos válidos e aptos a receber comunicações e participar dos fluxos normais do CRM.',
  'INATIVO': 'Aplicada para contatos sem atividade recente ou marcados manualmente como inativos.',
  'DESCADASTRADO': 'Aplicada quando a pessoa solicita descadastro ou opta por não receber e-mails de marketing.',
  'BLOCK': 'Aplicada quando o contato é bloqueado manualmente ou impedido de participar de ações/comunicações.'
};

export function AdminContatosConfig({ onBack }: { onBack: () => void }) {
  const [contacts, setContacts] = useState<CRMContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContact, setSelectedContact] = useState<CRMContact | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [editingCell, setEditingCell] = useState<{ id: string, field: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  
  // New States
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [exportSelectedTabs, setExportSelectedTabs] = useState<string[]>([]);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [tagOptions, setTagOptions] = useState<string[]>([
    'MEMBRO', 'ZAP', 'NOVO', 'NEW', 'SITE', 'BALCÃO', 'LOC', 'LOJA', 'CLIENTE', 
    'FRQ', 'FIST', 'LEATHER', 'PISS', 'SCAT', 'BDSM', 'BEAR', 
    'CPF', 'PASSAPORTE', 'ATIVO', 'INATIVO', 'DESCADASTRADO', 'BLOCK'
  ]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editTagInput, setEditTagInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterTag, setFilterTag] = useState<string>('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const TABS = ['Dashboard', 'Todos', 'WhatsApp', 'Voucher', 'Ingressos', 'PDV', 'Loja', 'Locação', 'Barbearia', 'Massagem'];
  
  const TAB_COLORS: Record<string, string> = {
    'Dashboard': '#ff4d00',
    'Todos': '#9ca3af', // neutro
    'WhatsApp': '#22c55e', // verde
    'Voucher': '#a855f7', // roxo
    'Ingressos': '#3b82f6', // azul
    'PDV': '#f97316', // laranja
    'Loja': '#eab308', // amarelo/dourado
    'Locação': '#e11d48', // rosa / vinho
    'Barbearia': '#ff4d00',
    'Massagem': '#ffffff'
  };

  useEffect(() => {
    fetchTags();
    fetchContacts();

    // Auto-seed for testing (runs once)
    const seed = async () => {
      if (localStorage.getItem('crm_seeded')) return;
      try {
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Carlos', sobrenome: 'Silva', whatsapp: '11999998888', email: 'carlos@teste.com', documento: '123.456.789-00',
           tags: ['Cliente', 'VIP'], canais: ['WhatsApp'], valorTotalGasto: 1500.0, historico: [{ date: new Date().toISOString(), description: 'Primeiro contato, dúvida sobre entrada.' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Mariana', sobrenome: 'Souza', whatsapp: '21988887777', email: 'mariana@teste.com', documento: '222.333.444-55',
           tags: ['Nova'], canais: ['Ingressos'], valorTotalGasto: 150.0, eventoNome: 'VRAU 2025', eventoData: '24/10/2025', historico: [{ date: new Date().toISOString(), description: 'Comprou ingresso Lote 1' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Roberto', sobrenome: 'Almeida', whatsapp: '31977776666', email: 'roberto@teste.com', documento: '333.444.555-66',
           tags: ['LEATHER', 'Cliente'], canais: ['Loja'], valorTotalGasto: 400.0, produtoComprado: 'Bota Couro', historico: [{ date: new Date().toISOString(), description: 'Compra na loja oficial' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         localStorage.setItem('crm_seeded', 'true');
         fetchContacts();
      } catch (err) { console.error(err); }
    };
    seed();
  }, []);

  const fetchTags = async () => {
    try {
      const { getDoc } = await import('firebase/firestore');
      const d = await getDoc(doc(db, 'crm_config', 'settings'));
      let dbTags: string[] = [];
      if (d.exists() && d.data().tags) {
        dbTags = d.data().tags;
      }
      setTagOptions(Array.from(new Set([...Object.keys(PREDEFINED_TAGS), ...dbTags])));
    } catch(e) { console.error(e); }
  };

  const handleAddTag = async () => {
    if (!newTagInput.trim()) return;
    const newTags = Array.from(new Set([...tagOptions, newTagInput.trim().toUpperCase()]));
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      setNewTagInput('');
      showNotice('A nova tag foi adicionada!');
    } catch(e) {
      alert('Erro ao salvar tag.');
    }
  };

  const handleDeleteTag = async (tagToDelete: string) => {
    if (!window.confirm(`Deseja remover a tag "${tagToDelete}" globalmente?`)) return;
    const newTags = tagOptions.filter(t => t !== tagToDelete);
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      showNotice('A tag foi removida.');
    } catch(e) {
      alert('Erro ao remover tag.');
    }
  };

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const qs = await getDocs(collection(db, 'crm_contatos'));
      const items: CRMContact[] = [];
      qs.forEach(d => {
        items.push({ id: d.id, ...d.data() } as CRMContact);
      });
      // Sort by updatedAt desc
      items.sort((a, b) => {
        const da = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
        const db = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
        return db - da;
      });
      setContacts(items);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredContacts = contacts.filter(c => {
    let matchTab = true;
    if (activeTab !== 'Todos') {
      matchTab = c.canais?.includes(activeTab);
    }
    
    let matchSearch = true;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      matchSearch = !!((c.nome?.toLowerCase().includes(term)) || 
                       (c.sobrenome?.toLowerCase().includes(term)) ||
                       (c.whatsapp?.toLowerCase().includes(term)) ||
                       (c.email?.toLowerCase().includes(term)) ||
                       (c.documento?.toLowerCase().includes(term)));
    }

    let matchFilterTag = true;
    if (filterTag) {
      matchFilterTag = c.tags?.includes(filterTag) || false;
    }

    return matchTab && matchSearch && matchFilterTag;
  });

  if (sortConfig) {
    filteredContacts.sort((a, b) => {
       const key = sortConfig.key as keyof CRMContact;
       let aVal: any = a[key];
       let bVal: any = b[key];

       if (key === 'createdAt' || key === 'updatedAt') {
           // @ts-ignore
           aVal = aVal?.toMillis ? aVal.toMillis() : 0;
           // @ts-ignore
           bVal = bVal?.toMillis ? bVal.toMillis() : 0;
       } else if (key === 'totalGasto') {
           aVal = aVal || 0;
           bVal = bVal || 0;
       } else if (typeof aVal === 'string' && typeof bVal === 'string') {
           aVal = aVal.toLowerCase();
           bVal = bVal.toLowerCase();
       } else if (Array.isArray(aVal) && Array.isArray(bVal)) {
           aVal = aVal.join(',').toLowerCase();
           bVal = bVal.join(',').toLowerCase();
       }

       if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
       if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
       return 0;
    });
  }

  const handleEditStart = (c: CRMContact, field: string, value: string) => {
    setEditingCell({ id: c.id!, field });
    setEditValue(value || '');
  };

  const showNotice = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleEditSave = async (c: CRMContact) => {
    if (!editingCell) return;
    try {
      await updateDoc(doc(db, 'crm_contatos', c.id!), { [editingCell.field]: editValue, updatedAt: serverTimestamp() });
      setContacts(contacts.map(acc => acc.id === c.id ? { ...acc, [editingCell.field]: editValue } : acc));
      if (selectedContact?.id === c.id) {
        setSelectedContact({ ...selectedContact, [editingCell.field]: editValue });
      }
      showNotice('Alteração salva com sucesso!');
    } catch(e) {
       alert("Erro ao editar");
    }
    setEditingCell(null);
  };

  const toggleTag = async (cId: string, tag: string) => {
    const contact = contacts.find(c => c.id === cId);
    if (!contact) return;
    
    let newTags = [...(contact.tags || [])];
    if (newTags.includes(tag)) {
      newTags = newTags.filter(t => t !== tag);
    } else {
      newTags.push(tag);
    }
    
    try {
      await updateDoc(doc(db, 'crm_contatos', cId), { tags: newTags });
      setContacts(contacts.map(acc => acc.id === cId ? { ...acc, tags: newTags } : acc));
      if (selectedContact?.id === cId) {
        setSelectedContact({ ...selectedContact, tags: newTags });
      }
      showNotice('Tags atualizadas!');
    } catch(e) {
      alert("Erro ao editar tags");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Excluir este contato permanentemente?')) {
      await deleteDoc(doc(db, 'crm_contatos', id));
      setContacts(contacts.filter(c => c.id !== id));
      if (selectedContact?.id === id) setSelectedContact(null);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    
    // Normalize helper locally
    const normalize = (str: string | undefined) => {
      if (!str) return '';
      return String(str).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
    };

    const sanitizePhone = (str: string | undefined) => {
      if (!str) return '';
      return String(str).replace(/\D/g, '');
    };

    // Robust priority-based and case/whitespace-insensitive row-value fetcher
    const getRowValue = (row: any, possibleKeys: string[]): string => {
      if (!row) return '';
      for (const item of possibleKeys) {
        const normItem = normalize(item);
        for (const actualKey of Object.keys(row)) {
          if (normalize(actualKey) === normItem) {
            const val = row[actualKey];
            return val !== null && val !== undefined ? String(val).trim() : '';
          }
        }
      }
      return '';
    };

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        let rows: any[] = [];
        const fileName = file.name.toLowerCase();
        
        if (fileName.endsWith('.csv') || fileName.endsWith('.tsv') || fileName.endsWith('.txt')) {
           let text = evt.target?.result as string;
           
           // PapaParse automatically detects commas, semicolons (;), tabs (\t) and pipes (|) perfectly.
           rows = Papa.parse(text, { 
             header: true, 
             skipEmptyLines: true,
             transformHeader: (header) => header.trim()
           }).data;
        } else if (fileName.endsWith('.xlsx')) {
           const bstr = evt.target?.result;
           const wb = XLSX.read(bstr, { type: 'binary' });
           const wsname = wb.SheetNames[0];
           const ws = wb.Sheets[wsname];
           rows = XLSX.utils.sheet_to_json(ws);
        }

        let created = 0, updated = 0, ignored = 0;
        
        // Fetch fresh copy just to be sure
        const qs = await getDocs(collection(db, 'crm_contatos'));
        const existingDocs = qs.docs.map(d => ({ id: d.id, ...(d.data() as CRMContact) }));
        
        // Build in-memory map of newly added to prevent duplicates within the same file
        const newInMem: CRMContact[] = [];

        let batch = writeBatch(db);
        let batchCount = 0;
        let totalProcessed = 0;

        const cleanDocument = (obj: any): any => {
          const cleaned: any = {};
          for (const [key, val] of Object.entries(obj)) {
            if (val !== undefined && val !== null) {
              if (Array.isArray(val)) {
                cleaned[key] = val.map(item => typeof item === 'object' && item !== null ? cleanDocument(item) : item);
              } else if (typeof val === 'object' && !(val instanceof Date)) {
                cleaned[key] = cleanDocument(val);
              } else {
                cleaned[key] = val;
              }
            }
          }
          return cleaned;
        };

        for (const row of rows) {
          const rawWpp = getRowValue(row, [
            'whatsapp', 'whatsapp_number', 'celular', 'telefone celular', 
            'telefone_celular', 'telefone', 'phone', 'fone', 'cellphone', 'mobile'
          ]);
          const wppSanitized = sanitizePhone(rawWpp);

          const contactData: Partial<CRMContact> = {
             nome: getRowValue(row, ['nome', 'name', 'primeiro nome', 'first name', 'nome completo', 'customer name', 'nome_completo']),
             sobrenome: getRowValue(row, ['sobrenome', 'lastname', 'sobre nome', 'last name', 'sobrenomes']),
             whatsapp: wppSanitized || undefined,
             email: getRowValue(row, ['email', 'e-mail', 'mail', 'endereço de e-mail', 'endereco_email']) || undefined,
             documento: sanitizePhone(getRowValue(row, ['documento', 'cpf', 'cnpj', 'document', 'cpfcnpj', 'passaporte', 'rg'])) || undefined,
             assuntoWhatsApp: getRowValue(row, ['assunto', 'assunto whatsapp', 'assuntowhatsapp', 'subject', 'observacoes', 'observação', 'observacao', 'obs']) || undefined,
             classificacao: getRowValue(row, ['classificacao', 'classificação', 'classification', 'nivel', 'tipo']) || undefined,
             codigoVoucher: getRowValue(row, ['codigo', 'código', 'codigo voucher', 'codigo_voucher', 'voucher', 'cupom', 'code', 'codigo do voucher']) || undefined,
             validadeVoucher: getRowValue(row, ['validade', 'validade voucher', 'vencimento', 'validade do voucher']) || undefined,
             eventoNome: getRowValue(row, ['evento', 'nome do evento', 'event', 'ticket', 'ingresso']) || undefined,
             eventoData: getRowValue(row, ['data', 'date', 'data do evento', 'data_evento', 'registro', 'data de cadastro']) || undefined,
             tags: getRowValue(row, ['tags', 'tag']) ? getRowValue(row, ['tags', 'tag']).split(',').map(s=>s.trim()).filter(Boolean) : [],
             canais: []
          };
          
          if (!contactData.nome && !contactData.whatsapp && !contactData.email) continue;
          
          let originCanal = activeTab !== 'Todos' ? activeTab : 'Planilha';
          const explicitCanal = getRowValue(row, ['canal', 'canal original', 'channel', 'origem']);
          if (explicitCanal) originCanal = explicitCanal;
          contactData.canais!.push(originCanal);

          // Infer implicit tags just like our CLI script
          const implicit: string[] = ['ATIVO', originCanal.toUpperCase()];
          const originUpper = originCanal.toUpperCase();
          if (originUpper === 'WHATSAPP') implicit.push('ZAP');
          if (originUpper === 'VOUCHER') implicit.push('NEW');
          if (originUpper === 'INGRESSOS') implicit.push('SITE');
          if (originUpper === 'PDV') implicit.push('BALCÃO');
          
          // Match against existing and newInMem
          const findMatch = (c: Partial<CRMContact>) => {
             const check = (list: CRMContact[]) => {
               const w1 = normalize(c.whatsapp);
               const e1 = normalize(c.email);
               const d1 = normalize(c.documento);
               const n1 = normalize(c.nome);
               
               for(const item of list) {
                  if (w1 && normalize(item.whatsapp) === w1) return item;
                  if (e1 && normalize(item.email) === e1) return item;
                  if (d1 && normalize(item.documento) === d1) return item;
                  if (n1 && w1 && normalize(item.nome) === n1 && normalize(item.whatsapp) === w1) return item;
               }
               return null;
             };
             return check(existingDocs) || check(newInMem);
          };

          const existing = findMatch(contactData);
          
          if (existing) {
             let changed = false;
             let updates: any = {};
             
             const allNewTags = Array.from(new Set([...(existing.tags || []), ...contactData.tags!, ...implicit]));
             const allNewCanais = Array.from(new Set([...(existing.canais || []), ...contactData.canais!]));
             
             if (allNewTags.length !== (existing.tags?.length || 0)) { changed = true; updates.tags = allNewTags; }
             if (allNewCanais.length !== (existing.canais?.length || 0)) { changed = true; updates.canais = allNewCanais; }
             
             if (contactData.nome && !existing.nome) { changed = true; updates.nome = contactData.nome; }
             if (contactData.sobrenome && !existing.sobrenome) { changed = true; updates.sobrenome = contactData.sobrenome; }
             if (contactData.email && !existing.email) { changed = true; updates.email = contactData.email; }
             if (contactData.whatsapp && !existing.whatsapp) { changed = true; updates.whatsapp = contactData.whatsapp; }
             if (contactData.documento && !existing.documento) { changed = true; updates.documento = contactData.documento; }
             if (contactData.assuntoWhatsApp && !existing.assuntoWhatsApp) { changed = true; updates.assuntoWhatsApp = contactData.assuntoWhatsApp; }
             if (contactData.classificacao && !existing.classificacao) { changed = true; updates.classificacao = contactData.classificacao; }
             if (contactData.codigoVoucher && !existing.codigoVoucher) { changed = true; updates.codigoVoucher = contactData.codigoVoucher; }
              if (contactData.validadeVoucher && !existing.validadeVoucher) { changed = true; updates.validadeVoucher = contactData.validadeVoucher; }
              if (contactData.eventoNome && !existing.eventoNome) { changed = true; updates.eventoNome = contactData.eventoNome; }
              if (contactData.eventoData && !existing.eventoData) { changed = true; updates.eventoData = contactData.eventoData; }

             if (changed) {
                updates.updatedAt = serverTimestamp();
                if (existing.id) {
                    batch.update(doc(db, 'crm_contatos', existing.id), cleanDocument(updates));
                    batchCount++;
                } else {
                    // Update in memory if it was pending
                    Object.assign(existing, updates);
                }
                updated++;
             } else {
                ignored++;
             }
          } else {
             const newTags = Array.from(new Set([...contactData.tags!, ...implicit]));
             const newRef = doc(collection(db, 'crm_contatos'));
             const newDoc = {
                ...contactData,
                tags: newTags,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                valorTotalGasto: 0,
                historico: [{ date: new Date().toISOString(), description: 'Importado via painel', canal: originCanal }],
                status: 'Ativo'
             };
             batch.set(newRef, cleanDocument(newDoc));
             batchCount++;
             newInMem.push({ id: newRef.id, ...(newDoc as any) });
             created++;
          }

          totalProcessed++;
          if (batchCount >= 300) {
              await batch.commit();
              batch = writeBatch(db);
              batchCount = 0;
          }
        }
        
        if (batchCount > 0) {
            await batch.commit();
        }
        
        alert(`Importação (${fileName}) concluída!\nLidos: ${totalProcessed}\nCriados: ${created}\nAtualizados: ${updated}\nIgnorados: ${ignored}`);
        fetchContacts();
      } catch(err: any) {
        console.error(err);
        alert("Erro na importação: " + (err?.message || err));
      } finally {
        setIsImporting(false);
      }
    };

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
       reader.readAsText(file);
    } else {
       reader.readAsBinaryString(file);
    }
  };

  const handleNovoContato = async () => {
    try {
       const novoData = {
         createdAt: serverTimestamp(),
         updatedAt: serverTimestamp(),
         nome: 'Novo',
         sobrenome: 'Contato',
         whatsapp: '',
         email: '',
         documento: '',
         tags: ['Nova'],
         canais: ['Manual'],
         valorTotalGasto: 0,
         historico: [{ date: new Date().toISOString(), description: 'Contato criado manualmente', canal: 'Sistema' }],
         status: 'Ativo'
       };
       const docRef = await addDoc(collection(db, 'crm_contatos'), novoData);
       const newContact = { id: docRef.id, ...novoData } as CRMContact;
       setContacts([newContact, ...contacts]);
       setSelectedContact(newContact);
       showNotice('Contato criado! Preencha os dados no painel.');
    } catch(e) {
       console.error("Erro ao criar novo contato", e);
       alert("Erro ao criar contato.");
    }
  };

  const handleSaveEditTag = async (oldTag: string) => {
    if (!editTagInput.trim() || editTagInput.trim() === oldTag) {
      setEditingTagName(null);
      return;
    }
    const newTagValue = editTagInput.trim().toUpperCase();
    
    // 1. Update Global Options
    const newTags = tagOptions.map(t => t === oldTag ? newTagValue : t);
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      
      // 2. Update existing contacts that have this tag
      for (const contact of contacts) {
        if (contact.tags && contact.tags.includes(oldTag)) {
          const updatedTags = contact.tags.map(t => t === oldTag ? newTagValue : t);
          await updateDoc(doc(db, 'crm_contatos', contact.id!), { tags: updatedTags });
        }
      }
      
      setContacts(prev => prev.map(c => {
         if (c.tags && c.tags.includes(oldTag)) {
            return { ...c, tags: c.tags.map(t => t === oldTag ? newTagValue : t) };
         }
         return c;
      }));

      setEditingTagName(null);
      showNotice('A tag foi atualizada globalmente.');
    } catch(e) {
      alert('Erro ao atualizar tag.');
    }
  };

  const exportData = () => {
     let dataToExport = contacts;
     if (exportSelectedTabs.length > 0 && !exportSelectedTabs.includes('Todos')) {
        dataToExport = contacts.filter(c => {
           return exportSelectedTabs.some(tab => (c.canais || []).includes(tab));
        });
     }
     
     const rows = dataToExport.map(c => ({
        ID: c.id,
        "Data Cadastro": c.createdAt?.toDate ? c.createdAt.toDate().toLocaleString() : '',
        "Última Atualização": c.updatedAt?.toDate ? c.updatedAt.toDate().toLocaleString() : '',
        Nome: c.nome,
        Sobrenome: c.sobrenome,
        WhatsApp: c.whatsapp,
        Email: c.email,
        Documento: c.documento,
        Tags: (c.tags || []).join(', '),
        Canais: (c.canais || []).join(', '),
        "Valor Total": c.valorTotalGasto || 0,
        Status: c.status
     }));

     const ws = XLSX.utils.json_to_sheet(rows);
     const wb = XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb, ws, "Contatos");
     XLSX.writeFile(wb, `Cadastros_CRM_${new Date().getTime()}.xlsx`);
  };

  const formatDate = (ts: any) => {
    if (!ts) return '-';
    if (typeof ts === 'string') return new Date(ts).toLocaleDateString();
    return ts.toDate ? ts.toDate().toLocaleDateString() : '-';
  };

  return (
    <div className="flex flex-col h-full relative">
      
      {/* TOAST MESSAGE */}
      {saveMessage && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 bg-emerald-500 text-black font-oswald tracking-widest uppercase px-6 py-3 rounded shadow-[0_0_20px_rgba(16,185,129,0.4)] z-[60] animate-in slide-in-from-top-4 fade-in flex items-center gap-2">
          <i className="ph ph-check-circle text-xl"></i>
          {saveMessage}
        </div>
      )}

      {/* HEADER */}
      <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
          <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">
            Cadastros
          </h2>
        </div>
        
        <div className="flex gap-2">
           <button onClick={handleNovoContato} className="flex items-center px-4 py-2 rounded bg-transparent border border-rg-orange text-rg-orange hover:bg-rg-orange hover:text-black font-oswald text-sm uppercase tracking-widest transition-colors">
             <i className="ph ph-plus-circle text-xl mr-2"></i> Adicionar
           </button>
           <input type="file" accept=".csv, .xlsx" className="hidden" ref={fileInputRef} onChange={handleImport} />
           <button onClick={() => fileInputRef.current?.click()} className="flex items-center px-4 py-2 rounded bg-transparent border border-rg-orange text-rg-orange hover:bg-rg-orange hover:text-black font-oswald text-sm uppercase tracking-widest transition-colors">
             <i className="ph ph-upload-simple text-xl mr-2"></i> {isImporting ? 'Importando...' : 'Importar'}
           </button>
           
           {/* TAGS FILTER DROPDOWN */}
           <div className="relative">
              <button 
                onClick={() => { setShowTagDropdown(!showTagDropdown); setShowExportDropdown(false); }} 
                className={`flex items-center px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest transition-colors ${filterTag ? 'bg-rg-orange text-black border-rg-orange' : 'bg-transparent border border-rg-orange text-rg-orange hover:bg-rg-orange hover:text-black'}`}
              >
                <i className="ph ph-funnel text-xl mr-2"></i> {filterTag || 'Filtrar Tag'}
              </button>
              
              {showTagDropdown && (
                 <div className="absolute top-full right-0 mt-2 w-[250px] bg-[#111] border border-white/10 rounded shadow-xl z-50 animate-in fade-in slide-in-from-top-2 p-4">
                    <div className="flex justify-between items-center mb-4">
                       <span className="font-oswald text-white uppercase tracking-widest text-sm">Filtrar por Tag</span>
                       <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                    </div>

                    <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                       <button 
                          onClick={() => { setFilterTag(''); setShowTagDropdown(false); }}
                          className={`w-full text-left px-3 py-2 text-sm font-oswald tracking-widest uppercase rounded transition-colors ${!filterTag ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                       >
                          Todas as Tags
                       </button>
                       {tagOptions.map(tag => (
                          <button 
                             key={tag}
                             onClick={() => { setFilterTag(tag); setShowTagDropdown(false); }}
                             className={`w-full text-left px-3 py-2 text-sm font-oswald tracking-widest uppercase rounded transition-colors ${filterTag === tag ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'text-gray-300 hover:bg-white/5'}`}
                          >
                             {tag}
                          </button>
                       ))}
                    </div>
                 </div>
              )}
           </div>

           {/* EXPORT DROPDOWN */}
           <div className="relative">
              <button 
                onClick={() => { setShowExportDropdown(!showExportDropdown); setShowTagDropdown(false); }} 
                className="flex items-center px-4 py-2 rounded bg-transparent border border-rg-orange text-rg-orange hover:bg-rg-orange hover:text-black font-oswald text-sm uppercase tracking-widest transition-colors"
              >
                <i className="ph ph-download-simple text-xl mr-2"></i> Exportar
              </button>

              {showExportDropdown && (
                <div className="absolute top-full right-0 mt-2 w-[280px] bg-[#111] border border-white/10 rounded shadow-xl z-50 animate-in fade-in slide-in-from-top-2 p-4">
                  <div className="flex justify-between items-center mb-4">
                       <span className="font-oswald text-white uppercase tracking-widest text-sm">Abas para Exportar</span>
                       <button onClick={() => setShowExportDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                  </div>
                  
                  <div className="flex flex-col gap-2 mb-4">
                    <label className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                      <input 
                        type="checkbox" 
                        className="accent-rg-orange"
                        checked={exportSelectedTabs.length === TABS.length}
                        onChange={(e) => {
                          if (e.target.checked) setExportSelectedTabs([...TABS]);
                          else setExportSelectedTabs([]);
                        }}
                      />
                      <span className="font-barlow text-sm">Selecionar Todas</span>
                    </label>
                    <div className="h-px bg-white/10 my-1 w-full"></div>
                    {TABS.map(tab => (
                       <label key={tab} className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                         <input 
                           type="checkbox"
                           className="accent-rg-orange"
                           checked={exportSelectedTabs.includes(tab)}
                           onChange={(e) => {
                             if (e.target.checked) setExportSelectedTabs([...exportSelectedTabs, tab]);
                             else setExportSelectedTabs(exportSelectedTabs.filter(t => t !== tab));
                           }}
                         />
                         <span className="font-barlow text-sm">{tab}</span>
                       </label>
                    ))}
                  </div>

                  <button 
                    disabled={exportSelectedTabs.length === 0}
                    onClick={() => { exportData(); setShowExportDropdown(false); setExportSelectedTabs([]); }} 
                    className="w-full bg-rg-orange hover:bg-orange-500 text-black p-2 font-oswald uppercase tracking-widest text-sm rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Exportar Selecionadas
                  </button>
                </div>
              )}
           </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex overflow-x-auto gap-2 mb-6 shrink-0 custom-scrollbar pb-2">
         {TABS.map(tab => (
            <button
               key={tab}
               onClick={() => setActiveTab(tab)}
               className={`px-6 py-3 font-barlow font-bold uppercase tracking-widest text-sm border-b-2 whitespace-nowrap transition-colors`}
               style={{
                  borderColor: activeTab === tab ? '#ff4d00' : 'transparent',
                  color: activeTab === tab ? '#ff4d00' : '#9ca3af',
                  backgroundColor: activeTab === tab ? '#ff4d0015' : 'transparent'
               }}
            >
               {tab}
            </button>
         ))}
      </div>

      {/* MAIN CONTENT AREA */}
      {activeTab === 'Dashboard' ? (
         <AdminCRMDashboard />
      ) : (
         <>
            {/* FILTERS & SEARCH */}
            <div className="flex gap-4 mb-6 shrink-0 items-center bg-white/5 p-4 rounded border border-white/10">
               <div className="relative flex-1 max-w-sm">
                  <i className="ph ph-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                  <input 
                     type="text" 
                     placeholder="Buscar por Nome, WhatsApp, E-mail, Documento..." 
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full bg-black border border-white/20 pl-10 pr-4 py-2 text-white text-sm font-barlow focus:border-rg-orange outline-none rounded"
                  />
               </div>
            </div>

      {/* BATCH EDIT TOOLBAR */}
      {selectedIds.length > 0 && (
         <div className="flex items-center justify-between bg-rg-orange/20 border border-rg-orange/30 p-4 rounded mb-6 animate-in slide-in-from-top-2 fade-in">
            <div className="flex items-center gap-4">
               <span className="font-oswald uppercase tracking-widest text-rg-orange font-bold">
                  {selectedIds.length} selecionados
               </span>
               <div className="h-4 w-px bg-rg-orange/30"></div>
               <button onClick={() => {
                  const newTag = prompt("Qual tag deseja adicionar aos contatos selecionados?\n\nOpções: " + tagOptions.join(", "));
                  if (newTag && tagOptions.includes(newTag)) {
                     selectedIds.forEach(id => toggleTag(id, newTag));
                     setSelectedIds([]);
                  } else if (newTag) {
                     alert("Tag não encontrada nas opções globais.");
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-rg-orange transition-colors">
                 <i className="ph ph-tag mr-1"></i> Add Tag
               </button>
               <button onClick={async () => {
                  const tagToRemove = prompt("Qual tag deseja REMOVER dos contatos selecionados?\n\nOpções: " + tagOptions.join(", "));
                  if (tagToRemove && tagOptions.includes(tagToRemove)) {
                     for (const id of selectedIds) {
                         const c = contacts.find(x => x.id === id);
                         if (c && c.tags && c.tags.includes(tagToRemove)) {
                             const newTags = c.tags.filter(t => t !== tagToRemove);
                             await updateDoc(doc(db, 'crm_contatos', id), { tags: newTags });
                         }
                     }
                     fetchContacts();
                     setSelectedIds([]);
                     showNotice('Tag removida dos contatos selecionados.');
                  } else if (tagToRemove) {
                     alert("Tag não encontrada.");
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-rg-orange transition-colors">
                 <i className="ph ph-minus-circle mr-1"></i> Remover Tag
               </button>
               <button onClick={async () => {
                  const newStatus = prompt("Qual o novo status?\n(Ex: Ativo, Inativo, Descadastrado, Block)");
                  if (newStatus) {
                     for (const id of selectedIds) {
                         await updateDoc(doc(db, 'crm_contatos', id), { status: newStatus });
                     }
                     fetchContacts();
                     setSelectedIds([]);
                     showNotice('Status atualizado.');
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-rg-orange transition-colors">
                 <i className="ph ph-activity mr-1"></i> Mudar Status
               </button>
               <button onClick={async () => {
                  if (window.confirm(`Excluir os ${selectedIds.length} contatos selecionados?`)) {
                     for (const id of selectedIds) {
                        try { await deleteDoc(doc(db, 'crm_contatos', id)); } catch(e){}
                     }
                     setContacts(contacts.filter(c => !selectedIds.includes(c.id!)));
                     setSelectedIds([]);
                     showNotice('Contatos excluídos com sucesso.');
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-red-500 transition-colors">
                 <i className="ph ph-trash mr-1"></i> Excluir
               </button>
            </div>
            <button onClick={() => setSelectedIds([])} className="text-gray-400 hover:text-white">
               <i className="ph ph-x text-lg"></i>
            </button>
         </div>
      )}

      {/* TABLE */}
      <div className="flex-1 overflow-auto overflow-y-auto max-h-[70vh] bg-black border border-white/10 rounded pb-32">
        <table className="w-full text-left border-collapse whitespace-nowrap relative">
           <thead className="bg-[#111] sticky top-0 z-20 shadow-md">
              <tr className="border-b border-white/10 font-oswald text-xs uppercase tracking-widest text-gray-400">
                 <th className="p-4 w-10 sticky top-0 bg-[#111] z-10">
                   <input type="checkbox" className="accent-rg-orange" checked={selectedIds.length === filteredContacts.length && filteredContacts.length > 0} onChange={(e) => setSelectedIds(e.target.checked ? filteredContacts.map(c => c.id!) : [])} />
                 </th>
                 <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('createdAt')}>Cadastro <span className={sortConfig?.key === 'createdAt' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'createdAt' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('nome')}>Nome <span className={sortConfig?.key === 'nome' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'nome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('sobrenome')}>Sobrenome <span className={sortConfig?.key === 'sobrenome' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'sobrenome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('whatsapp')}>WhatsApp <span className={sortConfig?.key === 'whatsapp' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'whatsapp' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>E-mail <span className={sortConfig?.key === 'email' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 <th className="p-4 sticky top-0 bg-[#111] z-10">
                   {activeTab === 'WhatsApp' ? 'Assunto' :
                    activeTab === 'Ingressos' || activeTab === 'PDV' ? 'Evento' :
                    activeTab === 'Loja' ? 'Produto' :
                    activeTab === 'Locação' ? 'Tipo de Locação' : 'Documento (CPF/Pass)'}
                 </th>
                 <th className="p-4 sticky top-0 bg-[#111] z-10">
                   {activeTab === 'Voucher' ? 'Código Voucher' : 
                    activeTab === 'Locação' ? 'Data Agendamento' :
                    activeTab === 'Ingressos' || activeTab === 'PDV' ? 'Data Evento' : 'Tags'}
                 </th>
                 {['Todos', 'Loja'].includes(activeTab) && <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('totalGasto')}>Total Gasto <span className={sortConfig?.key === 'totalGasto' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'totalGasto' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>}
                 {activeTab === 'Todos' && <th className="p-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('canais')}>Canais <span className={sortConfig?.key === 'canais' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'canais' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>}
                 <th className="p-4 text-right sticky top-0 bg-[#111] z-10">Ações</th>
              </tr>
           </thead>
           <tbody>
              {loading ? (
                <tr><td colSpan={10} className="text-center p-8 uppercase font-oswald text-rg-orange animate-pulse">Carregando contatos...</td></tr>
              ) : filteredContacts.length === 0 ? (
                <tr><td colSpan={10} className="text-center p-8 text-gray-500 font-oswald uppercase">Nenhum cadastro encontrado.</td></tr>
              ) : (
                filteredContacts.map(c => (
                  <tr key={c.id} className={`border-b border-white/5 transition-colors text-sm font-barlow text-gray-300 group ${selectedIds.includes(c.id!) ? 'bg-rg-orange/10' : 'hover:bg-white/5'}`}>
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                       <input type="checkbox" className="accent-rg-orange" checked={selectedIds.includes(c.id!)} onChange={(e) => {
                          if (e.target.checked) setSelectedIds([...selectedIds, c.id!]);
                          else setSelectedIds(selectedIds.filter(id => id !== c.id!));
                       }} />
                    </td>
                    <td className="p-4" onClick={() => setSelectedContact(c)}>
                       <span className="cursor-pointer">{formatDate(c.updatedAt || c.createdAt)}</span>
                    </td>
                    
                    {/* Nome (Editable) */}
                    <td className="p-4" onDoubleClick={() => handleEditStart(c, 'nome', c.nome)}>
                       {editingCell?.id === c.id && editingCell?.field === 'nome' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} onKeyDown={(e) => e.key === 'Enter' && handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( <span className="text-white font-bold cursor-pointer hover:underline" onClick={() => setSelectedContact(c)}>{c.nome || '-'}</span> )}
                    </td>
                    
                    {/* Sobrenome (Editable) */}
                    <td className="p-4" onDoubleClick={() => handleEditStart(c, 'sobrenome', c.sobrenome || '')}>
                       {editingCell?.id === c.id && editingCell?.field === 'sobrenome' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} onKeyDown={(e) => e.key === 'Enter' && handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( c.sobrenome || '-' )}
                    </td>

                    {/* WhatsApp */}
                    <td className="p-4" onDoubleClick={() => handleEditStart(c, 'whatsapp', c.whatsapp || '')}>
                       {editingCell?.id === c.id && editingCell?.field === 'whatsapp' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( c.whatsapp || '-' )}
                    </td>

                    {/* E-mail */}
                    <td className="p-4" onDoubleClick={() => handleEditStart(c, 'email', c.email || '')}>
                       {editingCell?.id === c.id && editingCell?.field === 'email' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( c.email || '-' )}
                    </td>

                    {/* Context Column 1 */}
                    <td className="p-4 text-gray-400">
                       {activeTab === 'WhatsApp' ? c.assuntoWhatsApp || '-' :
                        activeTab === 'Ingressos' || activeTab === 'PDV' ? c.eventoNome || '-' :
                        activeTab === 'Loja' ? c.produtoComprado || '-' :
                        activeTab === 'Locação' ? c.tipoAgendamento || '-' : 
                        c.documento || '-'}
                    </td>

                    {/* Context Column 2 */}
                    <td className="p-4">
                       {activeTab === 'Voucher' ? <span className="font-mono text-rg-orange bg-rg-orange/10 px-2 py-1 rounded">{c.codigoVoucher || '-'}</span> :
                        activeTab === 'Locação' ? c.dataAgendamento || '-' :
                        activeTab === 'Ingressos' || activeTab === 'PDV' ? c.eventoData || '-' :
                        (
                          <div className="flex gap-1 flex-wrap max-w-[200px]">
                            {(c.tags || []).map((t: string) => (
                              <span key={t} className="px-1.5 py-0.5 text-[9px] font-oswald uppercase tracking-widest rounded bg-white/10 text-white border border-white/20">{t}</span>
                            ))}
                          </div>
                        )}
                    </td>

                    {['Todos', 'Loja'].includes(activeTab) && (
                       <td className="p-4 text-emerald-400 font-bold font-oswald tracking-widest">
                         R$ {(c.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                       </td>
                    )}

                    {activeTab === 'Todos' && (
                       <td className="p-4">
                          <div className="flex gap-1 flex-wrap max-w-[200px]">
                            {(c.canais || []).map((canal: string) => (
                              <span key={canal} className="px-1.5 py-0.5 text-[9px] font-oswald uppercase tracking-widest rounded border" style={{ color: TAB_COLORS[canal] || '#fff', borderColor: `${TAB_COLORS[canal]}50` || '#fff' }}>
                                {canal}
                              </span>
                            ))}
                          </div>
                       </td>
                    )}

                    <td className="p-4 text-right">
                       <button onClick={() => handleDelete(c.id!)} className="text-gray-500 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <i className="ph ph-trash text-lg"></i>
                       </button>
                    </td>

                  </tr>
                ))
              )}
           </tbody>
        </table>
      </div>

      {/* POPUP / SIDEBAR */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={() => setSelectedContact(null)}></div>
          <div className="fixed top-0 right-0 h-full w-[500px] z-50 bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 overflow-y-auto flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
              <h3 className="font-oswald text-2xl text-white uppercase tracking-wider flex items-center gap-2">
                 <i className="ph ph-user-circle text-rg-orange"></i> Perfil Completo
              </h3>
              <button onClick={() => setSelectedContact(null)} className="flex items-center gap-2 px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-gray-300 hover:text-white transition-colors font-oswald text-sm uppercase tracking-widest">
                FECHAR <i className="ph ph-x"></i>
              </button>
            </div>

            {/* Status & Highlights */}
            <div className="flex gap-2 mb-2">
               <span className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 font-bold">
                 {selectedContact.status || 'ATiVO'}
               </span>
               <span className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-rg-orange/20 text-rg-orange border border-rg-orange/30">
                 Gasto: R$ {(selectedContact.valorTotalGasto||0).toFixed(2)}
               </span>
            </div>

            <div className="space-y-4">
               {/* Quick Info Grid */}
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Nome</label>
                    <input type="text" value={selectedContact.nome || ''} onChange={(e) => handleEditStart(selectedContact, 'nome', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-rg-orange outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Sobrenome</label>
                    <input type="text" value={selectedContact.sobrenome || ''} onChange={(e) => handleEditStart(selectedContact, 'sobrenome', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-rg-orange outline-none rounded" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">WhatsApp</label>
                    <input type="text" value={selectedContact.whatsapp || ''} onChange={(e) => handleEditStart(selectedContact, 'whatsapp', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-rg-orange outline-none rounded" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">E-mail</label>
                    <input type="email" value={selectedContact.email || ''} onChange={(e) => handleEditStart(selectedContact, 'email', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-rg-orange outline-none rounded" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Documento (CPF / Passaporte)</label>
                    <input type="text" value={selectedContact.documento || ''} onChange={(e) => handleEditStart(selectedContact, 'documento', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-rg-orange outline-none rounded" />
                  </div>
               </div>

               {/* TAGS */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-3">Tags & Classificação</label>
                  <div className="flex gap-2 flex-wrap">
                     {tagOptions.map(tag => {
                        const hasTag = (selectedContact.tags || []).includes(tag);
                        return (
                          <button
                            key={tag}
                            onClick={() => toggleTag(selectedContact.id!, tag)}
                            className={`px-3 py-1.5 text-[11px] font-oswald uppercase tracking-widest rounded transition-colors border ${hasTag ? 'bg-[#ff4d00] text-white border-[#ff4d00]' : 'bg-transparent text-gray-500 border-gray-700 hover:border-gray-500 hover:text-white'}`}
                          >
                            {tag}
                          </button>
                        )
                     })}
                  </div>
               </div>

               {/* CANAIS */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-3">Origens (Canais)</label>
                  <div className="flex gap-2 flex-wrap">
                    {(selectedContact.canais || []).map((c: string) => (
                      <span key={c} className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-white/5 border border-white/20 text-gray-300">
                        {c}
                      </span>
                    ))}
                  </div>
               </div>

               {/* HISTÓRICO */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-4">Histórico do Contato</label>
                  <div className="space-y-4">
                     {(selectedContact.historico || []).map((h, i) => (
                        <div key={i} className="flex gap-4 items-start relative before:absolute before:left-3 before:top-6 before:bottom-[-20px] before:w-px before:bg-white/10 last:before:hidden">
                           <div className="w-6 h-6 rounded-full bg-white/5 border border-white/20 flex items-center justify-center shrink-0 z-10 mt-1">
                             <div className="w-1.5 h-1.5 rounded-full bg-rg-orange"></div>
                           </div>
                           <div className="flex-1 bg-black border border-white/5 p-3 rounded">
                              <div className="flex justify-between items-start mb-1">
                                <span className="text-rg-orange text-xs font-oswald uppercase tracking-widest">{h.canal || 'Sistema'}</span>
                                <span className="text-gray-500 text-xs font-barlow">{formatDate(h.date)}</span>
                              </div>
                              <p className="text-sm text-gray-300 font-barlow">{h.description}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        </>
      )}

      </>
      )}

    </div>
  );
}

