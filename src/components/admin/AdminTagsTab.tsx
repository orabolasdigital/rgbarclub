import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, updateDoc } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';

const PREDEFINED_TAGS: Record<string, string> = {
  'MEMBRO': 'Aplicada automaticamente para toda pessoa que se cadastrar pelo site ou manualmente pelo PDV.',
  'ZAP': 'Aplicada quando a pessoa entra na base pelo botão/formulário de WhatsApp do site.',
  'NOVO': 'Aplicada quando a pessoa informa no formulário de WhatsApp que é nova.',
  'NEW': 'Aplicada quando a pessoa se cadastra pelo formulário da página Voucher.',
  'SITE': 'Aplicada quando a pessoa compra ingresso pelo site.',
  'BALCÃO': 'Aplicada quando a pessoa é cadastrada manualmente ou atendida pelo PDV/balcão.',
  'LOC': 'Aplicada quando a pessoa preenche o formulário da página Locação.',
  'LOJA': 'Aplicada quando a pessoa compra ou se cadastra pela loja de produtos.',
  'CLIENTE': 'Aplicada quando a pessoa tem histórico confirmado de compra/visita.',
  'FRQ': 'Aplicada em eventos HOT MAN, STANK GEAR ou HARD PLAY.',
  'FIST': 'Aplicada em eventos FULL FISTERS ou FISTING NIGHT.',
  'LEATHER': 'Aplicada no evento ALL LEATHER.',
  'PISS': 'Aplicada em eventos PISS PARTY ou PIG RUSH.',
  'SCAT': 'Aplicada no evento SCAT RAW.',
  'BDSM': 'Aplicada em eventos BLIND CONTROL ou THE HUNTERS.',
  'BEAR': 'Aplicada no evento TRUCK BEERS.',
  'CPF': 'Aplicada quando o cadastro possui CPF como documento principal.',
  'PASSAPORTE': 'Aplicada quando o cadastro possui passaporte como documento principal.',
  'ATIVO': 'Aplicada para contatos válidos e aptos a receber comunicações.',
  'INATIVO': 'Aplicada para contatos sem atividade recente.',
  'DESCADASTRADO': 'Aplicada quando a pessoa solicita descadastro (opt-out).',
  'BLOCK': 'Aplicada quando o contato é bloqueado manualmente.'
};

