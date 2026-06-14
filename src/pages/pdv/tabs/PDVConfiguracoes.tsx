import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, FloppyDisk, LockKey, Users, UserList, Archive, CheckCircle } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection, deleteDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { PDVProdutosConsolidado } from './PDVProdutosConsolidado';
import { PDVDrive } from './PDVDrive';

export function PDVConfiguracoes() {
  const [activeConfig, setActiveConfig] = useState<string | null>(null);
  
  const [entradas, setEntradas] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [armarios, setArmarios] = useState<any[]>([]);
  const [pagamentos, setPagamentos] = useState<any[]>([]);

  const [sistema, setSistema] = useState<any>({
     travaLogica: '24h',
     moeda: 'BRL',
     fuso: 'America/Sao_Paulo',
     metaValor: 40000,
     metaPeriodo: 'Mensal',
     cnpj: '',
     contato: '',
     endereco: ''
  });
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
      const docRef = await getDoc(doc(db, 'system_settings', 'pdv'));
      if (docRef.exists()) {
         const data = docRef.data();
         setEntradas(data.entradas || []);
         setArmarios(data.armarios || [
            { nome: 'Fumante', quantidade: 10, icone: 'Wind', cor: '#164e63', valor: 0, regras: '' },
            { nome: 'Armário', quantidade: 60, icone: 'LockKey', cor: '#713f12', valor: 0, regras: '' },
            { nome: 'Grande', quantidade: 10, icone: 'Backpack', cor: '#881337', valor: 0, regras: '' },
            { nome: 'Extra', quantidade: 20, icone: 'Package', cor: '#3b0764', valor: 0, regras: '' }
         ]);
         
         const defaultPgtos = [
            { categoria: 'Dinheiro', icone: 'Money', cor: '#14532d' },
            { categoria: 'Pix', icone: 'QrCode', cor: '#164e63' },
            { categoria: 'Débito', icone: 'CreditCard', cor: '#1e3a8a' },
            { categoria: 'Crédito', icone: 'CreditCard', cor: '#4c1d95' }
         ];
         
         if (data.pagamentos && typeof data.pagamentos[0] === 'string') {
            setPagamentos(defaultPgtos);
         } else {
            setPagamentos(data.pagamentos || defaultPgtos);
         }
         
         if (data.sistema) setSistema(data.sistema);
         if (data.tributacao) setTributacao(data.tributacao);
         if (data.categorias) setCategoriasMenu(data.categorias);
      } else {
         setArmarios([
            { nome: 'Fumante', quantidade: 10, icone: 'Wind', cor: '#164e63', valor: 0, regras: '' },
            { nome: 'Armário', quantidade: 60, icone: 'LockKey', cor: '#713f12', valor: 0, regras: '' },
            { nome: 'Grande', quantidade: 10, icone: 'Backpack', cor: '#881337', valor: 0, regras: '' },
            { nome: 'Extra', quantidade: 20, icone: 'Package', cor: '#3b0764', valor: 0, regras: '' }
         ]);
         setPagamentos([
            { categoria: 'Dinheiro', icone: 'Money', cor: '#14532d' },
            { categoria: 'Pix', icone: 'QrCode', cor: '#164e63' },
            { categoria: 'Débito', icone: 'CreditCard', cor: '#1e3a8a' },
            { categoria: 'Crédito', icone: 'CreditCard', cor: '#4c1d95' }
         ]);
      }
      
      const eventsSnap = await getDocs(query(collection(db, 'events')));
      setEventos(eventsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const prodSnap = await getDocs(query(collection(db, 'products')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().category).filter(Boolean))) as string[];
      
      const docRefCheck = await getDoc(doc(db, 'system_settings', 'pdv'));
      let dbCats: string[] = [];
      let dbTrib: any = {};
      if (docRefCheck.exists()) {
        dbCats = docRefCheck.data().categorias || [];
        dbTrib = docRefCheck.data().tributacao || {};
      }
      
      const predefinedCats = ["Cervejas", "Refrigerantes", "Doses", "Drinques", "Águas Energéticos", "Serviços", "Coquetéis", "Autorais", "Combos", "Drink"];
      const combinedCats = Array.from(new Set([...allCats, ...dbCats, ...predefinedCats])).filter(c => c && c.trim() !== '');
      setCategoriasMenu(combinedCats);
      
      const predefinedTribs: Record<string, any> = {
          "Cervejas": {ncm: "2203.00.00", cest: "03.021.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#422006"},
          "Refrigerantes": {ncm: "2202.10.00", cest: "03.011.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#14532d"},
          "Doses": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#7c2d12"},
          "Drinques": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#831843"},
          "Águas Energéticos": {ncm: "2201.10.00", cest: "03.001.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#1e3a8a"},
          "Serviços": {ncm: "0000.00.00", cest: "00.000.00", cfop: "5933", cstIcms: "041", csosn: "0400", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#4c1d95"},
          "Coquetéis": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#713f12"},
          "Autorais": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#7f1d1d"},
          "Combos": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#312e81"},
          "Drink": {ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", cstIcms: "060", csosn: "0500", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#831843"}
      };
      
      const mergedTrib: Record<string, any> = {};
      let needsSave = false;
      for (const cat of combinedCats) {
         if (dbTrib[cat] && dbTrib[cat].ncm !== undefined) {
            mergedTrib[cat] = dbTrib[cat];
            
            // Force apply new tangerine predefined colors if matched
            if (predefinedTribs[cat] && mergedTrib[cat].cor !== predefinedTribs[cat].cor) {
                mergedTrib[cat].cor = predefinedTribs[cat].cor;
                needsSave = true;
            } else if (!mergedTrib[cat].cor) {
               mergedTrib[cat].cor = predefinedTribs[cat]?.cor || "#333333";
               needsSave = true;
            }
         } else if (predefinedTribs[cat]) {
            mergedTrib[cat] = predefinedTribs[cat];
            needsSave = true;
         } else if (predefinedTribs[cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()]) { // try fuzzy match
            mergedTrib[cat] = predefinedTribs[cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()];
            needsSave = true;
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
         entradas,
         armarios,
         pagamentos,
         sistema,
         tributacao,
         categorias: categoriasMenu
      }, { merge: true });
      
      // Update Events Prices
      for (const evt of eventos) {
         if (evt.id) {
            await setDoc(doc(db, 'events', evt.id), { priceDoor: evt.priceDoor, priceAdvance: evt.priceAdvance }, { merge: true });
         }
      }

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    }
    setLoading(false);
  };

  const SaveButton = ({ label = "Salvar" }: { label?: string }) => (
    <button 
      onClick={saveConfig} 
      disabled={loading} 
      className={`font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto transition-colors shadow-lg ${isSaved ? 'bg-green-500 text-white' : 'bg-[#ff4d00] text-black hover:bg-white'} disabled:opacity-50`}
    >
      {isSaved ? <CheckCircle /> : <FloppyDisk />} 
      {isSaved ? "Salvo!" : label}
    </button>
  );

  const configs = [
     { id: 'entradas', title: 'Ingressos', desc: 'Configurar ingressos de eventos e valores.' },
     { id: 'armarios', title: 'Armários', desc: 'Configurar categorias e quantidades.' },
     { id: 'pagamentos', title: 'Formas de Pagamento', desc: 'Modelos de pagamento aceitos.' },
     { id: 'layout', title: 'Tributação & Fiscal', desc: 'Configure as regras fiscais dos produtos.' },
     { id: 'sistema', title: 'Sistema', desc: 'Regras gerais, fuso horário, logo e operação.' }
  ];

  const renderConfigContent = () => {
     switch(activeConfig) {
        case 'entradas':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#ff4d00]">Ingressos de Eventos (Padrão)</h3>
                  <p className="text-gray-400 text-sm mb-4">Atualize o valor (Portaria e Site) dos eventos cadastrados no banco de dados.</p>
                  <div className="space-y-4 flex flex-col mb-8">
                      {eventos.map((evt, idx) => (
                         <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                            <div className="flex-1 w-full text-sm">
                                <p className="font-bold text-rg-orange uppercase">{evt.title}</p>
                                {evt.date && <p className="text-gray-400 font-oswald text-xs">{evt.date}</p>}
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Portaria (R$)</label>
                                <input type="number" value={evt.priceDoor || ''} onChange={e => { const n = [...eventos]; n[idx].priceDoor = e.target.value; setEventos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-right text-sm rounded outline-none focus:border-[#ff4d00]" />
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Site (R$)</label>
                                <input type="number" value={evt.priceAdvance || ''} onChange={e => { const n = [...eventos]; n[idx].priceAdvance = e.target.value; setEventos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-right text-sm rounded outline-none focus:border-[#ff4d00]" />
                            </div>
                         </div>
                      ))}
                  </div>
                  
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#ff4d00] border-t border-white/10 pt-6">Ingressos Especiais</h3>
                  <p className="text-gray-400 text-sm mb-4">Adicione valores para períodos do dia específicos ou vincule a tipos adicionais (Ex: VIP Após as 20h).</p>
                  <div className="space-y-4 mb-4 flex w-full flex-col">
                     {entradas.map((ent, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                           <input type="text" value={ent.nome || ''} onChange={e => { const n = [...entradas]; n[idx].nome = e.target.value; setEntradas(n); }} className="flex-1 bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Nome do Ingresso" />
                           <select value={ent.eventoId || ''} onChange={e => { const n = [...entradas]; n[idx].eventoId = e.target.value; setEntradas(n); }} className="flex-1 bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]">
                              <option value="">Selecione o Evento</option>
                              {eventos.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                           </select>
                           <div className="flex bg-[#111] border border-white/20 rounded items-center overflow-hidden">
                             <input type="date" value={ent.dataInicio || ''} onChange={e => { const n = [...entradas]; n[idx].dataInicio = e.target.value; setEntradas(n); }} className="w-full bg-transparent p-2 text-xs outline-none focus:bg-white/5 text-gray-300" title="Data Início" />
                             <span className="text-gray-500 px-1 text-xs">até</span>
                             <input type="date" value={ent.dataFim || ''} title="Data Fim" onChange={e => { const n = [...entradas]; n[idx].dataFim = e.target.value; setEntradas(n); }} className="w-full bg-transparent p-2 text-xs outline-none focus:bg-white/5 text-gray-300" />
                           </div>
                           <div className="flex items-center gap-2">
                              <span className="font-oswald text-gray-500 text-xs uppercase">R$</span>
                              <input type="number" value={ent.valor} onChange={e => { const n = [...entradas]; n[idx].valor = Number(e.target.value); setEntradas(n); }} className="bg-[#111] border border-white/20 p-2 w-28 text-sm text-right rounded outline-none focus:border-[#ff4d00]" placeholder="Valor" />
                           </div>
                           <button onClick={() => { const n = [...entradas]; n.splice(idx,1); setEntradas(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button>
                        </div>
                     ))}
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setEntradas([...entradas, {nome: '', eventoId: '', dataInicio: '', dataFim: '', valor: 0}])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar Ingresso</button>
                    <SaveButton label="Salvar Alterações" />
                  </div>
               </div>
            );
        case 'armarios':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-2 text-[#ff4d00]">Categorias (Armários e Cabines)</h3>
                  <p className="text-gray-400 mb-6 text-sm">Defina os tipos disponíveis, valores e as regras de operação que serão exibidas para os clientes e PDV.</p>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[30%]">Categoria</th>
                               <th className="py-2 px-2 w-[20%]">Quantidade</th>
                               <th className="py-2 px-2 w-[25%]">Ícone</th>
                               <th className="py-2 px-2 w-[15%]">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[10%] text-center">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {armarios.map((arm, idx) => (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2"><input type="text" value={arm.nome || ''} onChange={e => { const n = [...armarios]; n[idx].nome = e.target.value; setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Nome" /></td>
                                  <td className="p-2"><input type="number" value={arm.quantidade || ''} onChange={e => { const n = [...armarios]; n[idx].quantidade = Number(e.target.value); setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-center rounded outline-none focus:border-[#ff4d00]" /></td>
                                  <td className="p-2"><input type="text" value={arm.icone || ''} onChange={e => { const n = [...armarios]; n[idx].icone = e.target.value; setArmarios(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Archive" /></td>
                                  <td className="p-2 flex items-center justify-center"><input type="color" value={arm.cor || '#06b6d4'} onChange={e => { const n = [...armarios]; n[idx].cor = e.target.value; setArmarios(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...armarios]; n.splice(idx,1); setArmarios(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setArmarios([...armarios, {nome: 'Nova Categoria', icone: 'Archive', cor: '#ffffff', quantidade: 10, regras: ''}])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <button onClick={async () => {
                      if (window.confirm("ATENÇÃO: Recriar reseta o status de todos os armários no banco. Deseja prosseguir?")) {
                        setLoading(true);
                        try {
                           const { getDocs, deleteDoc, setDoc, doc, collection } = await import('firebase/firestore');
                           const snap = await getDocs(collection(db, 'pdv_armarios'));
                           for (const d of snap.docs) { await deleteDoc(d.ref); }
                           let count = 1;
                           for (const conf of armarios) {
                             for (let i = 0; i < (conf.quantidade || 0); i++) {
                               const numStr = count.toString().padStart(3, '0');
                               await setDoc(doc(db, 'pdv_armarios', numStr), { numero: numStr, categoria: conf.nome, icone: conf.icone || '', cor: conf.cor || '#ff4d00', status: 'livre', clienteNome: '', comandaAtualId: '' });
                               count++;
                             }
                           }
                           await saveConfig();
                           alert("Armários recriados com sucesso no banco de dados!");
                        } catch (e) { alert("Erro ao recriar armários"); }
                        setLoading(false);
                      }
                    }} className="bg-red-500/20 text-red-500 font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 hover:bg-red-500 hover:text-white transition-colors">Recriar Armários</button>
                    <SaveButton />
                  </div>
               </div>
            );
        case 'pagamentos':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#ff4d00]">Formas de Pagamento</h3>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse">
                        <thead>
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[40%]">Categoria</th>
                               <th className="py-2 px-2 w-[25%]">Ícone</th>
                               <th className="py-2 px-2 w-[20%]">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[15%] text-center">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {pagamentos.map((pgto, idx) => (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2"><input type="text" value={pgto.categoria || ''} onChange={e => { const n = [...pagamentos]; n[idx].categoria = e.target.value; setPagamentos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="Categoria" /></td>
                                  <td className="p-2"><input type="text" value={pgto.icone || ''} onChange={e => { const n = [...pagamentos]; n[idx].icone = e.target.value; setPagamentos(n); }} className="w-full bg-[#111] border border-white/20 p-2 text-sm rounded outline-none focus:border-[#ff4d00]" placeholder="CreditCard" /></td>
                                  <td className="p-2 flex justify-center items-center"><input type="color" value={pgto.cor || '#06b6d4'} onChange={e => { const n = [...pagamentos]; n[idx].cor = e.target.value; setPagamentos(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...pagamentos]; n.splice(idx,1); setPagamentos(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setPagamentos([...pagamentos, { categoria: 'Novo', icone: 'Money', cor: '#ffffff' }])} className="flex items-center gap-2 text-[#ff4d00] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <SaveButton label="Salvar Alterações" />
                  </div>
               </div>
            );
        case 'sistema':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#ff4d00]">Operação e Sistema</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Trava Lógica (Segurança Caixa)</label>
                         <select value={sistema.travaLogica || '24h'} onChange={e => setSistema({...sistema, travaLogica: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded text-sm outline-none text-white focus:border-[#ff4d00]">
                            <option value="24h">Travar PDV após 24h em aberto (Recomendado)</option>
                            <option value="unlimited">Permitir caixa aberto indeterminado</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Moeda Padrão</label>
                         <select value={sistema.moeda || 'BRL'} onChange={e => setSistema({...sistema, moeda: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded text-sm outline-none text-white focus:border-[#ff4d00]">
                            <option value="BRL">Real (R$)</option>
                            <option value="USD">Dólar (USD)</option>
                            <option value="EUR">Euro (€)</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Fuso Horário Operacional</label>
                         <select value={sistema.fuso || 'America/Sao_Paulo'} onChange={e => setSistema({...sistema, fuso: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded text-sm outline-none text-white focus:border-[#ff4d00]">
                            <option value="America/Sao_Paulo">América/Sao_Paulo (Auto)</option>
                            <option value="GMT">GMT 0</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Meta Financeira (Valor R$)</label>
                         <input type="number" value={sistema.metaValor || ''} onChange={e => setSistema({...sistema, metaValor: Number(e.target.value)})} className="w-full bg-[#111] border border-white/20 p-3 rounded text-sm outline-none text-white focus:border-[#ff4d00]" placeholder="40000" />
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Período da Meta</label>
                         <select value={sistema.metaPeriodo || 'Mensal'} onChange={e => setSistema({...sistema, metaPeriodo: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 rounded text-sm outline-none text-white focus:border-[#ff4d00]">
                            <option value="Diária">Diária</option>
                            <option value="Semanal">Semanal</option>
                            <option value="Mensal">Mensal</option>
                            <option value="Trimestral">Trimestral</option>
                            <option value="Semestral">Semestral</option>
                            <option value="Anual">Anual</option>
                         </select>
                     </div>

                     <div className="md:col-span-2 mt-4 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6">
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">CNPJ da Empresa</label>
                             <input type="text" value={sistema.cnpj || ''} onChange={e => setSistema({...sistema, cnpj: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 text-sm rounded outline-none text-white focus:border-[#ff4d00]" placeholder="00.000.000/0000-00" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Contato / Telefone</label>
                             <input type="text" value={sistema.contato || ''} onChange={e => setSistema({...sistema, contato: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 text-sm rounded outline-none text-white focus:border-[#ff4d00]" placeholder="(11) 99999-9999" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Endereço da Empresa</label>
                             <input type="text" value={sistema.endereco || ''} onChange={e => setSistema({...sistema, endereco: e.target.value})} className="w-full bg-[#111] border border-white/20 p-3 text-sm rounded outline-none text-white focus:border-[#ff4d00]" placeholder="Rua, número, bairro" />
                         </div>
                     </div>
                     <div className="md:col-span-2 flex justify-end">
                       <SaveButton label="Salvar Definições" />
                     </div>
                  </div>
               </div>
            );
        case 'layout':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#ff4d00]">Tributação & Fiscal</h3>
                  <p className="text-gray-400 text-sm mb-6">Configure NCM, CEST, CFOP e CST por categoria de produto cadastrada para uso na emissão de nota fiscal/receita.</p>
                  <div className="overflow-x-auto mb-4">
                     <table className="w-full text-left border-collapse min-w-[1200px]">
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
                               <th className="py-2 px-2">Ação</th>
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
                                     }} className="w-full bg-[#111] border border-white/20 p-1 text-[11px] font-bold text-rg-orange uppercase rounded outline-none focus:border-[#ff4d00]" />
                                  </td>
                                  <td className="p-1 text-center">
                                     <div className="inline-flex w-7 h-7 rounded border border-white/20 overflow-hidden outline-none focus-within:border-[#ff4d00]">
                                       <input type="color" value={trb.cor || '#333333'} onChange={e=>setTrb('cor', e.target.value)} title="Cor da Categoria" className="w-[150%] h-[150%] -translate-x-[25%] -translate-y-[25%] cursor-pointer border-0 p-0 m-0" />
                                     </div>
                                  </td>
                                  <td className="p-1 text-center">
                                      <input 
                                         id={`exibir_comanda_${idx}`}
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
                    <SaveButton label="Salvar Tributação" />
                  </div>
               </div>
            );
     }
  };

  if (loading && !entradas.length) {
     return <div className="p-10 text-white">Carregando configurações...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 p-2">
      <div className="flex justify-between items-center bg-black p-6 rounded border border-white/5 shadow-md">
        <div>
          <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white uppercase tracking-wider mb-2">Configurações PDV</h2>
          <p className="font-barlow text-gray-400 text-sm">Gerenciamento central das operações, produtos, armários e regras do PDV.</p>
        </div>
      </div>

      {!activeConfig ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {configs.map(c => (
               <button 
                  key={c.id} 
                  onClick={() => setActiveConfig(c.id)}
                  className="bg-black border border-white/10 p-6 rounded hover:border-[#ff4d00]/50 transition-colors text-left flex flex-col justify-between"
               >
                  <h3 className="font-oswald uppercase tracking-widest text-rg-orange mb-2">{c.title}</h3>
                  <p className="font-barlow text-gray-400 text-sm">{c.desc}</p>
               </button>
            ))}
         </div>
      ) : (
         <div className="flex-1 w-full bg-black/50 p-6 border border-white/5 rounded min-h-[600px]">
            <button 
               onClick={() => setActiveConfig(null)} 
               className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white font-oswald uppercase tracking-widest text-sm transition-colors bg-white/5 px-4 py-2 rounded-full w-fit"
            >
               <ArrowLeft size={16} /> Voltar para o menu
            </button>
            {renderConfigContent()}
         </div>
      )}
    </div>
  );
}
