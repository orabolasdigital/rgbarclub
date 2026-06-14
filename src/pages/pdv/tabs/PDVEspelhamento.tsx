import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Receipt, CheckCircle, Ticket, MonitorPlay, Users, Lockers } from '@phosphor-icons/react';

export function PDVEspelhamento({ activeComandaId, caixaAberto, checkoutState, eventoCaixa, funcionarioCaixa }: { activeComandaId: string | null, caixaAberto: boolean, checkoutState?: any, eventoCaixa?: any, funcionarioCaixa?: string | null }) {
  const [comanda, setComanda] = useState<any>(null);
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [armarios, setArmarios] = useState<any[]>([]);

  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Armarios & Pulsing Logic
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'pdv_armarios'), (snap) => {
      let loadedArmarios: any[] = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      loadedArmarios.sort((a, b) => Number(a.id) - Number(b.id));
      setArmarios(loadedArmarios);
    });
    return () => unsub();
  }, []);

  const [fakeReservados, setFakeReservados] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (armarios.length === 0) return;
    const freeArmarios = armarios.filter(a => a.status === 'livre');
    const ocupadosCount = armarios.length - freeArmarios.length;
    
    let numFake = Math.ceil(ocupadosCount * 0.3);
    if (numFake < 4 && freeArmarios.length >= 4) numFake = 4;
    if (numFake > freeArmarios.length) numFake = freeArmarios.length;

    const fixedSelection = [...freeArmarios].sort((a,b) => {
        const hashA = a.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const hashB = b.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return hashA - hashB;
    });

    const selected = fixedSelection.slice(0, numFake);
    const newReservados: Record<string, boolean> = {};
    selected.forEach(a => {
        newReservados[a.id] = true;
    });
    setFakeReservados(newReservados);
  }, [armarios]);

  useEffect(() => {
    if (!activeComandaId) {
      setComanda(null);
      const fetchComandas = async () => {
         const q = query(collection(db, 'comandas'), where('status', 'in', ['aberta', 'reservado']));
         const snap = await getDocs(q);
         const list = snap.docs.map(d => ({id: d.id, ...d.data()}));
         setComandasAbertas(list);
      };
      fetchComandas();
      return;
    }

    const unsub = onSnapshot(doc(db, 'comandas', activeComandaId), (docSnap) => {
      if (docSnap.exists()) {
        setComanda({ id: docSnap.id, ...docSnap.data() });
      } else {
        setComanda(null);
      }
    });

    return () => unsub();
  }, [activeComandaId]);

  if (!caixaAberto) {
    return (
      <div className="flex flex-col items-center justify-center p-10 mt-10 border border-white/10 rounded-xl bg-black">
        <Receipt size={64} className="text-gray-600 mb-4 opacity-50" />
        <h3 className="font-oswald text-2xl uppercase tracking-widest text-gray-500">Caixa Fechado</h3>
      </div>
    );
  }

  const isEspelho = window.location.pathname === '/pdv/espelho';
  const dataHoraEvento = eventoCaixa?.dataHoraInicio || eventoCaixa?.dataHoraString || '00/00/0000 00:00';
  const subTotalItens = comanda?.itens?.reduce((acc: number, cur: any) => acc + (cur.preco * cur.qtd), 0) || 0;
  const valEntrada = comanda?.ingresso?.tipo === 'site' ? 0 : Number(comanda?.ingresso?.valor || 0);
  const descontos = checkoutState?.desconto !== undefined ? Number(checkoutState.desconto || 0) : Number(comanda?.desconto || 0);
  const totalGeral = subTotalItens + valEntrada - descontos;
  const isPaga = comanda?.status === 'paga' || checkoutState?.pago === true;
  const paymentMethod = checkoutState?.metodoPagamento || comanda?.formaPagamento || comanda?.tipoPagamento;

  const tempoPermanencia = () => {
    if (!comanda?.horaEntrada) return '00:00:00';
    try {
      const start = new Date(comanda.horaEntrada).getTime();
      const now = currentTime.getTime();
      const diff = now - start;
      if (diff < 0) return '00:00:00';
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } catch {
      return '00:00:00';
    }
  };

  useEffect(() => {
    if (isPaga && activeComandaId) {
      const timer = setTimeout(() => {
        localStorage.removeItem('activeEspelhoId');
        window.dispatchEvent(new StorageEvent('storage', { key: 'activeEspelhoId', newValue: null }));
        // Also clear checkout state to immediately reset
        localStorage.removeItem('checkoutStateMirror');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isPaga, activeComandaId]);

  return (
    <div className="flex h-full w-full p-4 gap-6 custom-scrollbar bg-[#050505] overflow-hidden relative">
      {!isEspelho && (
         <button
           onClick={() => window.open('/pdv/espelho', '_blank')}
           className="absolute top-4 right-4 z-50 flex items-center gap-2 bg-[#ff4d00]/20 hover:bg-[#ff4d00]/40 text-[#ff4d00] px-4 py-2 rounded transition-colors border border-[#ff4d00]/50 font-oswald uppercase tracking-widest text-sm"
         >
           <MonitorPlay size={20} />
           Abrir Visor Externo
         </button>
      )}

      {(!activeComandaId || !comanda) ? (
        <div className="flex w-full h-full bg-black items-center justify-center rounded-xl border border-white/10">
           <img src="https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png" alt="RG Logo" className="w-[300px] object-contain opacity-30 invert" style={{ filter: 'grayscale(100%) brightness(200%)', opacity: 0.2 }} />
        </div>
      ) : (
        <div className="w-full flex justify-center h-full">
           <div className="bg-black border border-[#ff4d00]/30 rounded-2xl w-full max-w-4xl h-full flex flex-col overflow-hidden shadow-[0_0_30px_rgba(255,77,0,0.1)] relative mx-auto">
               <div className="bg-gradient-to-r from-[#ff4d00] to-[#ff2a00] p-6 text-center shadow-lg relative shrink-0">
                 <h1 className="font-alfa text-4xl text-white uppercase tracking-wider mb-2">Armário #{comanda.armarioNumero || comanda.id.substring(0, 4)}</h1>
                 <p className="font-barlow text-white/90 mt-1 mb-2 text-xl font-bold uppercase">{comanda.clienteNome || 'Cliente'}</p>
                 <div className="bg-black/30 inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-oswald text-sm tracking-widest text-white border border-white/20">
                    <span>Tempo de Permanência:</span>
                    <span className="font-alfa">{tempoPermanencia()}</span>
                 </div>
               </div>

               <div className="flex-1 p-6 md:p-10 font-barlow flex flex-col bg-[#050505] overflow-hidden">
                 <div className="flex justify-between items-center border-b border-white/10 pb-6 mb-6 shrink-0">
                    <div>
                       <p className="text-gray-500 uppercase tracking-widest text-[10px] font-oswald mb-1">Status da Comanda</p>
                       <div className={`px-4 py-1 rounded inline-block text-sm font-bold uppercase tracking-widest ${isPaga ? 'bg-green-500/20 text-green-400' : comanda.status === 'aberta' ? 'bg-blue-500/20 text-blue-400' : 'bg-[#ff4d00]/20 text-[#ff4d00]'}`}>
                          {isPaga ? 'PAGA' : comanda.status}
                       </div>
                    </div>
                    <div className="text-right flex flex-col items-end">
                       <p className="text-gray-500 uppercase tracking-widest text-xs font-oswald mb-1 leading-tight">Total Consumido</p>
                       <p className="font-alfa text-3xl text-white">R$ {totalGeral.toFixed(2).replace('.', ',')}</p>
                    </div>
                 </div>

                 <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 relative">
                    {valEntrada > 0 && (
                       <div className="flex justify-between items-center bg-white/5 border border-white/5 p-4 rounded-xl">
                          <div className="flex items-center gap-4">
                             <div className="bg-[#ff4d00]/20 p-3 rounded-xl border border-[#ff4d00]/30"><Ticket className="text-[#ff4d00]" size={24}/></div>
                             <div>
                                <p className="text-gray-400 text-sm">Entrada / Ticket</p>
                                <p className="text-white font-bold text-lg">{comanda.ingresso?.nome || 'Entrada Padrão'}</p>
                             </div>
                          </div>
                          <p className="text-white font-oswald text-xl w-32 text-right">R$ {valEntrada.toFixed(2).replace('.', ',')}</p>
                       </div>
                    )}

                    {(!comanda.itens || comanda.itens.length === 0) && valEntrada === 0 && (
                       <div className="text-center py-10 text-gray-500">
                          Nenhum item adicionado ainda.
                       </div>
                    )}

                    {comanda.itens?.map((item: any, idx: number) => {
                       const isChecked = checkoutState?.checkedItems ? checkoutState.checkedItems[idx] : true;
                       if (checkoutState?.pago && !isChecked) return null; // Don't show unchecked items if paid
                       return (
                         <div key={idx} className={`flex justify-between items-center bg-white/5 border border-white/5 p-4 rounded-xl transition-all ${!isChecked ? 'opacity-40 grayscale' : ''}`}>
                            <div className="flex items-center gap-4">
                               {checkoutState?.checkedItems && (
                                  <div className={`w-5 h-5 rounded-sm border flex items-center justify-center ${isChecked ? 'bg-rg-orange border-rg-orange text-black' : 'border-white/20'}`}>
                                    {isChecked && <CheckCircle weight="bold" size={14} />}
                                  </div>
                               )}
                               <div>
                                  <p className="text-white font-bold text-lg">{item.qtd}x <span className="text-gray-300 font-normal ml-2">{item.nome}</span></p>
                                  <p className="text-gray-500 text-sm pt-1">R$ {Number(item.preco || 0).toFixed(2).replace('.', ',')} / un</p>
                               </div>
                            </div>
                            <p className="text-white font-oswald text-xl w-32 text-right">R$ {(item.preco * item.qtd).toFixed(2).replace('.', ',')}</p>
                         </div>
                       );
                    })}
                 </div>

                 <div className="mt-6 border-t border-white/10 pt-6 space-y-3 shrink-0">
                    <div className="flex justify-between items-center text-gray-400 text-lg">
                       <p>Subtotal Produtos</p>
                       <p>R$ {subTotalItens.toFixed(2).replace('.', ',')}</p>
                    </div>
                    {descontos > 0 && (
                      <div className="flex justify-between items-center text-green-400 text-lg font-bold">
                         <p>Descontos</p>
                         <p>- R$ {descontos.toFixed(2).replace('.', ',')}</p>
                      </div>
                    )}
                 </div>
                 
                 {isPaga && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 p-6 shadow-[-10px_0_50px_rgba(0,0,0,0.8)] rounded-2xl">
                       <div className="bg-green-500/20 border border-green-500/50 p-8 rounded-full shadow-[0_0_50px_rgba(34,197,94,0.3)] mb-6">
                          <CheckCircle size={80} className="text-green-500" />
                       </div>
                       <h2 className="font-alfa text-5xl text-white uppercase tracking-widest mb-4">Pagamento Finalizado</h2>
                       <p className="font-oswald text-3xl text-green-400 tracking-widest mb-2">Recebido: R$ {totalGeral.toFixed(2).replace('.', ',')}</p>
                       <p className="font-oswald text-lg text-gray-400 tracking-widest">Obrigado pela preferência!</p>
                       
                       {paymentMethod && (
                          <div className="mt-8 flex flex-col items-center">
                             <span className="text-xs font-oswald uppercase tracking-widest text-gray-500 mb-2">Forma de Pagamento</span>
                             <p className="font-barlow text-white text-xl px-8 py-3 bg-white/10 rounded-full border border-white/20 uppercase font-bold tracking-widest">
                                {paymentMethod}
                             </p>
                          </div>
                       )}
                    </div>
                 )}
               </div>
            </div>
        </div>
      )}
    </div>
  );
}
