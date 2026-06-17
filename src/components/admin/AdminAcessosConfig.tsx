import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';

type AccessModule = 'operacoes' | 'servicos' | 'configuracoes' | 'paginas';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  password?: string; // Stored here just for display? In real world, auth handles this, but the user says "what I will register here: the login and password... and leave blank for now".
  role: 'admin' | 'custom';
  accessLevels: AccessModule[];
}

export function AdminAcessosConfig({ onBack }: { onBack: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<AdminUser>>({
    name: '', email: '', password: '', role: 'custom', accessLevels: []
  });
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'admin_users'));
      let fetched = snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminUser));
      
      const keepNames = ['anderson', 'marcelo', 'freela', 'suporte'];
      const finalUsers = [];
      
      let hasSuporte = false;
      let hasAnderson = false;
      let hasMarcelo = false;
      let hasFreela = false;

      for (const u of fetched) {
         const normalName = (u.name || '').toLowerCase();
         // Any variation of orabolas / hora bolas should be deleted
         if (normalName.includes('orabolas') || normalName.includes('hora bolas')) {
            await deleteDoc(doc(db, 'admin_users', u.id));
            continue;
         }

         let valid = false;
         for (const kn of keepNames) {
            if (normalName.includes(kn)) {
               valid = true;
               if (kn === 'suporte') hasSuporte = true;
               if (kn === 'anderson') hasAnderson = true;
               if (kn === 'marcelo') hasMarcelo = true;
               if (kn === 'freela') hasFreela = true;
               break;
            }
         }
         if (!valid) {
            await deleteDoc(doc(db, 'admin_users', u.id));
         } else {
            finalUsers.push(u);
         }
      }
      
      // Enforce creation of Suporte user if it doesn't exist
      if (!hasSuporte) {
        const docRef = await addDoc(collection(db, 'admin_users'), {
           name: 'Suporte',
           email: 'orabolasdigital',
           password: '2000&Trinta5',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
           createdAt: serverTimestamp()
        });
        finalUsers.push({
           id: docRef.id,
           name: 'Suporte',
           email: 'orabolasdigital',
           password: '2000&Trinta5',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas']
        } as AdminUser);
      }

      // Enforce creation of Anderson if it doesn't exist
      if (!hasAnderson) {
        const docRef = await addDoc(collection(db, 'admin_users'), {
           name: 'ANDERSON',
           email: 'anderson@rgbarclub.com.br',
           password: 'anderson',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
           createdAt: serverTimestamp()
        });
        finalUsers.push({
           id: docRef.id,
           name: 'ANDERSON',
           email: 'anderson@rgbarclub.com.br',
           password: 'anderson',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas']
        } as AdminUser);
      }

      // Enforce creation of Marcelo if it doesn't exist
      if (!hasMarcelo) {
        const docRef = await addDoc(collection(db, 'admin_users'), {
           name: 'MARCELO',
           email: 'marcelo@rgbarclub.com.br',
           password: 'marcelo',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
           createdAt: serverTimestamp()
        });
        finalUsers.push({
           id: docRef.id,
           name: 'MARCELO',
           email: 'marcelo@rgbarclub.com.br',
           password: 'marcelo',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas']
        } as AdminUser);
      }

      // Enforce creation of Freela if it doesn't exist
      if (!hasFreela) {
        const docRef = await addDoc(collection(db, 'admin_users'), {
           name: 'FREELA',
           email: 'freela@rgbarclub.com.br',
           password: 'freela',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
           createdAt: serverTimestamp()
        });
        finalUsers.push({
           id: docRef.id,
           name: 'FREELA',
           email: 'freela@rgbarclub.com.br',
           password: 'freela',
           role: 'admin',
           accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas']
        } as AdminUser);
      }

      const seen = new Set();
      const deduplicatedUsers = [];
      for (const u of finalUsers) {
         let normalName = u.name.toLowerCase();
         if (!seen.has(normalName)) {
            seen.add(normalName);
            // enforce correct email/pwd for suporte
            if (normalName === 'suporte') {
               if (u.email !== 'orabolasdigital' || u.password !== '2000&Trinta5') {
                  await updateDoc(doc(db, 'admin_users', u.id), { email: 'orabolasdigital', password: '2000&Trinta5', role: 'admin' });
                  u.email = 'orabolasdigital';
                  u.password = '2000&Trinta5';
                  u.role = 'admin';
               }
            } else if (normalName.includes('anderson')) {
               if (u.password !== 'anderson') {
                  await updateDoc(doc(db, 'admin_users', u.id), { password: 'anderson' });
                  u.password = 'anderson';
               }
            } else if (normalName.includes('marcelo')) {
               if (u.password !== 'marcelo') {
                  await updateDoc(doc(db, 'admin_users', u.id), { password: 'marcelo' });
                  u.password = 'marcelo';
               }
            } else if (normalName.includes('freela')) {
               if (u.password !== 'freela') {
                  await updateDoc(doc(db, 'admin_users', u.id), { password: 'freela' });
                  u.password = 'freela';
               }
            }
            deduplicatedUsers.push(u);
         } else {
            await deleteDoc(doc(db, 'admin_users', u.id));
         }
      }
      
      setUsers(deduplicatedUsers);
    } catch(e) {
       console.error("Error fetching users", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
         if (formData.role === 'admin') {
           // ensure admin has all access
           formData.accessLevels = ['operacoes', 'servicos', 'configuracoes', 'paginas'];
         }
         await updateDoc(doc(db, 'admin_users', editingId), formData);
      } else {
         await addDoc(collection(db, 'admin_users'), { ...formData, createdAt: serverTimestamp() });
      }
      setIsEditing(false);
      setEditingId(null);
      setFormData({ name: '', email: '', password: '', role: 'custom', accessLevels: [] });
      fetchUsers();
    } catch(e) {
      console.error(e);
      alert("Erro ao salvar usuário.");
    }
  };

  const handleDelete = async (id: string, role: string) => {
    if (role === 'admin') {
      alert("Não é possível excluir o Administrador principal.");
      return;
    }
    if (!window.confirm("Deseja realmente remover este acesso?")) return;
    try {
      await deleteDoc(doc(db, 'admin_users', id));
      fetchUsers();
    } catch(e) {
      console.error(e);
      alert("Erro ao excluir usuário.");
    }
  };

  const editUser = (user: AdminUser) => {
    setFormData({
      name: user.name,
      email: user.email || '',
      password: user.password || '',
      role: user.role,
      accessLevels: user.accessLevels || []
    });
    setEditingId(user.id);
    setIsEditing(true);
  };

  const toggleAccess = (module: AccessModule) => {
    setFormData(prev => {
       const current = prev.accessLevels || [];
       if (current.includes(module)) {
         return { ...prev, accessLevels: current.filter(m => m !== module) };
       } else {
         return { ...prev, accessLevels: [...current, module] };
       }
    });
  };

  const modules: { id: AccessModule, label: string }[] = [
    { id: 'operacoes', label: 'Operações' },
    { id: 'servicos', label: 'Fluxos' },
    { id: 'configuracoes', label: 'Configurações' },
    { id: 'paginas', label: 'Páginas' }
  ];

  const currentUsername = sessionStorage.getItem("adminUsername");
  const isGlobalAdmin = currentUsername === "orabolasdigital";
  const sessionUser = users.find(u => u.email === currentUsername || u.name === currentUsername);
  const hasConfig = isGlobalAdmin || sessionUser?.accessLevels?.includes('configuracoes');

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 animate-in slide-in-from-bottom-4">
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
          <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">Acessos</h2>
        </div>
      </div>

      {!isEditing ? (
        <>
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-oswald text-white uppercase tracking-widest">Usuários Cadastrados</h3>
            {hasConfig && (
              <button onClick={() => { setFormData({ name: '', email: '', password: '', role: 'custom', accessLevels: [] }); setEditingId(null); setIsEditing(true); }} className="bg-[#ff4d00] text-black px-4 py-2 font-oswald uppercase tracking-widest text-sm hover:scale-105 transition-transform flex items-center gap-2">
                <i className="ph ph-plus"></i> Novo Usuário
              </button>
            )}
          </div>
          
          {loading ? (
             <div className="text-center py-10"><i className="ph ph-spinner animate-spin text-3xl text-[#ff4d00]"></i></div>
          ) : (
            <div className="overflow-x-auto overflow-y-auto max-h-[70vh] rounded border border-white/10">
               <table className="w-full text-left border-collapse relative">
                 <thead className="bg-[#111] sticky top-0 z-20 shadow-md">
                   <tr className="border-b border-white/10 text-xs font-oswald tracking-widest text-gray-500 uppercase">
                     <th className="py-3 px-4 w-1/4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('name')}>Nome <span className={sortConfig?.key === 'name' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-4 w-1/4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>Login (E-mail) <span className={sortConfig?.key === 'email' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-4 sticky top-0 bg-[#111] z-10">Senha</th>
                     <th className="py-3 px-4 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('role')}>Nível de Acesso <span className={sortConfig?.key === 'role' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'role' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     {hasConfig && <th className="py-3 px-4 text-right sticky top-0 bg-[#111] z-10">Ações</th>}
                   </tr>
                 </thead>
                 <tbody className="text-sm font-barlow text-gray-300">
                    {(() => {
                       let sorted = [...users];
                       if (sortConfig) {
                          sorted.sort((a,b) => {
                             let aVal, bVal;
                             if (sortConfig.key === 'role') {
                                 aVal = a.role === 'admin' ? 1 : 0;
                                 bVal = b.role === 'admin' ? 1 : 0;
                             } else {
                                 aVal = ((a as any)[sortConfig.key] || '').toLowerCase();
                                 bVal = ((b as any)[sortConfig.key] || '').toLowerCase();
                             }
                             if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
                             if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
                             return 0;
                          });
                       }
                       return sorted.map(u => {
                          const isSuporte = u.name.toLowerCase() === 'suporte';
                          const displayName = isSuporte ? "SUPORTE" : u.name;
                          const displayEmail = isSuporte ? "ORABOLAS DIGITAL" : u.email;
                          const displayRole = isSuporte ? "Proprietário" : "Administrador (Total)";
                          
                          return (
                           <tr key={u.id} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${isSuporte ? 'cursor-pointer' : ''}`} onClick={() => {
                               if (isSuporte) {
                                   window.open('https://wa.me/5511980295452', '_blank');
                               }
                           }}>
                              <td className="py-4 px-4 font-bold text-white">{displayName}</td>
                              <td className="py-4 px-4 text-gray-500">{displayEmail || <span className="italic text-gray-600">Não definido</span>}</td>
                              <td className="py-4 px-4 text-gray-500">{u.password ? '••••••••' : <span className="italic text-gray-600">Não definida</span>}</td>
                              <td className="py-4 px-4">
                                 {u.role === 'admin' ? (
                                    <span className="text-[#ff4d00] uppercase font-oswald text-[10px] tracking-widest border border-[#ff4d00]/30 bg-[#ff4d00]/10 px-2 py-1 rounded">{displayRole}</span>
                                 ) : (
                                    <div className="flex gap-2 flex-wrap">
                                       {u.accessLevels && u.accessLevels.length > 0 ? u.accessLevels.map(lvl => (
                                         <span key={lvl} className="text-white uppercase font-oswald text-[10px] tracking-widest border border-white/20 bg-white/5 px-2 py-1 rounded">
                                           {modules.find(m => m.id === lvl)?.label}
                                         </span>
                                       )) : <span className="text-gray-500 text-xs italic">Sem acessos</span>}
                                    </div>
                                 )}
                              </td>
                              {hasConfig && (
                                <td className="py-4 px-4 text-right space-x-3">
                                   {!isSuporte && (
                                      <>
                                         <button onClick={(e) => { e.stopPropagation(); editUser(u); }} className="text-blue-500 hover:text-white transition-colors" title="Editar"><i className="ph ph-pencil-simple text-xl"></i></button>
                                         {u.role !== 'admin' && (
                                           <button onClick={(e) => { e.stopPropagation(); handleDelete(u.id, u.role); }} className="text-rose-500 hover:text-white transition-colors" title="Remover"><i className="ph ph-trash text-xl"></i></button>
                                         )}
                                      </>
                                   )}
                                </td>
                              )}
                           </tr>
                          );
                       });
                    })()}
                 </tbody>
               </table>
            </div>
          )}
        </>
      ) : (
        <div className="bg-[#111111] border border-white/5 p-6 rounded relative">
           <button onClick={() => setIsEditing(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <i className="ph ph-arrow-left text-xl"></i> Voltar
           </button>
           <h3 className="font-oswald text-white uppercase tracking-widest mb-6 border-b border-white/10 pb-2">{editingId ? 'Editar Usuário' : 'Novo Usuário'}</h3>
           
           <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Nome do Usuário</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow disabled:opacity-50"
                      disabled={formData.role === 'admin' && editingId !== null}
                    />
                 </div>
                 <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Login (E-mail)</label>
                    <input 
                      type="email" 
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow"
                      placeholder="Deixe em branco para definir depois"
                    />
                 </div>
                 <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Senha de Acesso</label>
                    <input 
                      type="text" 
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow"
                      placeholder="Deixe em branco para definir depois"
                    />
                 </div>
                 <div>
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Tipo de Conta</label>
                    <select 
                      value={formData.role} 
                      onChange={e => setFormData({...formData, role: e.target.value as any})}
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#ff4d00] outline-none font-barlow disabled:opacity-50"
                      disabled={formData.role === 'admin' && editingId !== null}
                    >
                       <option value="custom">Personalizado (Níveis Específicos)</option>
                       <option value="admin">Administrador Global (Acesso Total)</option>
                    </select>
                 </div>
              </div>

              {formData.role !== 'admin' && (
                 <div className="pt-4 border-t border-white/5">
                    <label className="block text-gray-400 font-oswald uppercase text-xs mb-4 tracking-widest">Níveis de Permissão</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                       {modules.map(mod => (
                         <label key={mod.id} className={`flex items-center gap-3 p-4 border rounded cursor-pointer transition-colors ${formData.accessLevels?.includes(mod.id) ? 'bg-[#ff4d00]/10 border-[#ff4d00] text-white' : 'bg-black border-white/10 text-gray-500 hover:border-white/30'}`}>
                            <input 
                              type="checkbox" 
                              className="accent-[#ff4d00] w-4 h-4"
                              checked={formData.accessLevels?.includes(mod.id)}
                              onChange={() => toggleAccess(mod.id)}
                            />
                            <span className="font-oswald uppercase tracking-widest text-sm">{mod.label}</span>
                         </label>
                       ))}
                    </div>
                 </div>
              )}

              <div className="flex justify-end pt-6 border-t border-white/5">
                  <button type="submit" className="bg-[#ff4d00] text-black px-8 py-3 font-oswald font-bold uppercase tracking-widest text-sm hover:scale-105 transition-transform flex items-center gap-2">
                     <i className="ph-fill ph-check-circle text-lg"></i> Salvar Acessos
                  </button>
              </div>
           </form>
        </div>
      )}
    </div>
  );
}
