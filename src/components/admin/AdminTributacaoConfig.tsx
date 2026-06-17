import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, CheckCircle, FloppyDisk } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export function AdminTributacaoConfig({ onBack }: { onBack: () => void }) {
  const [tributacao, setTributacao] = useState<Record<string, any>>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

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
      
      const predefinedCats = ["Cervejas", "Refrigerantes", "Drinks", "Doses", "Coquetéis", "Águas", "Energéticos", "Serviços", "Toys", "Combos", "Autorais", "Loja", "Locação", "Barbearia", "Massagem"];
      const combinedCats = Array.from(new Set([...allCats, ...dbCats, ...predefinedCats])).filter(c => c && c.trim() !== '');
      setCategoriasMenu(combinedCats);
      
      const mergedTrib: Record<string, any> = {};
      let needsSave = false;
      for (const cat of combinedCats) {
         if (dbTrib[cat] && dbTrib[cat].ncm !== undefined) {
            mergedTrib[cat] = dbTrib[cat];
         } else {
            mergedTrib[cat] = {
               ncm: "0000.00.00", 
               cest: "00.000.00", 
               cfop: "5102", 
               cstIcms: "102", 
               csosn: "102", 
               cstPis: "49", 
               cstCofins: "49", 
               cstIpi: "99",
               exibirNaComanda: "true"
            };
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

      <div className="-mx-2 md:mx-0 bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 mt-4 flex-grow custom-scrollbar overflow-x-auto overflow-y-auto max-h-[70vh]">
        <div className="overflow-x-auto mb-4">
           <table className="w-full text-left border-collapse min-w-[1200px] font-barlow relative">
              <thead className="bg-[#111] sticky top-0 z-20 shadow-md">
                 <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-400 tracking-widest">
                     <th className="py-3 px-2 w-[15%] cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cat')}>Categoria <span className={sortConfig?.key === 'cat' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cat' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 w-[60px] text-center cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('exibir')}>Comanda <span className={sortConfig?.key === 'exibir' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'exibir' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ncm')}>NCM <span className={sortConfig?.key === 'ncm' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'ncm' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cest')}>CEST <span className={sortConfig?.key === 'cest' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cest' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cfop')}>CFOP <span className={sortConfig?.key === 'cfop' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cfop' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstIcms')}>CST ICMS <span className={sortConfig?.key === 'cstIcms' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cstIcms' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('csosn')}>CSOSN <span className={sortConfig?.key === 'csosn' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'csosn' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstPis')}>CST PIS <span className={sortConfig?.key === 'cstPis' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cstPis' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstCofins')}>CST COFINS <span className={sortConfig?.key === 'cstCofins' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cstCofins' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                     <th className="py-3 px-2 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstIpi')}>CST IPI <span className={sortConfig?.key === 'cstIpi' ? "text-[#ff4d00] ml-1" : "text-[#ff4d00]/30 ml-1"}>{sortConfig?.key === 'cstIpi' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></th>
                 </tr>
              </thead>
              <tbody>
                 {(() => {
                    const sortedLayout = [...categoriasMenu].sort((a,b) => {
                        if (!sortConfig) return 0;
                        const { key, direction } = sortConfig;
                        let aVal = '', bVal = '';
                        if (key === 'cat') {
                            aVal = a.toLowerCase();
                            bVal = b.toLowerCase();
                        } else {
                            const trbA = tributacao[a] || {};
                            const trbB = tributacao[b] || {};
                            if (key === 'exibir') {
                                aVal = trbA.exibirNaComanda !== 'false' ? '1' : '0';
                                bVal = trbB.exibirNaComanda !== 'false' ? '1' : '0';
                            } else {
                                aVal = (trbA[key] || '').toLowerCase();
                                bVal = (trbB[key] || '').toLowerCase();
                            }
                        }
                        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
                        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
                        return 0;
                    });
                    
                    return sortedLayout.map((cat, idx) => {
                    const trb = tributacao[cat] || {};
                    const setTrb = (field: string, val: string) => {
                       setTributacao(prev => ({...prev, [cat]: {...(prev[cat]||{}), [field]: val}}));
                    };
                    return (
                    <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                        <td className="p-2 text-[11px]">
                           <div className="w-full bg-[#111] border border-white/10 p-2 text-[11px] font-bold text-[#ff4d00] uppercase rounded">
                             {cat}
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
                    </tr>
                 );
                 });
                 })()}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );
}
