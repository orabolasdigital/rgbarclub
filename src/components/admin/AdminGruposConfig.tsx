import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export function AdminGruposConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    communities: [] as any[]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'home_config'));
      if (snap.exists()) {
        const data = snap.data();
        let communities = data.communities || [];
        if (communities.length === 0) {
            communities = [
              { title: 'RG AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX', icon: 'whatsapp', status: 'ativo' },
              { title: 'RG MEMBROS SP', link: 'https://chat.whatsapp.com/J0A7i3Gos013Jd50fYUVc7', icon: 'whatsapp', status: 'ativo' }
            ];
        }
        setFormData({
          communities: communities.map((c: any) => ({
            ...c,
            status: c.status !== undefined ? c.status : 'ativo'
          }))
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = JSON.parse(JSON.stringify(formData.communities));
      await setDoc(doc(db, 'settings', 'home_config'), {
        communities: payload
      }, { merge: true });
      alert('Grupos salvos com sucesso!');
    } catch (e) {
      alert('Erro ao salvar grupos.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddField = () => {
    setFormData({
      communities: [
        ...formData.communities,
        { title: '', link: '', icon: 'whatsapp', status: 'ativo' }
      ]
    });
  };

  const handleRemoveField = (index: number) => {
    setFormData({
      communities: formData.communities.filter((_, idx) => idx !== index)
    });
  };

  const handleChange = (index: number, key: string, value: any) => {
    const newList = [...formData.communities];
    newList[index] = { ...newList[index], [key]: value };
    setFormData({ communities: newList });
  };

  if (loading) return <div className="p-4 text-[#ff4d00] animate-pulse">Carregando grupos...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="overflow-x-auto border border-white/10 bg-black">
        <table className="w-full border-collapse text-left text-white font-barlow text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#0A0A0A] font-oswald text-xs uppercase tracking-widest text-[#ff4d00]">
              <th className="p-3 border-r border-white/10 min-w-[200px]">Nome</th>
              <th className="p-3 border-r border-white/10 min-w-[250px]">Link</th>
              <th className="p-3 border-r border-white/10 min-w-[150px]">Tipo/Plataforma</th>
              <th className="p-3 border-r border-white/10 min-w-[180px]">Ícone</th>
              <th className="p-3 border-r border-white/10 min-w-[100px] text-center">Status</th>
              <th className="p-2 text-center w-12"></th>
            </tr>
          </thead>
          <tbody>
            {formData.communities.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500 font-barlow">
                  Nenhum grupo ou comunidade configurado. Clique em "+ Adicionar Grupo" para criar um.
                </td>
              </tr>
            ) : (
              formData.communities.map((c, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                  <td className="p-1 border-r border-white/10">
                    <input 
                      type="text" 
                      value={c.title || ''} 
                      onChange={e => handleChange(i, 'title', e.target.value)} 
                      placeholder="Nome do Grupo"
                      className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 focus:bg-white/5 transition-colors"
                    />
                  </td>
                  <td className="p-1 border-r border-white/10">
                    <input 
                      type="text" 
                      value={c.link || ''} 
                      onChange={e => handleChange(i, 'link', e.target.value)} 
                      placeholder="https://chat.whatsapp.com/..."
                      className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 text-xs focus:bg-white/5 transition-colors font-mono"
                    />
                  </td>
                  <td className="p-1 border-r border-white/10">
                    <select 
                      value={c.platform || c.icon || 'whatsapp'} 
                      onChange={e => {
                        handleChange(i, 'platform', e.target.value);
                        if (['whatsapp', 'telegram', 'instagram', 'twitter', 'facebook', 'users'].includes(e.target.value)) {
                           handleChange(i, 'icon', e.target.value);
                        }
                      }}
                      className="w-full bg-black border border-white/10 text-white p-1.5 text-xs outline-none focus:border-[#ff4d00]"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="telegram">Telegram</option>
                      <option value="instagram">Instagram</option>
                      <option value="twitter">Twitter / X</option>
                      <option value="facebook">Facebook</option>
                      <option value="comunidade">Comunidade Geral</option>
                      <option value="site">Site/Portal</option>
                    </select>
                  </td>
                  <td className="p-1 border-r border-white/10">
                    <div className="flex items-center gap-2 px-2">
                      <span className="text-xl text-[#ff4d00] font-bold shrink-0">
                        {c.icon === 'whatsapp' && <i className="ph ph-whatsapp-logo"></i>}
                        {c.icon === 'telegram' && <i className="ph ph-paper-plane"></i>}
                        {c.icon === 'instagram' && <i className="ph ph-instagram-logo"></i>}
                        {c.icon === 'twitter' && <i className="ph ph-twitter-logo"></i>}
                        {c.icon === 'facebook' && <i className="ph ph-facebook-logo"></i>}
                        {c.icon === 'calendar' && <i className="ph ph-calendar-blank"></i>}
                        {c.icon === 'chat' && <i className="ph ph-chat-circle-dots"></i>}
                        {c.icon === 'users' && <i className="ph ph-users-three"></i>}
                      </span>
                      <select 
                        value={c.icon || 'whatsapp'} 
                        onChange={e => handleChange(i, 'icon', e.target.value)}
                        className="bg-black border border-white/10 text-white p-1 text-xs outline-none focus:border-[#ff4d00] flex-1"
                      >
                        <option value="whatsapp">💬 WhatsApp</option>
                        <option value="telegram">✈️ Telegram</option>
                        <option value="instagram">📸 Instagram</option>
                        <option value="twitter">🐦 Twitter / X</option>
                        <option value="facebook">👤 Facebook</option>
                        <option value="calendar">🗓️ Agenda</option>
                        <option value="chat">💬 Chat</option>
                        <option value="users">👥 Link Geral</option>
                      </select>
                    </div>
                  </td>
                  <td className="p-1 border-r border-white/10 text-center">
                    <select 
                      value={c.status || 'ativo'} 
                      onChange={e => handleChange(i, 'status', e.target.value)}
                      className="bg-black border border-white/10 text-white p-1 text-xs outline-none focus:border-[#ff4d00] mx-auto block"
                    >
                      <option value="ativo">🟢 Ativo</option>
                      <option value="inativo">🔴 Inativo</option>
                    </select>
                  </td>
                  <td className="p-2 text-center">
                    <button 
                      type="button" 
                      onClick={() => handleRemoveField(i)} 
                      title="Excluir"
                      className="text-red-500 hover:text-red-400 transition-colors p-1"
                    >
                      <i className="ph ph-trash text-lg"></i>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <button 
          type="button" 
          onClick={handleAddField} 
          className="bg-black hover:bg-white/5 border border-white/15 text-[#ff4d00] font-oswald text-xs uppercase tracking-wider px-4 py-2.5 transition-all flex items-center gap-2 cursor-pointer self-start"
        >
          <i className="ph ph-plus-circle text-base"></i> Adicionar Grupo
        </button>

        <button 
          type="submit" 
          className="bg-[#ff4d00] text-black font-oswald font-bold px-8 py-3 uppercase tracking-widest hover:bg-white transition-all flex items-center gap-2 cursor-pointer"
          disabled={saving}
        >
          {saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <i className="ph ph-floppy-disk text-xl"></i>}
          {saving ? 'Salvando...' : 'Salvar Grupos'}
        </button>
      </div>
    </form>
  );
}
