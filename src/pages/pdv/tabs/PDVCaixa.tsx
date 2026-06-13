import React, { useState, useEffect } from 'react';
import { Wallet, Warning, LockKeyOpen, LockKey, CalendarBlank, MagnifyingGlass } from '@phosphor-icons/react';
import { collection, query, getDocs, doc, setDoc, addDoc, where } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { generateFechamentoPDF, generateFechamentoExcel } from '../../../lib/fechamentoExport';

export function PDVCaixa({ caixaAberto, onFecharCaixa, onAbrirCaixa, horaAbertura, funcionarioAbertura, eventoCaixa, valorInicialCaixa }: any) {
  const [valorInicial, setValorInicial] = useState('');
  const [funcionario, setFuncionario] = useState('');
  const [bloqueado, setBloqueado] = useState(false);

  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [produtosDB, setProdutosDB] = useState<any[]>([]);
  const [eventoSelecionado, setEventoSelecionado] = useState('');
  const [buscaEvento, setBuscaEvento] = useState('');

  const [dataAberturaBase, setDataAberturaBase] = useState(() => {
     const now = new Date();
     return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  });
  const [dataEdicaoEvento, setDataEdicaoEvento] = useState('');

  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [comandasPagas, setComandasPagas] = useState<any[]>([]);
  const [tempoDecorrido, setTempoDecorrido] = useState('');
  const [tempoFaltante, setTempoFaltante] = useState('');
  const [alertaEvento, setAlertaEvento] = useState('');
  const [showRelatorio, setShowRelatorio] = useState(false);

  useEffect(() => {
     const now = new Date();
     const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     if (dataAberturaBase !== todayStr) {
        setDataAberturaBase(todayStr); // Force to always be today
     }
  }, [dataAberturaBase]);

  useEffect(() => {
    if (caixaAberto && horaAbertura) {
      const now = new Date();
      const diffHrs = (now.getTime() - horaAbertura.getTime()) / (1000 * 60 * 60);
      if (diffHrs >= 24) setBloqueado(true);
      else setBloqueado(false);

      const q1 = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
      const q2 = query(collection(db, 'comandas'), where('status', '==', 'reservado'));
      const q3 = query(collection(db, 'comandas'), where('status', '==', 'paga'));
      
      Promise.all([getDocs(q1), getDocs(q2), getDocs(q3)]).then(([s1, s2, s3]) => {
         const abertas = [...s1.docs, ...s2.docs].map(d => ({id:d.id, ...d.data()}));
         setComandasAbertas(abertas);
         
         const pagas = s3.docs.map(d => ({id: d.id, ...d.data()})).filter((c: any) => {
            const hSaida = new Date(c.horaSaida);
            return hSaida > horaAbertura;
         });
         setComandasPagas(pagas);
      });
    }
  }, [caixaAberto, horaAbertura]);

  useEffect(() => {
     if (!caixaAberto || !horaAbertura) return;
     const t = setInterval(() => {
        const now = new Date();
        const diffMs = now.getTime() - horaAbertura.getTime();
        const h = Math.floor(diffMs / 3600000);
        const m = Math.floor((diffMs % 3600000) / 60000);
        setTempoDecorrido(`${h}h ${m}m`);

        if (eventoCaixa?.closingTime) {
           const [clH, clM] = eventoCaixa.closingTime.split(':').map(Number);
           const closeDate = new Date(now);
           closeDate.setHours(clH, clM, 0, 0);
           // if closingTime is early morning like 04:00, we might need to add 1 day if it's currently 22:00
           if (clH < 12 && now.getHours() >= 12) {
              closeDate.setDate(closeDate.getDate() + 1);
           }
           const remMs = closeDate.getTime() - now.getTime();
           if (remMs < 0) {
              setTempoFaltante('Passou do horário do evento');
              setAlertaEvento('passou');
           } else {
              const rh = Math.floor(remMs / 3600000);
              if (rh === 0) setAlertaEvento('1hora');
              else setAlertaEvento('');
              const rm = Math.floor((remMs % 3600000) / 60000);
              setTempoFaltante(`Faltam ${rh}h ${rm}m`);
           }
        }
     }, 60000);
     return () => clearInterval(t);
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  useEffect(() => {
    const fetchDados = async () => {
      try {
        const snapF = await getDocs(query(collection(db, 'admin_users')));
        const fList = snapF.docs.map(d => ({ id: d.id, ...d.data() as any }));
        
        const allowedNames = ['anderson', 'orabolas', 'hora bolas', 'marcelo', 'freela', 'cristiano'];
        const filteredUsers = fList.filter((u: any) => {
           if (!u.name) return false;
           const n = u.name.toLowerCase();
           return allowedNames.some(a => n.includes(a));
        });
        
        const deduplicated = [];
        const seen = new Set();
        for (let u of filteredUsers) {
           let n = u.name.toLowerCase();
           if (n.includes('cristiano') || n.includes('hora bolas')) {
              u.name = 'ORABOLAS';
              n = 'orabolas';
           }
           if (!seen.has(n)) {
              seen.add(n);
              deduplicated.push(u);
           }
        }
        
        setFuncionarios(deduplicated);

        const snapE = await getDocs(query(collection(db, 'events')));
        const eList = snapE.docs.map(d => ({ id: d.id, ...d.data() as any }));

        setEventos(eList);

        const snapP = await getDocs(query(collection(db, 'pdv_produtos')));
        setProdutosDB(snapP.docs.map(d => ({id: d.id, ...d.data()})));

      } catch (err) {
        console.error(err);
      }
    };
    fetchDados();
  }, []);

  const handleConfirmaAbertura = () => {
    if (!funcionario || funcionario === 'novo') {
      alert("Selecione o funcionário responsável pela abertura.");
      return;
    }
    if (!eventoSelecionado) {
      alert("Selecione o evento do dia para abrir o caixa.");
      return;
    }
    if (!dataEdicaoEvento) {
      alert("Selecione a data/edição do evento antes de abrir o caixa.");
      return;
    }
    const val = parseFloat(valorInicial || '0');
    if (isNaN(val)) {
       alert("Valor inválido");
       return;
    }
    const evt = eventos.find((e: any) => e.id === eventoSelecionado);
    onAbrirCaixa(val, funcionario, { ...evt, date: dataEdicaoEvento });
  };

  const getWeekDay = (dateStr: string) => {
    if(!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return dias[date.getDay()];
  };
  
  const getDayOfWeekNum = (dateStr: string) => {
    if(!dateStr) return -1;
    const [year, month, day] = dateStr.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day)).getDay();
  };

  const [diaSemanaSelecionado, setDiaSemanaSelecionado] = useState(() => {
     return new Date().getDay();
  });

  const evtDayStr = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][diaSemanaSelecionado];

  const eventosDoDia = eventos.filter(ev => {
    const freq = (ev.frequencyType || '').toLowerCase();
    
    // Check if the exact fixed data matches specific date for especial
    if (freq === 'especial' && ev.specificDate === dataAberturaBase && getDayOfWeekNum(dataAberturaBase) === diaSemanaSelecionado) return true;
    
    // For weekly events, if dayOfWeek matches the selected day
    if (freq === 'semanal' && parseInt(ev.dayOfWeek) === diaSemanaSelecionado) return true;
    
    // For arrays of selectedDates (can be in mensal or semanal)
    if (ev.selectedDates && Array.isArray(ev.selectedDates)) {
       if (ev.selectedDates.some((d: string) => getDayOfWeekNum(d) === diaSemanaSelecionado)) return true;
    }
    
    return false;
  }).filter(e => e.title?.toLowerCase().includes(buscaEvento.toLowerCase()));

  useEffect(() => {
    if (eventoSelecionado && !eventosDoDia.find(e => e.id === eventoSelecionado)) {
      setEventoSelecionado('');
      setDataEdicaoEvento('');
    }
  }, [diaSemanaSelecionado, eventosDoDia.length]);

  const getUpcomingDates = () => {
    if (!eventoSelecionado || !dataAberturaBase) return [];
    const ev = eventos.find(e => e.id === eventoSelecionado);
    if (!ev) return [];

    const dates: string[] = [];
    if (ev.frequencyType === 'especial') {
        dates.push(ev.specificDate);
    } else if (ev.selectedDates && ev.selectedDates.length > 0) {
        const filteredDays = ev.selectedDates.filter((d: string) => getDayOfWeekNum(d) === diaSemanaSelecionado).sort();
        const future = filteredDays.filter((d: string) => d >= dataAberturaBase);
        const past = filteredDays.filter((d: string) => d < dataAberturaBase).slice(-1); // last 1 past
        dates.push(...past);
        dates.push(...future.slice(0, 4));
        if (dates.length === 0) {
           dates.push(...filteredDays.slice(-4));
        }
    } else {
        const [y, m, d] = dataAberturaBase.split('-');
        let curr = new Date(Number(y), Number(m)-1, Number(d));
        const diff = diaSemanaSelecionado - curr.getDay();
        // Se a diferença for < 0, significa que o dia da semana já passou nesta semana.
        // O próximo será diff + 7.  Se o dia for o mesmo, o diff=0 seria hoje.
        // Queremos incluir o mais recente do passado, então vamos subtrair 7 dias do próximo se não for hoje.
        const addDays = diff >= 0 ? diff : diff + 7;
        curr.setDate(curr.getDate() + addDays); 
        curr.setDate(curr.getDate() - 7); // start 1 week ago

        for (let i = 0; i < 5; i++) {
            const dy = curr.getFullYear();
            const dm = String(curr.getMonth()+1).padStart(2, '0');
            const dd = String(curr.getDate()).padStart(2, '0');
            dates.push(`${dy}-${dm}-${dd}`);
            curr.setDate(curr.getDate() + 7);
        }
    }
    return Array.from(new Set(dates)).sort();
  };

  const upcomingDatesForSelectedEvent = getUpcomingDates();

  useEffect(() => {
      // Auto selected first valid date
      if (eventoSelecionado && upcomingDatesForSelectedEvent.length > 0 && !dataEdicaoEvento) {
          const firstValid = upcomingDatesForSelectedEvent.find(d => d >= dataAberturaBase) || upcomingDatesForSelectedEvent[upcomingDatesForSelectedEvent.length - 1];
          setDataEdicaoEvento(firstValid);
      }
  }, [eventoSelecionado, upcomingDatesForSelectedEvent, dataAberturaBase, dataEdicaoEvento]);


  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
      <div className="flex justify-between items-center bg-black p-6 rounded border border-white/5 shadow-md">
        <div>
          <h2 className="font-oswald md:font-alfa font-bold text-3xl text-white uppercase tracking-wider mb-2">Caixa</h2>
          <p className="font-barlow text-gray-400 text-sm">Controle de abertura e fechamento de caixa.</p>
        </div>
        <div>
          {caixaAberto ? (
            <span className={`px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest flex items-center gap-2 ${bloqueado ? 'bg-orange-500/20 text-orange-500 border border-orange-500/50' : 'bg-green-500/20 text-green-500 border border-green-500/50'}`}>
               <LockKeyOpen size={18} /> {bloqueado ? 'Caixa Travado (>24h)' : 'Caixa Aberto'}
            </span>
          ) : (
            <span className="bg-red-500/20 text-red-500 border border-red-500/50 px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest flex items-center gap-2">
               <LockKey size={18} /> Caixa Fechado
            </span>
          )}
        </div>
      </div>

      {!caixaAberto ? (
        <div className="bg-black/50 border border-white/10 p-8 rounded max-w-xl mx-auto w-full mt-4 shadow-lg">
           <h3 className="font-oswald md:font-alfa font-bold text-2xl text-rg-orange uppercase mb-6 text-center">Abertura de Caixa</h3>
           
           <div className="mb-6">
              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Responsável *</label>
              <div className="grid grid-cols-3 gap-3">
                 {funcionarios.map(f => {
                   const mNome = f.name || f.nome || 'Desconhecido';
                   return (
                     <button 
                        key={f.id}
                        onClick={() => setFuncionario(mNome)}
                        className={`border p-4 rounded font-oswald uppercase tracking-widest transition-colors text-sm ${funcionario === mNome ? 'border-rg-orange bg-rg-orange/10 text-rg-orange' : 'border-white/20 text-white hover:bg-white/5 hover:border-gray-300'}`}
                     >
                       {mNome}
                     </button>
                   );
                 })}
              </div>
           </div>

           <div className="mb-6 border-t border-white/10 pt-6 mt-6">
              <h4 className="font-oswald uppercase text-rg-orange tracking-widest text-sm mb-4 flex items-center gap-2">
                 Data de hoje - {new Date(dataAberturaBase + 'T12:00:00').toLocaleDateString('pt-BR')}
              </h4>
               
              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Selecione o Dia da Semana para Filtrar Eventos *</label>
              <div className="grid grid-cols-5 gap-2 mb-6">
                 {[
                   { id: 3, label: 'Qua' },
                   { id: 4, label: 'Qui' },
                   { id: 5, label: 'Sex' },
                   { id: 6, label: 'Sáb' },
                   { id: 0, label: 'Dom' }
                 ].map(d => (
                    <button
                       key={d.id}
                       onClick={() => { setDiaSemanaSelecionado(d.id); setEventoSelecionado(''); }}
                       className={`p-2 rounded border font-oswald uppercase tracking-widest text-xs transition-colors ${diaSemanaSelecionado === d.id ? 'bg-rg-orange text-black border-rg-orange' : 'bg-[#0a0a0a] text-white border-white/20 hover:border-gray-400'}`}
                    >
                       {d.label}
                    </button>
                 ))}
              </div>

               <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Eventos de {evtDayStr.toLowerCase()} *</label>
                  {!eventoSelecionado ? (
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {eventosDoDia.map(evt => {
                             let datesStr = evtDayStr;
                             if (evt.selectedDates && Array.isArray(evt.selectedDates) && evt.selectedDates.length > 0) {
                                 const matchingDates = evt.selectedDates.filter((d: string) => getDayOfWeekNum(d) === diaSemanaSelecionado).sort();
                                 if (matchingDates.length > 0) {
                                     datesStr = matchingDates.map(d => d.split('-').reverse().join('/')).join(', ');
                                 }
                             }
                             return (
                             <button 
                               key={evt.id} 
                               onClick={() => { setEventoSelecionado(evt.id); setDataEdicaoEvento(''); }}
                               className={`border p-4 rounded flex flex-col justify-center items-center gap-1 transition-colors ${eventoSelecionado === evt.id ? 'border-rg-orange bg-rg-orange/10 text-rg-orange' : 'border-white/20 text-white hover:bg-white/5 hover:border-gray-300'}`}
                             >
                                <span className="font-oswald uppercase tracking-widest text-lg">{evt.emoji || '📅'} {evt.title}</span>
                                <span className="font-barlow text-sm text-gray-400">{datesStr} ( {evtDayStr} )</span>
                                {(evt.priceAdvance || evt.priceDoor) && (
                                  <div className="flex gap-4 mt-2 text-xs font-barlow text-gray-400">
                                    {evt.priceAdvance && <span>Antecipado: R$ {Number(evt.priceAdvance).toFixed(2).replace('.',',')}</span>}
                                    {evt.priceDoor && <span>Portaria: R$ {Number(evt.priceDoor).toFixed(2).replace('.',',')}</span>}
                                  </div>
                                )}
                                {evt.promo && <span className="mt-1 text-xs font-barlow text-green-500 bg-green-500/10 px-2 py-1 rounded">{evt.promo}</span>}
                             </button>
                             );
                          })}
                          {eventosDoDia.length === 0 && (
                             <p className="text-gray-500 font-barlow text-sm col-span-full text-center py-4 bg-white/5 border border-white/5 p-4 rounded">Nenhum evento semanal cadastrado para {evtDayStr}.</p>
                          )}
                       </div>
                    </div>
                 ) : (
                    <div className="flex flex-col gap-4">
                       <div className="bg-[#0a0a0a] p-4 border border-rg-orange rounded flex justify-between items-start cursor-pointer hover:bg-white/5 transition-colors" onClick={() => setEventoSelecionado('')} title="Clique para trocar o evento principal">
                          <div className="flex gap-3 text-rg-orange items-start">
                            <CalendarBlank size={24} className="mt-1 shrink-0" />
                            <div className="flex flex-col items-start text-left">
                               <p className="font-oswald uppercase tracking-widest leading-none mb-1">{eventos.find(e => e.id === eventoSelecionado)?.title}</p>
                               <p className="font-barlow text-sm opacity-80 mb-1">({evtDayStr})</p>
                            </div>
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); setEventoSelecionado(''); }} className="bg-white/5 px-3 py-2 rounded text-xs font-oswald uppercase text-gray-400 hover:text-white transition-colors border border-white/10 shrink-0">Trocar</button>
                       </div>

                       <div className="mt-2">
                          <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-3">Qual a edição / data do evento? *</label>
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                              {upcomingDatesForSelectedEvent.map((d: string) => {
                                const [y, m, day] = d.split('-');
                                const isSel = dataEdicaoEvento === d;
                                const isPast = d < dataAberturaBase;
                                return (
                                   <button 
                                      key={d}
                                      onClick={() => { if (!isPast) setDataEdicaoEvento(d) }}
                                      className={`p-3 rounded border font-oswald md:font-alfa font-bold tracking-widest text-sm transition-colors text-center ${isPast ? 'opacity-30 cursor-not-allowed bg-black text-gray-500 border-white/5' : isSel ? 'bg-rg-orange text-black border-rg-orange' : 'bg-black text-white border-white/20 hover:border-rg-orange'}`}
                                      disabled={isPast}
                                   >
                                      {day}/{m}
                                   </button>
                                );
                             })}
                          </div>
                       </div>
                    </div>
                 )}
           </div>

           <div className="mb-6">
              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Dinheiro no Caixa *</label>
              <div className="relative">
                 <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-barlow">R$</span>
                 <input 
                   type="number" 
                   value={valorInicial}
                   onChange={e => setValorInicial(e.target.value)}
                   placeholder="0.00"
                   className="w-full bg-[#0a0a0a] border border-white/20 p-4 pl-12 text-white font-barlow font-bold text-xl focus:border-rg-orange outline-none transition-colors"
                 />
              </div>
           </div>
           
           <button 
             onClick={handleConfirmaAbertura}
             className="w-full bg-rg-orange text-black font-oswald md:font-alfa font-bold text-xl uppercase py-4 rounded hover:bg-white transition-colors flex items-center justify-center gap-3"
           >
             <Wallet size={24} /> Abrir Caixa
           </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {bloqueado && (
             <div className="col-span-full bg-orange-500/10 border border-orange-500/50 text-orange-500 p-6 rounded flex items-center gap-4">
               <Warning size={40} />
               <div>
                  <h4 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-wider mb-1">Atenção: Caixa Aberto há mais de 24h!</h4>
                  <p className="font-barlow text-base text-orange-200">Existe um caixa aberto há mais de 24 horas. Para continuar, feche o caixa atual e abra um novo caixa.</p>
               </div>
             </div>
           )}

           <div className="bg-black border border-white/10 rounded p-6">
             <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2 flex items-center justify-between">
                Informações do Caixa Aberto
                <span className={`text-xs ml-4 ${alertaEvento === 'passou' ? 'text-red-500' : alertaEvento === '1hora' ? 'text-orange-500' : 'text-green-500'}`}>{tempoFaltante}</span>
             </h3>
             <div className="space-y-4 font-barlow text-lg text-gray-300 mb-6">
               <div className="flex flex-col border-b border-white/5 pb-2">
                 <span className="text-gray-500 font-oswald text-xs uppercase tracking-widest">Responsável</span>
                 <strong className="text-white text-xl uppercase font-oswald">{funcionarioAbertura}</strong>
               </div>
               <div className="flex flex-col border-b border-white/5 pb-2">
                 <span className="text-gray-500 font-oswald text-xs uppercase tracking-widest">Evento Vinculado</span>
                 <strong className="text-white text-xl uppercase font-oswald">{eventoCaixa?.title}</strong>
                 {eventoCaixa && (
                    <div className="flex flex-col gap-1 mt-2">
                       {eventoCaixa.priceAdvance && <span className="text-sm font-barlow text-gray-400">Antecipado: <strong className="text-white">R$ {Number(eventoCaixa.priceAdvance).toFixed(2).replace('.',',')}</strong></span>}
                       {eventoCaixa.priceDoor && <span className="text-sm font-barlow text-gray-400">Portaria: <strong className="text-white">R$ {Number(eventoCaixa.priceDoor).toFixed(2).replace('.',',')}</strong></span>}
                       {eventoCaixa.promo && <span className="text-sm font-barlow text-green-500 bg-green-500/10 px-2 py-1 rounded inline-block w-fit mt-1">{eventoCaixa.promo}</span>}
                    </div>
                 )}
               </div>
               <div className="flex justify-between border-b border-white/5 pb-2">
                 <span className="text-gray-500 font-oswald text-sm uppercase tracking-widest">Data Abertura</span>
                 <strong className="text-white text-sm">{horaAbertura?.toLocaleString('pt-BR')}</strong>
               </div>
               <div className="flex justify-between border-b border-white/5 pb-2">
                 <span className="text-gray-500 font-oswald text-sm uppercase tracking-widest">Tempo Aberto</span>
                 <strong className="text-white text-sm">{tempoDecorrido}</strong>
               </div>
               <div className="flex justify-between border-b border-white/5 pb-2">
                 <span className="text-gray-500 font-oswald text-sm uppercase tracking-widest">Valor Inicial</span>
                 <strong className="text-green-500 text-sm">R$ {valorInicialCaixa?.toFixed(2).replace('.', ',')}</strong>
               </div>
             </div>

             <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2">Resumo em Tempo Real</h3>
             
             {(() => {
                let dinheiro = 0;
                let pix = 0;
                let cartao = 0;
                let recebido = 0;

                comandasPagas.forEach(c => {
                   const v = Number(c.totalPago || 0);
                   recebido += v;
                   const fp = (c.formaPagamento || '').toLowerCase();
                   if (fp.includes('dinheiro')) dinheiro += v;
                   else if (fp.includes('pix')) pix += v;
                   else if (fp.includes('débito') || fp.includes('debito') || fp.includes('crédito') || fp.includes('credito')) cartao += v;
                });

                return (
                 <div className="space-y-4 font-barlow text-lg text-gray-300">
                   <div className="flex justify-between border-b border-white/5 pb-2">
                     <span>Troco Inicial:</span>
                     <strong className="text-white">R$ {valorInicialCaixa?.toFixed(2).replace('.', ',')}</strong>
                   </div>
                   <div className="flex justify-between border-b border-white/5 pb-2">
                     <span>Total Dinheiro:</span>
                     <strong className="text-white">R$ {dinheiro.toFixed(2).replace('.', ',')}</strong>
                   </div>
                   <div className="flex justify-between border-b border-white/5 pb-2">
                     <span>Total Pix:</span>
                     <strong className="text-white">R$ {pix.toFixed(2).replace('.', ',')}</strong>
                   </div>
                   <div className="flex justify-between border-b border-white/5 pb-2">
                     <span>Total Cartões:</span>
                     <strong className="text-white">R$ {cartao.toFixed(2).replace('.', ',')}</strong>
                   </div>
                   <div className="flex justify-between pt-2">
                     <span className="text-rg-orange font-bold font-oswald uppercase">Total Recebido (Pagas):</span>
                     <strong className="text-rg-orange font-oswald md:font-alfa font-bold text-2xl">R$ {recebido.toFixed(2).replace('.', ',')}</strong>
                   </div>
                 </div>
                );
             })()}
           </div>

           <div className="bg-black border border-white/10 rounded p-6 flex flex-col justify-between">
             <div className="mb-6">
               <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 border-b border-white/10 pb-2">Ações do Caixa</h3>
               <p className="font-barlow text-sm text-gray-400 mb-6">
                  Certifique-se de que todas as comandas e armários estejam fechados antes de encerrar o caixa.
               </p>
               {comandasAbertas.length > 0 && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded p-4 mb-4">
                     <p className="text-red-500 font-bold mb-2">Comandas ainda em aberto:</p>
                     <p className="text-white font-barlow text-sm mb-2">{comandasAbertas.length} comandas pendentes.</p>
                     <div className="flex gap-2 flex-wrap max-h-20 overflow-y-auto">
                        {comandasAbertas.map(ca => (
                           <span key={ca.id} className="bg-red-500 text-white text-xs px-2 py-1 rounded font-barlow">
                              Arm: {ca.armarioNumero}
                           </span>
                        ))}
                     </div>
                  </div>
               )}
             </div>
             <div>
               <button 
                 onClick={async () => {
                   if (comandasAbertas.length > 0) {
                      alert('Ainda existem comandas em aberto. Todas as comandas devem ser pagas e fechadas antes do fechamento do caixa.');
                      return;
                   }
                   setShowRelatorio(true);
                 }}
                 disabled={comandasAbertas.length > 0}
                 className="w-full bg-red-600 text-white font-oswald md:font-alfa font-bold text-2xl uppercase py-6 rounded hover:bg-red-500 transition-colors flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
               >
                  Ver Relatório e Fechar
               </button>
             </div>
           </div>
        </div>
      )}

      {showRelatorio && (
        <div className="mt-8 bg-black border border-white/10 rounded p-6 shadow-md mb-20 animate-fade-in">
           <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
             Relatório de Fechamento da Noite
           </h3>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                 <h4 className="font-oswald text-lg text-rg-orange uppercase tracking-widest mb-4">Por Pessoa/Armário</h4>
                 <div className="bg-[#111] p-4 rounded border border-white/5 max-h-[300px] overflow-y-auto">
                    {comandasPagas.map(c => (
                       <div key={c.id} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                          <span className="font-barlow text-white text-sm">{c.clienteNome} <span className="text-gray-500 text-xs">(Armário {c.armarioNumero})</span></span>
                          <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {Number(c.totalPago || 0).toFixed(2).replace('.', ',')}</span>
                       </div>
                    ))}
                    {comandasPagas.length === 0 && <p className="text-gray-500 text-sm">Nenhuma comanda paga neste turno.</p>}
                 </div>
                 <div className="flex justify-between mt-4 font-oswald md:font-alfa font-bold text-xl text-white bg-white/5 p-4 rounded">
                   <span>Somatória</span>
                   <span className="text-green-500">R$ {comandasPagas.reduce((acc, c) => acc + Number(c.totalPago || 0), 0).toFixed(2).replace('.', ',')}</span>
                 </div>
              </div>

              <div>
                 <h4 className="font-oswald text-lg text-rg-orange uppercase tracking-widest mb-4">Por Categoria / Serviços</h4>
                 <div className="bg-[#111] p-4 rounded border border-white/5 max-h-[300px] overflow-y-auto">
                    {(() => {
                       const ingressos: Record<string, {qtd: number, total: number}> = {};
                       const cats: Record<string, {qtd: number, total: number}> = {};
                       
                       comandasPagas.forEach(c => {
                          if (c.ingresso?.tipo && c.ingresso?.tipo !== 'site') {
                             const lbl = `Entrada ${c.ingresso.tipo}`;
                             if (!ingressos[lbl]) ingressos[lbl] = {qtd: 0, total: 0};
                             ingressos[lbl].qtd += 1;
                             ingressos[lbl].total += Number(c.ingresso.valor || 0);
                          }
                          (c.itens || []).forEach((item: any) => {
                             const cat = item.categoria || 'Geral';
                             if (!cats[cat]) cats[cat] = {qtd: 0, total: 0};
                             cats[cat].qtd += Number(item.qtd || 1);
                             cats[cat].total += Number(item.preco || 0) * Number(item.qtd || 1);
                          });
                       });

                       return (
                          <>
                            {Object.entries(ingressos).length > 0 && (
                               <>
                                 <div className="font-oswald text-gray-500 text-xs mb-2">Entradas Vendidas</div>
                                 {Object.entries(ingressos).map(([k, v]) => (
                                    <div key={k} className="flex justify-between items-center py-1">
                                       <span className="font-barlow text-white text-sm">{k} <span className="text-gray-500 text-xs">x{v.qtd}</span></span>
                                       <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {v.total.toFixed(2).replace('.', ',')}</span>
                                    </div>
                                 ))}
                                 <div className="h-px bg-white/10 my-4" />
                               </>
                            )}
                            <div className="font-oswald text-gray-500 text-xs mb-2">Consumo</div>
                            {Object.entries(cats).map(([k, v]) => (
                               <div key={k} className="flex justify-between items-center py-1">
                                  <span className="font-barlow text-white text-sm capitalize">{k} <span className="text-gray-500 text-xs">x{v.qtd}</span></span>
                                  <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {v.total.toFixed(2).replace('.', ',')}</span>
                               </div>
                            ))}
                          </>
                       );
                    })()}
                 </div>
                 <div className="flex flex-col gap-4 mt-4 bg-white/5 p-4 rounded">
                   <div className="flex justify-between font-oswald md:font-alfa font-bold text-xl text-white">
                     <span className="text-sm pt-1">Confirmar e Finalizar Turno</span>
                     <button onClick={async () => {
                       try {
                          const coms: any[] = [];
                          let totalEntradas = 0;
                          let totalConsumo = 0;
                          let totalDescontos = 0;
                          let recebidoAntecipado = 0;
                          const fps: any = {};
                          const prods: any = {};

                          comandasPagas.forEach(c => {
                             let vEntrada = Number(c.ingresso?.valor || 0);
                             let tEntrada = c.ingresso?.tipo || "Balcão";
                             let isSite = false;
                             if (c.ingresso?.tipo === 'site') {
                                isSite = true;
                                vEntrada = Number(c.ingresso?.valor || 0); // Keep for showing in comanda
                                recebidoAntecipado += vEntrada;
                             } else if (vEntrada > 0) {
                                totalEntradas += vEntrada;
                             }

                             let vConsumo = 0;
                             (c.itens || []).forEach((item: any) => {
                                const iV = Number(item.preco || 0) * Number(item.qtd || 1);
                                vConsumo += iV;
                                totalConsumo += iV;

                                const cat = item.categoria || "Sem Categoria";
                                if (!prods[cat]) prods[cat] = [];
                                
                                const dbItem = produtosDB.find(p => p.nome === item.nome) || {};
                                const custoUnit = Number(dbItem.precoCusto || item.precoCusto || 0);

                                const existing = prods[cat].find((p:any) => p.produto === item.nome);
                                if (existing) {
                                   existing.quantidade += Number(item.qtd || 1);
                                   existing.valorVendido += iV;
                                   existing.custoTotal += custoUnit * Number(item.qtd || 1);
                                   existing.lucroEstimado = existing.valorVendido - existing.custoTotal;
                                } else {
                                   const custoTot = custoUnit * Number(item.qtd || 1);
                                   prods[cat].push({
                                      produto: item.nome,
                                      quantidade: Number(item.qtd || 1),
                                      valorVendido: iV,
                                      custoTotal: custoTot,
                                      lucroEstimado: iV - custoTot
                                   });
                                }
                             });

                             const desc = Number(c.desconto || 0);
                             totalDescontos += desc;

                             const timeIn = new Date(c.horaEntrada).getTime();
                             const timeOut = new Date(c.horaSaida).getTime();
                             const durMins = (timeOut - timeIn) / 60000;
                             const perm = `${Math.floor(durMins/60)}h ${Math.floor(durMins%60)}m`;

                             const isDivPg = c.formaPagamento === 'Dividido';
                             const cFps: any = {};
                             if (isDivPg && c.divisaoPagamento) {
                                c.divisaoPagamento.forEach((dp: any) => {
                                   const dV = Number(dp.valor || 0);
                                   cFps[dp.forma] = dV;
                                   if (!fps[dp.forma]) fps[dp.forma] = { qtd: 0, total: 0 };
                                   fps[dp.forma].qtd += 1;
                                   fps[dp.forma].total += dV;
                                });
                             } else {
                                const fName = isSite ? "Antecipado pelo site" : (c.formaPagamento || "Não informado");
                                const vFinal = Math.max(0, (vEntrada + vConsumo) - desc);
                                cFps[fName] = vFinal;
                                if (!fps[fName]) fps[fName] = { qtd: 0, total: 0 };
                                fps[fName].qtd += 1;
                                fps[fName].total += vFinal;
                             }

                             coms.push({
                                horaEntrada: c.horaEntrada,
                                horaSaida: c.horaSaida,
                                permanencia: perm,
                                clienteNome: c.clienteNome,
                                armario: c.armarioNumero,
                                tipoEntrada: tEntrada,
                                valorEntrada: vEntrada,
                                valorConsumo: vConsumo,
                                valorTotal: (vEntrada + vConsumo),
                                formasPagamento: cFps
                             });
                          });

                          let estLucro = 0;
                          Object.values(prods).forEach((catArr: any) => {
                             catArr.forEach((p: any) => {
                                estLucro += p.lucroEstimado;
                             });
                          });

                          const totalBruto = totalEntradas + totalConsumo + recebidoAntecipado;
                          const totalLiquido = totalBruto - totalDescontos;

                          const relatorio = {
                             dataAbertura: horaAbertura ? new Date(horaAbertura).toISOString() : null,
                             dataFechamento: new Date().toISOString(),
                             funcionarioAbertura: funcionarioAbertura || 'Desconhecido',
                             funcionarioFechamento: 'Operador Atual', // could come from auth if we had it
                             evento: eventoCaixa ? eventoCaixa.title : 'Sem evento',
                             valorInicial: Number(valorInicialCaixa) || 0,
                             
                             totalEntradas,
                             totalConsumoBar: totalConsumo,
                             faturamentoBruto: totalBruto,
                             totalDescontos,
                             faturamentoLiquido: totalLiquido,
                             recebidoAntecipado,
                             
                             ticketMedio: comandasPagas.length > 0 ? (totalLiquido / comandasPagas.length) : 0,
                             qtComandas: comandasPagas.length,
                             lucroEstimadoProdutos: estLucro,

                             formasPagamento: fps,
                             comandas: coms,
                             resumoProdutos: prods
                          };
                          
                          await addDoc(collection(db, 'caixas_fechados'), relatorio);
                          
                          // After saving, generate exports locally for immediate access!
                          generateFechamentoPDF(relatorio);
                          generateFechamentoExcel(relatorio);

                       } catch(e) {
                          console.error('Erro ao salvar caixa', e);
                          alert('Erro ao processar fechamento do caixa.');
                       }
                       setShowRelatorio(false); 
                       onFecharCaixa(); 
                     }} className="bg-red-500 hover:bg-white hover:text-black transition-colors text-white text-sm px-6 py-2 rounded uppercase">Encerrar e Confirmar Fechamento</button>
                   </div>
                 </div>
              </div>
           </div>
        </div>
      )}



    </div>
  );
}
