import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, CheckCircle, FloppyDisk, Pencil, Copy } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Table, Thead, Tbody, Tr, Th, Td } from '../ui/Table';
import { Button } from '../ui/Button';
import { AdminHeader } from './ui/AdminHeader';

export function AdminTributacaoConfig({ onBack }: { onBack: () => void }) {
  const [tributacao, setTributacao] = useState<Record<string, any>>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const [editingCat, setEditingCat] = useState<string | null>(null);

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
      
      const prodSnap = await getDocs(query(collection(db, 'pdv_produtos')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().categoria || d.data().category).filter(Boolean))) as string[];
      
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
    const payload = JSON.parse(JSON.stringify({
       tributacao: tributacao,
       categorias: categoriasMenu
    }));

    try {
      await setDoc(doc(db, 'system_settings', 'pdv'), payload, { merge: true });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    }
    setLoading(false);
  };

  const handleAddCat = () => {
    const nome = prompt("Digite o nome da nova categoria de tributação:");
    if (!nome) return;
    const cat = nome.trim();
    if (categoriasMenu.includes(cat)) {
      alert("Esta categoria já existe.");
      return;
    }
    setCategoriasMenu(prev => [...prev, cat]);
    setTributacao(prev => ({
      ...prev,
      [cat]: {
         ncm: "0000.00.00", 
         cest: "00.000.00", 
         cfop: "5102", 
         cstIcms: "102", 
         csosn: "102", 
         cstPis: "49", 
         cstCofins: "49", 
         cstIpi: "99",
         exibirNaComanda: "true"
      }
    }));
  };

  const duplicateCat = (cat: string) => {
    let name = `${cat} (Cópia)`;
    let counter = 1;
    while (categoriasMenu.includes(name)) {
      name = `${cat} (Cópia ${counter})`;
      counter++;
    }
    const baseTrib = tributacao[cat] || {};
    setCategoriasMenu(prev => [...prev, name]);
    setTributacao(prev => ({
      ...prev,
      [name]: { ...baseTrib }
    }));
  };

  const deleteCat = (cat: string) => {
    if (confirm(`Tem certeza que deseja excluir a tributação da categoria "${cat}"?`)) {
      setCategoriasMenu(prev => prev.filter(c => c !== cat));
      setTributacao(prev => {
        const copy = { ...prev };
        delete copy[cat];
        return copy;
      });
    }
  };

  if (loading) return <div className="p-10 text-white font-barlow">Carregando tributação...</div>;

  return (
    <div className="flex flex-col h-full w-full bg-[#050505] min-h-screen">
      <AdminHeader title="Tributação" onBack={onBack} onSave={saveConfig} saving={loading} />

      {/* ACTION BAR */}
      <div className="mx-2 md:mx-6 mb-2 mt-4 shrink-0 bg-white/5 p-4 rounded border border-white/10 flex justify-between items-center">
         <div className="text-gray-400 font-barlow text-sm">
            {categoriasMenu.length} categorias de tributação
         </div>
         <button 
            type="button"
            onClick={handleAddCat} 
            className="flex items-center gap-2 bg-black text-rg-orange hover:bg-rg-orange hover:text-black border border-rg-orange px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold"
         >
            <Plus size={16} /> Adicionar Categoria
         </button>
      </div>

      <div className="-mx-2 md:mx-6 bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 mt-2 flex-grow custom-scrollbar overflow-x-auto overflow-y-auto max-h-[70vh]">
        <div className="overflow-x-auto mb-4">
           <Table className="min-w-[1240px]">
              <Thead className="sticky top-0 z-20 shadow-md">
                  <Tr className="font-oswald text-[10px] text-gray-400 tracking-widest text-center">
                      <Th className="w-[15%] text-left cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cat')}>Categoria <span className={sortConfig?.key === 'cat' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cat' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="w-[60px] text-center cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('exibir')}>Comanda <span className={sortConfig?.key === 'exibir' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'exibir' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ncm')}>NCM <span className={sortConfig?.key === 'ncm' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'ncm' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cest')}>CEST <span className={sortConfig?.key === 'cest' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cest' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cfop')}>CFOP <span className={sortConfig?.key === 'cfop' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cfop' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstIcms')}>CST ICMS <span className={sortConfig?.key === 'cstIcms' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cstIcms' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('csosn')}>CSOSN <span className={sortConfig?.key === 'csosn' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'csosn' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstPis')}>CST PIS <span className={sortConfig?.key === 'cstPis' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cstPis' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstCofins')}>CST COFINS <span className={sortConfig?.key === 'cstCofins' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cstCofins' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstIpi')}>CST IPI <span className={sortConfig?.key === 'cstIpi' ? "text-rg-orange ml-1" : "text-rg-orange/30 ml-1"}>{sortConfig?.key === 'cstIpi' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="sticky top-0 bg-[#111] z-10 w-[120px] text-right">Ações</Th>
                  </Tr>
              </Thead>
              <Tbody>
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
                    return (
                    <Tr key={idx} onClick={() => setEditingCat(cat)} className="cursor-pointer hover:bg-white/5 transition-colors">
                        <Td className="p-2 text-[11px] text-left">
                           <div className="w-full bg-[#111] border border-white/10 p-2 text-[11px] font-bold text-rg-orange uppercase rounded">
                             {cat}
                           </div>
                        </Td>
                        <Td className="p-1 text-center font-oswald text-[11px] text-gray-400">
                            {trb.exibirNaComanda !== 'false' ? (
                               <span className="text-green-400 bg-green-400/10 px-2 py-1 rounded">SIM</span>
                            ) : (
                               <span className="text-red-400 bg-red-400/10 px-2 py-1 rounded">NÃO</span>
                            )}
                         </Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.ncm || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cest || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cfop || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstIcms || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.csosn || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstPis || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstCofins || 'N/A'}</Td>
                         <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstIpi || 'N/A'}</Td>
                         <Td className="p-2 text-right">
                            <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                              <button 
                                type="button"
                                title="Editar" 
                                onClick={() => setEditingCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Pencil size={14} />
                              </button>
                              <button 
                                type="button"
                                title="Duplicar" 
                                onClick={() => duplicateCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-rg-orange bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Copy size={14} />
                              </button>
                              <button 
                                type="button"
                                title="Excluir" 
                                onClick={() => deleteCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-red-500 bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Trash size={14} />
                              </button>
                            </div>
                         </Td>
                    </Tr>
                 );
                 });
                 })()}
              </Tbody>
           </Table>
        </div>
      </div>
      
      {editingCat && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" 
            onClick={() => setEditingCat(null)}
          ></div>
          <div className="fixed top-0 right-0 h-full w-[500px] z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 flex flex-col gap-6 animate-[slideInRight_0.3s_ease-out]">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
               <div>
                  <h2 className="font-oswald text-2xl text-white uppercase">Editar Tributação</h2>
                  <p className="text-sm font-barlow text-rg-orange uppercase font-bold">{editingCat}</p>
               </div>
               <div className="flex gap-2 shrink-0">
                  <button 
                     onClick={() => setEditingCat(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-wider"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={() => {
                        saveConfig();
                        setEditingCat(null);
                     }} 
                     className="px-3 py-1 bg-rg-orange hover:bg-rg-orange/80 text-black font-bold rounded transition-colors font-oswald text-sm uppercase tracking-wider shadow-[0_0_15px_rgba(255,77,0,0.3)]"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <div className="flex-1 flex flex-col gap-6 font-barlow overflow-y-auto">
               <div className="bg-[#111] p-4 border border-white/10 rounded flex items-center gap-3">
                  <input 
                     type="checkbox" 
                     checked={tributacao[editingCat]?.exibirNaComanda !== 'false'} 
                     onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), exibirNaComanda: e.target.checked ? 'true' : 'false'}}))} 
                     className="w-5 h-5 accent-[#ff4d00] cursor-pointer shrink-0" 
                  />
                  <div>
                     <p className="font-oswald uppercase text-white tracking-widest text-sm">Exibir na Comanda Web?</p>
                     <p className="text-gray-500 text-xs">Se inativo, essa categoria não vai aparecer no cardápio online do cliente.</p>
                  </div>
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">NCM</label>
                     <input type="text" value={tributacao[editingCat]?.ncm || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), ncm: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CEST</label>
                     <input type="text" value={tributacao[editingCat]?.cest || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cest: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CFOP</label>
                     <input type="text" value={tributacao[editingCat]?.cfop || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cfop: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CST ICMS</label>
                     <input type="text" value={tributacao[editingCat]?.cstIcms || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstIcms: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CSOSN</label>
                     <input type="text" value={tributacao[editingCat]?.csosn || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), csosn: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CST PIS</label>
                     <input type="text" value={tributacao[editingCat]?.cstPis || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstPis: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CST COFINS</label>
                     <input type="text" value={tributacao[editingCat]?.cstCofins || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstCofins: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">CST IPI</label>
                     <input type="text" value={tributacao[editingCat]?.cstIpi || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstIpi: e.target.value}}))} className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-rg-orange" />
                  </div>
               </div>
            </div>
            
            <div className="pt-4 border-t border-white/10 flex gap-4 mt-auto">
               <button 
                 type="button" 
                 onClick={() => setEditingCat(null)} 
                 className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm"
               >
                  Fechar
               </button>
               <button 
                 type="button" 
                 onClick={() => {
                    saveConfig();
                    setEditingCat(null);
                 }} 
                 className="flex-1 bg-rg-orange hover:bg-rg-orange/80 text-black font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(255,77,0,0.3)]"
               >
                  Salvar
               </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
