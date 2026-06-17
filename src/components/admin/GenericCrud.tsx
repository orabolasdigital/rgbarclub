import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, setDoc, deleteDoc, orderBy, addDoc } from 'firebase/firestore';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { CustomWysiwyg } from './CustomWysiwyg';

export interface CrudField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'richtext' | 'number' | 'date' | 'select' | 'image';
  required?: boolean;
  options?: { value: string, label: string }[];
}

export interface CrudSchema {
  collectionName: string;
  title: string;
  fields: CrudField[];
}

export function GenericCrud({ schema, onBack }: { schema: CrudSchema, onBack: () => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchItems();
  }, [schema]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, schema.collectionName), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
      console.error(e);
      // Fallback without orderBy in case index is missing
      try {
         const snapshot = await getDocs(collection(db, schema.collectionName));
         setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
         console.error("Fallback fetch error:", err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormData({});
    setEditingItem({ id: 'new' });
  };

  const handleEdit = (item: any) => {
    setFormData(item);
    setEditingItem(item);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este item?')) {
      await deleteDoc(doc(db, schema.collectionName, id));
      fetchItems();
    }
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                  height = Math.round((height * MAX_SIZE) / width);
                  width = MAX_SIZE;
              } else {
                  width = Math.round((width * MAX_SIZE) / height);
                  height = MAX_SIZE;
              }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Erro no Canvas'));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem no canvas'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(prev => ({ ...prev, [fieldName]: true }));
    try {
      // 1. Convert to WebP
      const webpBase64 = await convertToWebP(file);
      
      // 2. Upload to Firebase Storage
      const storagePath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, storagePath);
      
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);

      // 3. Register in Media Library collection
      const originalName = file.name.split('.')[0] || 'Imagem Sem Nome';
      await addDoc(collection(db, 'media'), {
        name: originalName,
        url: downloadUrl,
        storagePath: storagePath,
        createdAt: Date.now()
      });
      
      // Update form field
      setFormData(prev => ({ ...prev, [fieldName]: downloadUrl }));
    } catch (e) {
      console.error(e);
      alert("Erro no upload (Storage). Verifique as regras do firebase ou formato do arquivo.");
    } finally {
      setUploadingImage(prev => ({ ...prev, [fieldName]: false }));
      if (event.target) event.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = editingItem.id === 'new';
      const docId = isNew ? generateId() : editingItem.id;
      
      const payload = { ...formData };
      
      // Ensure numbers are typed as numbers
      schema.fields.forEach(f => {
        if (f.type === 'number' && payload[f.name]) {
          payload[f.name] = Number(payload[f.name]);
        }
      });

      // Se for a coleção de guias, gera slug e salva histórico
      if (schema.collectionName === 'guides' && payload.title) {
         const slug = payload.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
         payload.slug = slug;
         if (!isNew && editingItem.slug && editingItem.slug !== slug) {
            // Se mudou o slug, guarda o antigo
            const hist = Array.isArray(editingItem.slugHistory) ? [...editingItem.slugHistory] : [];
            if (!hist.includes(editingItem.slug)) {
               hist.push(editingItem.slug);
            }
            payload.slugHistory = hist;
         }
      }

      if (isNew) {
        payload.createdAt = Date.now();
        // Add random author/creator for bypassing auth rules while in test
        payload.createdBy = 'admin'; 
        payload.authorId = 'admin';
      } else {
        payload.updatedAt = Date.now();
      }

      await setDoc(doc(db, schema.collectionName, docId), payload, { merge: true });
      setEditingItem(null);
      fetchItems();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const generateId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  if (editingItem) {
    return (
      <div className="w-full">
        <div className="flex items-center gap-4 mb-8">
           <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-white transition-colors">
              <i className="ph ph-arrow-left text-2xl"></i>
           </button>
           <h2 className="font-oswald text-2xl md:text-3xl text-white uppercase">{editingItem.id === 'new' ? 'Adicionar' : 'Editar'} - {schema.title}</h2>
        </div>
        
        <form onSubmit={handleSave} className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 flex flex-col gap-6">
           {schema.fields.map(field => (
             <div key={field.name} className="flex flex-col gap-2">
                <label className="font-oswald text-gray-400 uppercase tracking-widest text-sm">{field.label} {field.required && '*'}</label>
                {field.type === 'textarea' ? (
                  <textarea 
                    value={formData[field.name] || ''} 
                    onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                    required={field.required}
                    className="bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none min-h-[150px]"
                  />
                ) : field.type === 'richtext' ? (
                  <CustomWysiwyg value={formData[field.name] || ''} onChange={val => setFormData({ ...formData, [field.name]: val })} />
                ) : field.type === 'select' ? (
                  <select
                    value={formData[field.name] || ''} 
                    onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                    required={field.required}
                    className="bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none"
                  >
                    <option value="">Selecione...</option>
                    {field.options?.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : field.type === 'image' ? (
                  <div className="flex flex-col gap-3">
                     {formData[field.name] && (
                       <div className="w-32 h-32 bg-black border border-white/20 p-1 flex items-center justify-center">
                          <img src={formData[field.name]} alt="Preview" className="max-w-full max-h-full object-contain" />
                       </div>
                     )}
                     <div className="flex items-center gap-4">
                       <input 
                         type="file" 
                         accept="image/*" 
                         id={`upload-${field.name}`} 
                         className="hidden" 
                         onChange={e => handleImageUpload(e, field.name)} 
                         disabled={uploadingImage[field.name]} 
                       />
                       <label 
                         htmlFor={`upload-${field.name}`} 
                         className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold cursor-pointer"
                       >
                         {uploadingImage[field.name] ? (
                           <><i className="ph ph-spinner animate-spin"></i> Convertendo e Enviando...</>
                         ) : (
                           <><i className="ph ph-upload-simple"></i> Enviar Imagem (WebP)</>
                         )}
                       </label>
                       {/* Optional text input fallback for manual URL pasting */}
                       <input 
                         type="text" 
                         placeholder="Ou insira a URL..."
                         value={formData[field.name] || ''} 
                         onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                         className="flex-1 bg-black border border-white/20 p-2 text-white text-xs font-barlow focus:border-[#ff4d00] outline-none"
                       />
                     </div>
                  </div>
                ) : (
                  <input 
                    type={field.type}
                    value={formData[field.name] || ''} 
                    onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                    required={field.required}
                    step={field.type === 'number' ? '0.01' : undefined}
                    className="bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#ff4d00] outline-none"
                  />
                )}
             </div>
           ))}
           <div className="flex gap-4 mt-4">
              <button disabled={saving} type="submit" className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold disabled:opacity-50">
                 {saving ? 'Salvando...' : 'Salvar'}
              </button>
              <button disabled={saving} type="button" onClick={() => setEditingItem(null)} className="border-2 border-white/50 text-white/50 bg-black hover:bg-white hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold disabled:opacity-50">
                 Cancelar
              </button>
           </div>
        </form>
      </div>
    );
  }

  const exportToCSV = () => {
    if (items.length === 0) return;
    const headers = schema.fields.map(f => f.label);
    const rows = items.map(item => schema.fields.map(f => {
       const val = item[f.name] || '';
       return `"${String(val).replace(/"/g, '""')}"`;
    }).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${schema.collectionName}_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
           <h2 className="font-oswald text-3xl md:text-3xl text-white uppercase tracking-wide">{schema.title}</h2>
        </div>
        <div className="flex items-center gap-4">
           {items.length > 0 && (
             <button onClick={exportToCSV} className="btn-admin-secondary">
                <i className="ph ph-download-simple text-lg"></i> Exportar CSV
             </button>
           )}
           <button onClick={handleAddNew} className="btn-admin-secondary">
              <i className="ph ph-plus-circle text-lg"></i> Adicionar Novo
           </button>
        </div>
      </div>

      {loading ? (
        <div className="font-oswald text-[#ff4d00] animate-pulse">CARREGANDO...</div>
      ) : items.length === 0 ? (
        <div className="text-gray-500 font-barlow border border-white/5 bg-[#050505] p-8 text-center">Nenhum item cadastrado.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map(item => (
            <div key={item.id} className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/30 transition-colors">
               <div className="flex-1">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase">{item.title || item.name || item.value || 'Item sem título'}</h3>
                  {(item.date || item.category || item.price) && (
                     <p className="font-oswald text-gray-500 text-sm tracking-widest uppercase mt-1">
                       {item.date} {item.category && `| ${item.category}`} {item.price && `| R$ ${item.price}`}
                     </p>
                  )}
               </div>
               <div className="flex items-center gap-3 w-full md:w-auto">
                  <button onClick={() => handleEdit(item)} className="border border-[#ff4d00] text-[#ff4d00] hover:bg-[#ff4d00] hover:text-black transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold flex-1 md:flex-none">
                     Editar
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="border-2 border-red-500 text-red-500 bg-black hover:bg-red-500 hover:text-white transition-colors px-4 py-2 flex items-center justify-center gap-2 font-barlow tracking-widest text-sm uppercase font-bold flex-1 md:flex-none">
                     Excluir
                  </button>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
