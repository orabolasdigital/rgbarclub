import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, CheckCircle, FloppyDisk } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export function AdminTributacaoConfig({ onBack }: { onBack: () => void }) {
  const [tributacao, setTributacao] = useState<Record<string, any>>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRefCheck = await getDoc(doc(db, 'system_settings', 'pdv'));
      let dbCats: string[] = [];
      let dbTrib: any = {};
      if (docRefCheck.exists()) {
        dbCats = docRefCheck.data().categorias || [];
        dbTrib = docRefCheck.data().tributacao || {};
      }
      
      const prodSnap = await getDocs(query(collection(db, 'products')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().category).filter(Boolean))) as string[];
      
      const predefinedCats = ["Cervejas", "Refrigerantes", "Doses", "Drinques", "Águas Energéticos", "Serviços", "Coquetéis", "Autorais", "Combos", "Drink", "Toys", "Loja", "Locação", "Barbearia", "Massagem"];
      const combinedCats = Array.from(new Set([...allCats, ...dbCats, ...predefinedCats])).filter(c => c && c.trim() !== '');
      setCategoriasMenu(combinedCats);
      
      const mergedTrib: Record<string, any> = {};
      let needsSave = false;
      for (const cat of combinedCats) {
         if (dbTrib[cat] && dbTrib[cat].ncm !== undefined) {
            mergedTrib[cat] = dbTrib[cat];
         } else {
            mergedTrib[cat] = {ncm: "", cest: "", cfop: "", cstIcms: "", csosn: "", cstPis: "", cstCofins: "", cstIpi: "", cor: "#333333"};
            if (!dbTrib[cat]) needsSave = true;
         }
      }
      setTributacao(mergedTrib);

      if (!docRefCheck.exists() || !docRefCheck.data().tributacao || needsSave) {
        await setDoc(doc(db, 'system_settings', 'pdv'), { tributacao: mergedTrib, categorias: combinedCats }, { merge: true });
      }
      
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const saveConfig = async () => {
    setLoading(true);
    try {
      await setDoc(doc(db, 'system_settings', 'pdv'), {
         tributacao: tributacao,
         categorias: categoriasMenu
      }, { merge: true });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    }
    setLoading(false);
  };

  if (loading) return <div className="p-10 text-white font-barlow">Carregando tributação...</div>;

  return (
    <div className="flex flex-col h-full w-full bg-black">
      <div className="flex flex-col md:flex-row pb-4 justify-between items-start md:items-center border-b border-white/10 mb-6 gap-4">
        <div>
           <div className="flex items-center gap-4">
               <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> VOLTAR AO PAINEL</button>
               <div>
                  <h2 className="font-oswald text-3xl uppercase tracking-widest text-white">Tributação</h2>
               </div>
           </div>
           <p className="text-gray-400 font-barlow text-sm mt-1">Configure NCM, CFOP, CST para todas as categorias de produtos (PDV, Loja, Serviços, etc).</p>
        </div>
        <div className="flex items-center gap-6 text-sm font-barlow">
           <button onClick={saveConfig} disabled={loading} className={`font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 transition-colors shadow-lg ${isSaved ? 'bg-green-500 text-white' : 'bg-[#ff4d00] text-black hover:bg-white'} disabled:opacity-50`}>
              {isSaved ? <CheckCircle /> : <FloppyDisk />} 
              {isSaved ? "Salvo!" : "Salvar Configuração"}
           </button>
        </div>
      </div>

      <div className="-mx-2 md:mx-0 bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 mt-4 flex-grow custom-scrollbar overflow-x-auto min-h-[600px]">
        <div className="overflow-x-auto mb-4">
           <table className="w-full text-left border-collapse min-w-[1200px] font-barlow">
              <thead>
                 <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                     <th className="py-2 px-2 w-[15%]">Categoria</th>
                     <th className="py-2 px-2 w-[40px]">Cor</th>
                     <th className="py-2 px-2 w-[60px] text-center">Comanda</th>
                     <th className="py-2 px-2">NCM</th>
                     <th className="py-2 px-2">CEST</th>
                     <th className="py-2 px-2">CFOP</th>
                     <th className="py-2 px-2">CST ICMS</th>
                     <th className="py-2 px-2">CSOSN</th>
                     <th className="py-2 px-2">CST PIS</th>
                     <th className="py-2 px-2">CST COFINS</th>
                     <th className="py-2 px-2">CST IPI</th>
                     <th className="py-2 px-2 text-center">Ação</th>
                 </tr>
              </thead>
              <tbody>
                 {categoriasMenu.map((cat, idx) => {
                    const trb = tributacao[cat] || {};
                    const setTrb = (field: string, val: string) => {
                       setTributacao(prev => ({...prev, [cat]: {...(prev[cat]||{}), [field]: val}}));
                    };
                    return (
                    <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                        <td className="p-2 text-[11px]">
                           <input type="text" value={cat} onChange={(e) => {
                              const newVal = e.target.value;
                              const newCats = [...categoriasMenu];
                              newCats[idx] = newVal;
                              setCategoriasMenu(newCats);
                              if (newVal !== cat) {
                                setTributacao(prev => {
                                  const newTrib = {...prev};
                                  newTrib[newVal] = newTrib[cat] || {};
                                  delete newTrib[cat];
                                  return newTrib;
                                });
                              }
                           }} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] font-bold text-[#ff4d00] uppercase rounded outline-none focus:border-[#ff4d00]" />
                        </td>
                        <td className="p-1 text-center">
                           <div className="inline-flex w-7 h-7 rounded border border-white/20 overflow-hidden outline-none focus-within:border-[#ff4d00]">
                             <input type="color" value={trb.cor || '#333333'} onChange={e=>setTrb('cor', e.target.value)} title="Cor da Categoria" className="w-[150%] h-[150%] -translate-x-[25%] -translate-y-[25%] cursor-pointer border-0 p-0 m-0" />
                           </div>
                        </td>
                        <td className="p-1 text-center">
                            <input 
                               type="checkbox" 
                               checked={trb.exibirNaComanda !== 'false'} 
                               onChange={e=>setTrb('exibirNaComanda', e.target.checked ? 'true' : 'false')} 
                               className="w-4 h-4 accent-[#ff4d00] cursor-pointer" 
                            />
                         </td>
                         <td className="p-1"><input type="text" value={trb.ncm || ''} onChange={e=>setTrb('ncm', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cest || ''} onChange={e=>setTrb('cest', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cfop || ''} onChange={e=>setTrb('cfop', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cstIcms || ''} onChange={e=>setTrb('cstIcms', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.csosn || ''} onChange={e=>setTrb('csosn', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cstPis || ''} onChange={e=>setTrb('cstPis', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cstCofins || ''} onChange={e=>setTrb('cstCofins', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1"><input type="text" value={trb.cstIpi || ''} onChange={e=>setTrb('cstIpi', e.target.value)} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] rounded outline-none focus:border-[#ff4d00]" /></td>
                        <td className="p-1 text-center"><button onClick={() => {
                            const newCats = categoriasMenu.filter((_, i) => i !== idx);
                            setCategoriasMenu(newCats);
                            setTributacao(prev => {
                               const newTrib = {...prev};
                               delete newTrib[cat];
                               return newTrib;
                            });
                        }} className="text-red-500 hover:text-red-400 p-1"><Trash size={16} /></button></td>
                    </tr>
                 )})}
              </tbody>
           </table>
        </div>
        <div className="flex gap-4 border-t border-white/10 pt-6">
          <button onClick={() => setCategoriasMenu([...categoriasMenu, 'Nova Categoria'])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar Categoria</button>
        </div>
      </div>
    </div>
  );
}
