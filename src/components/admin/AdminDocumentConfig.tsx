import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { CustomWysiwyg } from './CustomWysiwyg';
import { Plus, Trash, FloppyDisk, CaretUp, CaretDown, CheckSquareOffset } from '@phosphor-icons/react';

export function AdminDocumentConfig({ 
  onBack, 
  title, 
  documentId, 
  defaultData 
}: { 
  onBack: () => void, 
  title: string, 
  documentId: string, 
  defaultData: any[] 
}) {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchConfig();
  }, [documentId]);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'system_settings', documentId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().blocks && docSnap.data().blocks.length > 0) {
        setBlocks(docSnap.data().blocks);
      } else {
        setBlocks(defaultData);
      }
    } catch (error) {
      console.error(`Error fetching config ${documentId}:`, error);
      setBlocks(defaultData);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'system_settings', documentId), { blocks });
      setMessage('✅ Configurações salvas com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(`Error saving config ${documentId}:`, error);
      setMessage('❌ Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const updateBlock = (index: number, field: string, value: any) => {
    const newBlocks = [...blocks];
    newBlocks[index] = { ...newBlocks[index], [field]: value };
    setBlocks(newBlocks);
  };

  const addBlock = () => {
    setBlocks([...blocks, { id: Date.now().toString(), title: 'Novo Bloco', icon: 'FileText', content: '' }]);
  };

  const removeBlock = (index: number) => {
    if (!window.confirm('Remover este bloco?')) return;
    const newBlocks = [...blocks];
    newBlocks.splice(index, 1);
    setBlocks(newBlocks);
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    setBlocks(newBlocks);
  };

  if (loading) return <div className="p-4 text-white">Carregando configurações...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">
             Configuração: {title}
           </h2>
        </div>
        <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2 bg-rg-orange text-black font-oswald uppercase tracking-widest transition-colors hover:bg-white hover:text-black rounded-none">
          <FloppyDisk size={20} />
          {saving ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>

      {message && (
        <div className="mb-6 p-4 rounded-md bg-rg-black border border-white/20 text-white font-bold">
          {message}
        </div>
      )}

      <div className="space-y-6">
        {blocks.map((block, index) => (
          <div key={block.id} className="bg-rg-black p-6 border border-white/10 rounded-md">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-rg-orange">Bloco {index + 1}</h3>
              <div className="flex gap-2">
                <button onClick={() => moveBlock(index, 'up')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretUp size={16} /></button>
                <button onClick={() => moveBlock(index, 'down')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretDown size={16} /></button>
                <button onClick={() => removeBlock(index)} className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded"><Trash size={16} /></button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Título do Bloco</label>
                <input 
                  type="text" 
                  value={block.title || ''} 
                  onChange={e => updateBlock(index, 'title', e.target.value)} 
                  className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-rg-orange"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Ícone Phosphor</label>
                <input 
                  type="text" 
                  value={block.icon || ''} 
                  onChange={e => updateBlock(index, 'icon', e.target.value)} 
                  placeholder="Ex: ShieldCheck, TShirt"
                  className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-rg-orange"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs uppercase text-gray-400 mb-1">Conteúdo (Pule linhas para separar parágrafos, inicie com * para subtítulo laranja)</label>
              <CustomWysiwyg value={block.content || ''} onChange={val => updateBlock(index, 'content', val)} minHeight="200px" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Texto do Botão Opcional</label>
                <input 
                  type="text" 
                  value={block.buttonText || ''} 
                  onChange={e => updateBlock(index, 'buttonText', e.target.value)} 
                  placeholder="Deixe em branco para ocultar"
                  className="w-full bg-black border border-white/20 p-2 text-white outline-none focus:border-rg-orange"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Link do Botão Opcional</label>
                <input 
                  type="text" 
                  value={block.buttonLink || ''} 
                  onChange={e => updateBlock(index, 'buttonLink', e.target.value)} 
                  placeholder="/rota ou https://..."
                  className="w-full bg-black border border-white/20 p-2 text-white outline-none focus:border-rg-orange"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        <Button onClick={addBlock} className="flex items-center gap-2 font-oswald tracking-widest text-rg-orange border-rg-orange hover:bg-rg-orange hover:text-black">
          <Plus size={20} />
          Adicionar Novo Bloco
        </Button>
      </div>
    </div>
  );
}