export function AdminTagsTab() {
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editTagInput, setEditTagInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      let finalTags: string[] = [];
      const tagsRef = doc(db, 'crm_config', 'settings');
      const tagsSnap = await getDoc(tagsRef);
      if (tagsSnap.exists() && tagsSnap.data().tags) {
        finalTags = tagsSnap.data().tags;
      }
      
      const contactsSnap = await getDocs(collection(db, 'crm_contatos'));
      const combinedTags = new Set([...Object.keys(PREDEFINED_TAGS), ...finalTags]);
      contactsSnap.docs.forEach(doc => {
         const d = doc.data();
         if (d.tags && Array.isArray(d.tags)) {
             d.tags.forEach((t: string) => combinedTags.add(t));
         }
      });
      const mergedArray = Array.from(combinedTags);
      setTagOptions(mergedArray);
      
      if (mergedArray.length > finalTags.length) {
         setDoc(doc(db, 'crm_config', 'settings'), { tags: mergedArray }, { merge: true }).catch(e => console.error(e));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleAddTag = async () => {
    if (!newTagInput.trim()) return;
    const newTags = Array.from(new Set([...tagOptions, newTagInput.trim().toUpperCase()]));
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      setNewTagInput('');
      showNotice('✅ Tag adicionada!');
    } catch(e) {
      alert('Erro ao salvar tag.');
    }
  };

  const handleDeleteTag = async (tagToDelete: string) => {
    if (!window.confirm(`Deseja remover a tag "${tagToDelete}" globalmente?`)) return;
    const newTags = tagOptions.filter(t => t !== tagToDelete);
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      showNotice('✅ Tag removida.');
    } catch(e) {
      alert('Erro ao remover tag.');
    }
  };

  const handleSaveEditTag = async (oldTag: string) => {
    if (!editTagInput.trim() || editTagInput.trim() === oldTag) {
      setEditingTagName(null);
      return;
    }
    const newTagValue = editTagInput.trim().toUpperCase();
    const newTags = tagOptions.map(t => t === oldTag ? newTagValue : t);
    
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);

      const qs = await getDocs(collection(db, 'crm_contatos'));
      for (const d of qs.docs) {
         const data = d.data();
         if (data.tags && data.tags.includes(oldTag)) {
            const updatedTags = data.tags.map((t: string) => t === oldTag ? newTagValue : t);
            await updateDoc(doc(db, 'crm_contatos', d.id), { tags: updatedTags });
         }
      }

      setEditingTagName(null);
      showNotice('✅ Tag atualizada globalmente!');
    } catch(e) {
      alert('Erro ao atualizar tag.');
    }
  };

  if (loading) return <div className="p-4 text-white uppercase font-oswald tracking-widest text-[#ff4d00] animate-pulse">Carregando tags...</div>;

  return (
    <div className="space-y-6">
      <AdminHeader title="Tags" />
      
      <div className="flex items-center justify-between">
         {message && <span className="text-emerald-400 font-oswald text-sm tracking-widest mb-4 block">{message}</span>}
      </div>
      
      <div className="flex gap-2">
         <input 
           type="text" 
           value={newTagInput}
           onChange={e => setNewTagInput(e.target.value)}
           onKeyDown={e => e.key === 'Enter' && handleAddTag()}
           placeholder="Nome da nova tag..."
           className="flex-1 bg-black border border-white/20 px-4 py-3 text-white text-sm font-barlow focus:border-[#ff4d00] outline-none rounded-none"
         />
         <button onClick={handleAddTag} className="bg-[#ff4d00] hover:bg-white text-black px-6 py-2 font-oswald uppercase tracking-widest transition-colors font-bold">
            Adicionar Tag
         </button>
      </div>

      <div className="bg-[#111] border border-white/10 p-4 space-y-2 mt-4 max-h-[500px] overflow-y-auto custom-scrollbar">
         {tagOptions.map(tag => (
            <div key={tag} className="flex justify-between items-center group hover:bg-white/5 p-3 px-4 border border-white/5 transition-colors">
               {editingTagName === tag ? (
                  <div className="flex items-center gap-3 flex-1">
                    <input autoFocus type="text" value={editTagInput} onChange={(e) => setEditTagInput(e.target.value)} onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEditTag(tag);
                        if (e.key === 'Escape') setEditingTagName(null);
                    }} className="bg-black border border-[#ff4d00] px-3 py-2 text-white text-sm font-barlow w-full outline-none" />
                    <button onClick={() => handleSaveEditTag(tag)} className="text-emerald-500 hover:text-emerald-400 p-2 bg-emerald-500/10 rounded"><i className="ph ph-check text-xl"></i></button>
                    <button onClick={() => setEditingTagName(null)} className="text-red-500 hover:text-red-400 p-2 bg-red-500/10 rounded"><i className="ph ph-x text-xl"></i></button>
                  </div>
               ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <span className="font-oswald uppercase tracking-widest text-sm text-gray-200 flex items-center gap-2">
                        {tag}
                        {PREDEFINED_TAGS[tag] && <span className="bg-[#ff4d00]/20 text-[#ff4d00] text-[9px] px-1.5 py-0.5 rounded font-bold tracking-widest">PADRÃO DO SISTEMA</span>}
                      </span>
                      {PREDEFINED_TAGS[tag] && (
                        <span className="text-xs text-gray-500 font-barlow max-w-[450px] leading-tight">
                          {PREDEFINED_TAGS[tag]}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                       <button title="Atualizar em todos os cadastros" onClick={() => { setEditingTagName(tag); setEditTagInput(tag); }} className="text-gray-400 hover:text-[#ff4d00] p-2 hover:bg-[#ff4d00]/10 rounded transition-colors"><i className="ph ph-pencil-simple text-lg"></i> RENOMEAR / ATUALIZAR</button>
                       {!PREDEFINED_TAGS[tag] && (
                         <>
                           <div className="w-px h-6 bg-white/10"></div>
                           <button title="Remover e apagar" onClick={() => handleDeleteTag(tag)} className="text-gray-400 hover:text-red-500 p-2 hover:bg-red-500/10 rounded transition-colors"><i className="ph ph-trash text-lg"></i></button>
                         </>
                       )}
                    </div>
                  </>
               )}
            </div>
         ))}
         {tagOptions.length === 0 && (
           <div className="text-center p-8 text-gray-500 font-oswald uppercase tracking-widest">Nenhuma tag cadastrada.</div>
         )}
      </div>
    </div>
  );
}
