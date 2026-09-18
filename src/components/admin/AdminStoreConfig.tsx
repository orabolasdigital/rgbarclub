import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, CaretUp, CaretDown } from '@phosphor-icons/react';
import { ImageInput } from './ImageInput';

import { AdminHeader } from './ui/AdminHeader';

const DEFAULT_PRODUCTS = [
  {
    id: 'prod1',
    name: 'Camiseta RG Essential',
    price: 89.90,
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto', 'Branco'],
    images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
    description: 'Camiseta premium com conforto e estilo exclusivo para o club.',
    stock: 10
  },
  {
    id: 'prod2',
    name: 'Camiseta Oversized Glow',
    price: 119.90,
    sizes: ['M', 'G', 'GG', 'XG'],
    colors: ['Preto', 'Laranja'],
    images: ['https://images.unsplash.com/photo-1576566588028-4147f3842f27?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
    description: 'Modelagem oversized com detalhes que brilham na luz negra.',
    stock: 5
  },
  {
    id: 'prod3',
    name: 'Camiseta Classic Logo',
    price: 79.90,
    sizes: ['P', 'M', 'G'],
    colors: ['Preto', 'Branco', 'Cinza'],
    images: ['https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'],
    description: 'A clássica com a nossa estampa padrão, nunca sai de moda.',
    stock: 20
  }
];

export function AdminStoreConfig({ onBack }: { onBack: () => void }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState<any>({});
  const [deletingProductContent, setDeletingProductContent] = useState<number | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'store_products');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProducts(data.products && data.products.length > 0 ? data.products : DEFAULT_PRODUCTS);
        setFormData({
           seoTitle: data.seoTitle || '',
           seoDescription: data.seoDescription || '',
           seoKeywords: data.seoKeywords || '',
           seoImage: data.seoImage || '',
           ogTitle: data.ogTitle || '',
           ogDescription: data.ogDescription || ''
        });
      } else {
        setProducts(DEFAULT_PRODUCTS);
      }
    } catch (error) {
      console.error('Error fetching store config:', error);
      setProducts(DEFAULT_PRODUCTS);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const payload = JSON.parse(JSON.stringify({ 
         products,
         seoTitle: formData.seoTitle || '',
         seoDescription: formData.seoDescription || '',
         seoKeywords: formData.seoKeywords || '',
         seoImage: formData.seoImage || '',
         ogTitle: formData.ogTitle || '',
         ogDescription: formData.ogDescription || ''
      }));
      await setDoc(doc(db, 'system_settings', 'store_products'), payload);
      setMessage('✅ Configuração salva!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('❌ Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    if (!window.confirm('Restaurar produtos padrão?')) return;
    setProducts(DEFAULT_PRODUCTS);
  };

  const addItem = () => {
    setProducts([...products, { id: Date.now().toString(), name: 'Novo Produto', price: 0, stock: 0, sizes: ['M'], colors: ['Preto'], images: [''], description: '' }]);
  };

  const removeItem = (index: number) => {
    setDeletingProductContent(index);
  };
  
  const confirmRemoveItem = () => {
    if (deletingProductContent === null) return;
    const newList = [...products];
    newList.splice(deletingProductContent, 1);
    setProducts(newList);
    setDeletingProductContent(null);
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newList = [...products];
    newList[index] = { ...newList[index], [field]: value };
    setProducts(newList);
  };

  if (loading) return <div className="p-4 text-white">Carregando itens...</div>;

  return (
    <div>
      <AdminHeader title="Produtos Loja" onBack={onBack} onSave={handleSave} saving={saving}>
        <Button onClick={handleRestoreDefaults} disabled={saving} variant="outline" className="px-6 py-2 border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00]/10 rounded-none font-oswald uppercase tracking-widest text-sm transition-colors">
          Restaurar Padrão
        </Button>
      </AdminHeader>

      {message && (
        <div className={`p-4 mb-6 text-sm font-bold rounded ${message.includes('Erro') ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          {message}
        </div>
      )}

      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#ff4d00] mb-4">SEO e Compartilhamento Social (Loja)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder="Loja | RG Bar Club" />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={formData.seoKeywords || ''} onChange={e => setFormData({...formData, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={formData.seoNoindex || false} onChange={e => setFormData({...formData, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#ff4d00] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={formData.ogTitle || ''} onChange={e => setFormData({...formData, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={formData.ogDescription || ''} onChange={e => setFormData({...formData, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#ff4d00] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={formData.seoImage || ''} onChange={(url: string) => setFormData({...formData, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>

      <div className="bg-[#050505] p-6 border border-white/10 mb-8 space-y-4">
        {products.map((item, idx) => (
          <div key={item.id} className="bg-[#111111] p-4 border border-white/10 relative">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="flex-1 space-y-4 pr-12 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Nome Completo</label>
                    <input type="text" value={item.name} onChange={(e) => updateItem(idx, 'name', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Categoria</label>
                    <input type="text" value={item.category || ''} onChange={(e) => updateItem(idx, 'category', e.target.value)} placeholder="Ex: Vestuário, Acessórios" className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço Atual (R$)</label>
                    <input type="number" step="0.01" value={item.price} onChange={(e) => updateItem(idx, 'price', Number(e.target.value))} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Estoque Físico</label>
                    <input type="number" value={item.stock || 0} onChange={(e) => updateItem(idx, 'stock', Number(e.target.value))} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" min="0" />
                  </div>
                  <div>
                     <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço Promocional (R$)</label>
                     <input type="number" step="0.01" value={item.promoPrice || ''} onChange={(e) => updateItem(idx, 'promoPrice', e.target.value ? Number(e.target.value) : undefined)} placeholder="Deixe vazio se não tiver" className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" min="0" />
                  </div>
                  <div>
                     <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Validade da Promoção</label>
                     <input type="date" value={item.promoExpiration || ''} onChange={(e) => updateItem(idx, 'promoExpiration', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">ID da Categoria Tributária</label>
                    <input type="text" value={item.tributacao || ''} onChange={(e) => updateItem(idx, 'tributacao', e.target.value)} placeholder="Opcional" className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Descrição do Produto</label>
                  <textarea value={item.description} onChange={(e) => updateItem(idx, 'description', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm h-20" />
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Fotos (Links URL - separe por vírgula)</label>
                  <input type="text" value={item.images?.join(', ')} onChange={(e) => updateItem(idx, 'images', e.target.value.split(',').map((s: string) => s.trim()))} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" placeholder="URL da imagem..." />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Tamanhos Disponíveis (separe por vírgula)</label>
                    <input type="text" value={item.sizes?.join(', ')} onChange={(e) => updateItem(idx, 'sizes', e.target.value.split(',').map((s: string) => s.trim()))} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" placeholder="P, M, G, GG..." />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Cores Disponíveis (separe por vírgula)</label>
                    <input type="text" value={item.colors?.join(', ')} onChange={(e) => updateItem(idx, 'colors', e.target.value.split(',').map((s: string) => s.trim()))} className="w-full bg-black border border-white/20 focus:border-[#ff4d00] text-white px-3 py-2 text-sm" placeholder="Preto, Branco, Laranja..." />
                  </div>
                </div>
              </div>

              <div className="absolute right-4 top-4 flex flex-col gap-2">
                <button onClick={() => removeItem(idx)} className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded">
                  <Trash />
                </button>
              </div>
            </div>
          </div>
        ))}
        
        <Button onClick={addItem} variant="outline" className="w-full border-dashed border-white/20 text-white hover:text-[#ff4d00] hover:border-[#ff4d00] py-4">
          <Plus size={20} className="mr-2" /> Adicionar Novo Produto
        </Button>
      </div>

      {/* MODAL DE EXCLUSÃO DE PRODUTO */}
      {deletingProductContent !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-xl p-6 w-full max-w-sm flex flex-col items-center text-center shadow-2xl">
             <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-500">
               <Trash size={32} />
             </div>
             <h3 className="font-oswald text-2xl text-white uppercase tracking-wide mb-2">Excluir Produto?</h3>
             <p className="font-barlow text-gray-400 mb-6">Você tem certeza que quer apagar este produto? Essa ação não poderá ser desfeita.</p>
             <div className="flex gap-4 w-full">
               <button onClick={() => setDeletingProductContent(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Cancelar</button>
               <button onClick={confirmRemoveItem} className="flex-1 bg-red-500 hover:bg-red-400 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Sim, Apagar</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
