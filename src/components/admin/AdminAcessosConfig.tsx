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

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'admin_users'));
      let fetched = snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminUser));
      
      const keepNames = ['Anderson', 'Orabolas', 'Marcelo', 'Freela', 'Hora Bolas'];
      const finalUsers = [];
      
      for (const u of fetched) {
         let valid = false;
         for (const kn of keepNames) {
            if (u.name.toLowerCase().includes(kn.toLowerCase())) {
               valid = true;
               break;
            }
         }
         if (!valid) {
            await deleteDoc(doc(db, 'admin_users', u.id));
         } else {
            finalUsers.push(u);
         }
      }
      
      const seen = new Set();
      const deduplicatedUsers = [];
      for (const u of finalUsers) {
         let normalName = u.name.toLowerCase();
         if (normalName.includes('hora bolas')) normalName = 'orabolas';
         if (!seen.has(normalName)) {
            seen.add(normalName);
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
    { id: 'servicos', label: 'Serviços' },
    { id: 'configuracoes', label: 'Configurações' },
    { id: 'paginas', label: 'Páginas' }
  ];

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
            <button onClick={() => { setFormData({ name: '', email: '', password: '', role: 'custom', accessLevels: [] }); setEditingId(null); setIsEditing(true); }} className="bg-[#ff4d00] text-black px-4 py-2 font-oswald uppercase tracking-widest text-sm hover:scale-105 transition-transform flex items-center gap-2">
              <i className="ph ph-plus"></i> Novo Usuário
            </button>
          </div>
          
          {loading ? (
             <div className="text-center py-10"><i className="ph ph-spinner animate-spin text-3xl text-[#ff4d00]"></i></div>
          ) : (
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="border-b border-white/10 text-xs font-oswald tracking-widest text-gray-500 uppercase">
                     <th className="py-3 px-4 w-1/4">Nome</th>
                     <th className="py-3 px-4 w-1/4">Login (E-mail)</th>
                     <th className="py-3 px-4">Senha</th>
                     <th className="py-3 px-4">Nível de Acesso</th>
                     <th className="py-3 px-4 text-right">Ações</th>
                   </tr>
                 </thead>
                 <tbody className="text-sm font-barlow text-gray-300">
                    {users.map(u => (
                       <tr key={u.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-4 px-4 font-bold text-white">{u.name}</td>
                          <td className="py-4 px-4 text-gray-500">{u.email || <span className="italic text-gray-600">Não definido</span>}</td>
                          <td className="py-4 px-4 text-gray-500">{u.password ? '••••••••' : <span className="italic text-gray-600">Não definida</span>}</td>
                          <td className="py-4 px-4">
                             {u.role === 'admin' ? (
                                <span className="text-[#ff4d00] uppercase font-oswald text-[10px] tracking-widest border border-[#ff4d00]/30 bg-[#ff4d00]/10 px-2 py-1 rounded">Administrador (Total)</span>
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
                          <td className="py-4 px-4 text-right space-x-3">
                             <button onClick={() => editUser(u)} className="text-blue-500 hover:text-white transition-colors" title="Editar"><i className="ph ph-pencil-simple text-xl"></i></button>
                             {u.role !== 'admin' && (
                               <button onClick={() => handleDelete(u.id, u.role)} className="text-rose-500 hover:text-white transition-colors" title="Remover"><i className="ph ph-trash text-xl"></i></button>
                             )}
                          </td>
                       </tr>
                    ))}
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
