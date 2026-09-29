import React, { useState, useEffect } from 'react';
import { Wallet, VideoCamera, Handshake, Star, Warning, LockKeyOpen, LockKey, CalendarBlank, MagnifyingGlass, ArrowLeft, ArrowRight, CheckCircle, FloppyDisk, DownloadSimple, Article, Phone, House, UsersThree, Clock, Plus, Trash, CreditCard, CurrencyDollar, UserPlus } from '@phosphor-icons/react';
import { collection, query, getDocs, doc, setDoc, addDoc, where, limit, onSnapshot, writeBatch } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { generateFechamentoPDF, generateFechamentoExcel } from '../../../lib/fechamentoExport';
import { registrarAuditoria } from '../utils/auditoria';
import { formatName, formatPhone } from '../../../utils/formValidation';

const cleanNameText = (val: string) => {
  if (!val) return '';
  return val.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF])/g, '').trim();
};

const TIPOS_LOCACAO_PADRAO = [
  {
    id: 'gravacao-conteudo',
    nome: 'Gravação de Conteúdo',
    categoria: 'Locações Privadas',
    valorDesc: 'R$ 100,00 / Pessoa',
    valorBase: 600,
    valorPorPessoa: 100,
    duracaoHoras: 2,
    capacidadeBase: 6,
    valorPessoaExtra: 150,
    taxaHoraExtra: 50,
    descricao: 'Acesso completo a todas as dependências do clube e limpeza. Base de até 6 pessoas (adicionais R$ 150/pessoa).'
  },
  {
    id: 'locacao-prive',
    nome: 'Locação Privê',
    categoria: 'Locações Privadas',
    valorDesc: 'R$ 900,00',
    valorBase: 900,
    valorPorPessoa: 0,
    duracaoHoras: 4,
    capacidadeBase: 10,
    valorPessoaExtra: 80,
    taxaHoraExtra: 80,
    descricao: 'Acesso completo, barman exclusivo e limpeza. Base de até 10 pessoas (adicionais R$ 80/pessoa).'
  },
  {
    id: 'festa-grupal',
    nome: 'Festa Grupal',
    categoria: 'Festas e Collabs',
    valorDesc: 'R$ 10 OFF no ingresso',
    valorBase: 0,
    valorPorPessoa: 0,
    duracaoHoras: 6,
    capacidadeBase: 15,
    valorPessoaExtra: 0,
    taxaHoraExtra: 50,
    descricao: 'Mínimo de 15 participantes pagantes. Acesso completo e barman exclusivo.'
  },
  {
    id: 'eventos-parceria',
    nome: 'Eventos Parceria',
    categoria: 'Festas e Collabs',
    valorDesc: 'R$ 20 OFF no ingresso',
    valorBase: 0,
    valorPorPessoa: 0,
    duracaoHoras: 6,
    capacidadeBase: 20,
    valorPessoaExtra: 0,
    taxaHoraExtra: 50,
    descricao: 'Mínimo de 20 participantes na lista. Divulgação em mailing e participação na bilheteria.'
  }
];

export function PDVCaixa({ caixaAberto, onFecharCaixa, onAbrirCaixa, horaAbertura, funcionarioAbertura, eventoCaixa, valorInicialCaixa, setActiveTab }: any) {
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

  // Novos states para o fluxo passo a passo de abertura obrigatorio
  const [stepAbertura, setStepAbertura] = useState<string>('responsavel');
  const [savingEstoqueId, setSavingEstoqueId] = useState<string | null>(null);
  const [recentCaixas, setRecentCaixas] = useState<any[]>([]);
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(true);
  const [searchStockTerm, setSearchStockTerm] = useState('');
  const [globalCaixa, setGlobalCaixa] = useState<any>(null);

  // STATES EXCLUSIVOS DO MODO LOCAÇÃO DO ESPAÇO
  const [tipoTurno, setTipoTurno] = useState<'evento' | 'locacao'>('evento');
  const [leadsLocacao, setLeadsLocacao] = useState<any[]>([]);
  const [loadingLeadsLocacao, setLoadingLeadsLocacao] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');

  const [locacaoNome, setLocacaoNome] = useState('Gravação de Conteúdo');
  const [tipoLocacaoSelecionadoId, setTipoLocacaoSelecionadoId] = useState<string>('gravacao-conteudo');
  const [tiposLocacaoDisponiveis, setTiposLocacaoDisponiveis] = useState<any[]>(TIPOS_LOCACAO_PADRAO);
  const [capacidadeBase, setCapacidadeBase] = useState<number>(6);
  const [valorPorPessoa, setValorPorPessoa] = useState<number>(100);
  const [valorPessoaExtra, setValorPessoaExtra] = useState<number>(150);
  const [locacaoContratanteNome, setLocacaoContratanteNome] = useState('');
  const [locacaoContratanteSobrenome, setLocacaoContratanteSobrenome] = useState('');
  const [locacaoContratanteWhatsapp, setLocacaoContratanteWhatsapp] = useState('');
  const [locacaoContratanteEmail, setLocacaoContratanteEmail] = useState('');
  const [locacaoContratanteCpf, setLocacaoContratanteCpf] = useState('');
  const [locacaoData, setLocacaoData] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  });
  const [locacaoHorarioInicio, setLocacaoHorarioInicio] = useState('15:00');
  const [locacaoDuracaoHoras, setLocacaoDuracaoHoras] = useState(2);

  const [locacaoValorTotal, setLocacaoValorTotal] = useState('600.00');
  const [locacaoSinalPago, setLocacaoSinalPago] = useState('300.00');
  const [locacaoMetodoSinal, setLocacaoMetodoSinal] = useState('Pix');
  const [locacaoTaxaHoraExtra, setLocacaoTaxaHoraExtra] = useState(50);

  const [locacaoParticipantes, setLocacaoParticipantes] = useState<Array<{
    id: string;
    nome: string;
    sobrenome: string;
    whatsapp: string;
    email: string;
    cpf: string;
  }>>([]);
  const [novoPartNome, setNovoPartNome] = useState('');
  const [novoPartSobrenome, setNovoPartSobrenome] = useState('');
  const [novoPartWhatsapp, setNovoPartWhatsapp] = useState('');
  const [novoPartEmail, setNovoPartEmail] = useState('');
  const [novoPartCpf, setNovoPartCpf] = useState('');

  // Estados para busca de clientes no Banco de Dados (CRM & Leads)
  const [crmCache, setCrmCache] = useState<any[] | null>(null);
  const [loadingCrm, setLoadingCrm] = useState(false);
  const [crmSearchContratante, setCrmSearchContratante] = useState('');
  const [crmResultsContratante, setCrmResultsContratante] = useState<any[]>([]);
  const [crmSearchConvidado, setCrmSearchConvidado] = useState('');
  const [crmResultsConvidado, setCrmResultsConvidado] = useState<any[]>([]);

  const carregarCrmCache = async () => {
    if (crmCache !== null) return crmCache;
    setLoadingCrm(true);
    try {
      const snapCrm = await getDocs(query(collection(db, 'crm_contatos'), limit(1000)));
      const snapLeads = await getDocs(query(collection(db, 'leads'), limit(500)));
      const list: any[] = [];
      const seen = new Set<string>();

      snapCrm.docs.forEach(d => {
        const data = d.data();
        const nomeCompleto = `${data.nome || ''} ${data.sobrenome || ''}`.trim() || data.name || '';
        const phone = (data.whatsapp || data.telefone || '').replace(/\D/g, '');
        const cpf = (data.documento || data.cpf || '').replace(/\D/g, '');
        const email = (data.email || '').toLowerCase().trim();
        const key = `${phone}_${cpf}_${email}_${nomeCompleto.toLowerCase()}`;
        if (!seen.has(key) && nomeCompleto) {
          seen.add(key);
          list.push({
            id: d.id,
            nome: data.nome || nomeCompleto.split(' ')[0] || '',
            sobrenome: data.sobrenome || nomeCompleto.split(' ').slice(1).join(' ') || '',
            nomeCompleto,
            whatsapp: data.whatsapp || data.telefone || '',
            cpf: data.documento || data.cpf || '',
            email: data.email || '',
            origem: 'CRM'
          });
        }
      });

      snapLeads.docs.forEach(d => {
        const data = d.data();
        const nomeCompleto = (data.name || '').trim();
        const phone = (data.phone || data.whatsapp || '').replace(/\D/g, '');
        const cpf = (data.cpf || data.documento || '').replace(/\D/g, '');
        const email = (data.email || '').toLowerCase().trim();
        const key = `${phone}_${cpf}_${email}_${nomeCompleto.toLowerCase()}`;
        if (!seen.has(key) && nomeCompleto) {
          seen.add(key);
          const parts = nomeCompleto.split(' ');
          list.push({
            id: d.id,
            nome: parts[0] || '',
            sobrenome: parts.slice(1).join(' ') || '',
            nomeCompleto,
            whatsapp: data.phone || data.whatsapp || '',
            cpf: data.cpf || data.documento || '',
            email: data.email || '',
            origem: 'Leads'
          });
        }
      });

      setCrmCache(list);
      return list;
    } catch(err) {
      console.error("Erro ao carregar contatos do CRM:", err);
      return [];
    } finally {
      setLoadingCrm(false);
    }
  };

  const buscarClientesNoBanco = async (termo: string) => {
    const limpo = termo.trim().toLowerCase();
    if (!limpo || limpo.length < 2) return [];
    const base = await carregarCrmCache();
    const numLimpo = termo.replace(/\D/g, '');
    return base.filter(c => {
      if (c.nomeCompleto.toLowerCase().includes(limpo)) return true;
      if (c.email && c.email.toLowerCase().includes(limpo)) return true;
      if (numLimpo && numLimpo.length >= 3) {
        const pClean = c.whatsapp.replace(/\D/g, '');
        const cClean = c.cpf.replace(/\D/g, '');
        if (pClean.includes(numLimpo) || cClean.includes(numLimpo)) return true;
      }
      return false;
    }).slice(0, 8);
  };

  const handleSelectContratanteCrm = (cliente: any) => {
    setLocacaoContratanteNome(cliente.nome);
    setLocacaoContratanteSobrenome(cliente.sobrenome);
    setLocacaoContratanteWhatsapp(cliente.whatsapp);
    setLocacaoContratanteCpf(cliente.cpf);
    setLocacaoContratanteEmail(cliente.email);
    if (!locacaoNome.trim() || locacaoNome.startsWith('Locação')) {
      setLocacaoNome(`Locação: ${cliente.nomeCompleto}`);
    }
    setCrmSearchContratante(cliente.nomeCompleto);
    setCrmResultsContratante([]);
  };

  const handleSelectConvidadoCrm = (cliente: any) => {
    const nomeCompleto = cliente.nomeCompleto || `${cliente.nome} ${cliente.sobrenome}`.trim();
    const exists = locacaoParticipantes.some(p => 
      (cliente.cpf && p.cpf && cliente.cpf.replace(/\D/g, '') === p.cpf.replace(/\D/g, '')) ||
      (cliente.whatsapp && p.whatsapp && cliente.whatsapp.replace(/\D/g, '') === p.whatsapp.replace(/\D/g, '')) ||
      (p.nome.toLowerCase() === cliente.nome.toLowerCase() && p.sobrenome.toLowerCase() === cliente.sobrenome.toLowerCase())
    );
    if (exists) {
      alert("Este participante já está adicionado na lista!");
      return;
    }
    setLocacaoParticipantes(prev => [...prev, {
      id: `crm-${cliente.id}-${Date.now()}`,
      nome: cliente.nome,
      sobrenome: cliente.sobrenome,
      whatsapp: cliente.whatsapp,
      cpf: cliente.cpf,
      email: cliente.email
    }]);
    setCrmSearchConvidado('');
    setCrmResultsConvidado([]);
  };

  useEffect(() => {
     import('firebase/firestore').then(({ doc, onSnapshot }) => {
        const unsub = onSnapshot(doc(db, "admin_config", "pdv_caixa_atual"), (snap) => {
           if (snap.exists() && snap.data().aberto) {
              setGlobalCaixa(snap.data());
           } else {
              setGlobalCaixa(null);
           }
        });
        return () => unsub();
     });
  }, []);

  // Sincronizar ultimos caixas fechados para download
  useEffect(() => {
     if (!caixaAberto) {
        getDocs(collection(db, 'caixas_fechados')).then(snap => {
           const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
           list.sort((a: any, b: any) => new Date(b.dataFechamento || 0).getTime() - new Date(a.dataFechamento || 0).getTime());
           setRecentCaixas(list.slice(0, 10));
        }).catch(err => console.error("Erro ao carregar historico de caixas", err));
     }
  }, [caixaAberto]);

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

      const qOpen = query(collection(db, 'comandas'), where('status', 'in', ['aberta', 'reservado']));
      const qRecentPaid = query(collection(db, 'comandas'), where('createdAt', '>=', horaAbertura.toISOString()), limit(500));
      
      const unsubOpen = onSnapshot(qOpen, (sOpen) => {
        const abertas = sOpen.docs.map(d => ({ id: d.id, ...d.data() }));
        setComandasAbertas(abertas);
      }, (err) => console.error("Erro listener comandas abertas no caixa:", err));

      const unsubPaid = onSnapshot(qRecentPaid, (sPaid) => {
        const pagas = sPaid.docs.map(d => ({ id: d.id, ...d.data() })).filter((c: any) => {
          if (c.status !== 'paga') return false;
          const hSaida = c.horaSaida ? new Date(c.horaSaida) : null;
          return hSaida && hSaida > horaAbertura;
        });
        setComandasPagas(pagas);
      }, (err) => console.error("Erro listener comandas pagas no caixa:", err));

      return () => {
        unsubOpen();
        unsubPaid();
      };
    }
  }, [caixaAberto, horaAbertura ? horaAbertura.getTime() : null]);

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
        const deduplicated = [
           { id: '1', name: 'Anderson' },
           { id: '3', name: 'Marcelo' },
           { id: '4', name: 'Freela' }
        ];
        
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

  // Carregar categorias e itens cadastrados no site (/locacao)
  useEffect(() => {
    (async () => {
      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const snap = await getDoc(doc(db, 'site-content', 'location'));
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            const list: any[] = [];
            data.categories.forEach((cat: any) => {
              (cat.items || []).forEach((it: any) => {
                const isGravacao = it.id?.includes('gravacao') || it.name?.toLowerCase().includes('gravação');
                const isPrive = it.id?.includes('prive') || it.name?.toLowerCase().includes('privê');
                const isFesta = it.id?.includes('festa') || it.name?.toLowerCase().includes('festa');
                const dur = parseInt(it.duracao) || (isGravacao ? 2 : isPrive ? 4 : 6);
                const cap = parseInt(it.capacidade?.replace(/\D/g, '')) || (isGravacao ? 6 : isPrive ? 10 : isFesta ? 15 : 20);
                list.push({
                  id: it.id || it.name,
                  nome: it.name,
                  categoria: cat.name,
                  valorDesc: it.valor,
                  valorBase: isGravacao ? 600 : isPrive ? 900 : 0,
                  valorPorPessoa: isGravacao ? 100 : 0,
                  duracaoHoras: dur,
                  capacidadeBase: cap,
                  valorPessoaExtra: isGravacao ? 150 : isPrive ? 80 : 0,
                  taxaHoraExtra: 50,
                  descricao: (it.incluso || []).join(' ') || it.capacidade
                });
              });
            });
            if (list.length > 0) {
              setTiposLocacaoDisponiveis(list);
            }
          }
        }
      } catch (e) {
        console.error("Erro ao carregar tipos de locação do site:", e);
      }
    })();
  }, []);

  const recalcularValoresComParticipantes = (participantesCount: number, tipoId = tipoLocacaoSelecionadoId) => {
    const isGravacao = tipoId.includes('gravacao') || locacaoNome.toLowerCase().includes('gravação');
    const isPrive = tipoId.includes('prive') || locacaoNome.toLowerCase().includes('privê');

    if (isGravacao) {
      const extras = Math.max(0, participantesCount - 6);
      const total = 600 + (extras * 150);
      setLocacaoValorTotal(total.toFixed(2));
    } else if (isPrive) {
      const extras = Math.max(0, participantesCount - 10);
      const total = 900 + (extras * 80);
      setLocacaoValorTotal(total.toFixed(2));
    }
  };

  const handleSelecionarTipoLocacao = (tipo: any) => {
    setTipoLocacaoSelecionadoId(tipo.id);
    setLocacaoNome(tipo.nome);
    setLocacaoDuracaoHoras(tipo.duracaoHoras);
    setCapacidadeBase(tipo.capacidadeBase);
    setValorPorPessoa(tipo.valorPorPessoa || 0);
    setValorPessoaExtra(tipo.valorPessoaExtra || 0);
    setLocacaoTaxaHoraExtra(tipo.taxaHoraExtra || 50);

    const qtdTotal = Math.max(1, locacaoParticipantes.length);
    if (tipo.id.includes('gravacao') || tipo.nome.toLowerCase().includes('gravação')) {
      const extras = Math.max(0, qtdTotal - 6);
      const total = 600 + (extras * 150);
      setLocacaoValorTotal(total.toFixed(2));
      setLocacaoSinalPago((total * 0.5).toFixed(2));
    } else if (tipo.id.includes('prive') || tipo.nome.toLowerCase().includes('privê')) {
      const extras = Math.max(0, qtdTotal - 10);
      const total = 900 + (extras * 80);
      setLocacaoValorTotal(total.toFixed(2));
      setLocacaoSinalPago((total * 0.5).toFixed(2));
    } else {
      const baseVal = tipo.valorBase || 0;
      setLocacaoValorTotal(baseVal > 0 ? baseVal.toFixed(2) : '0.00');
      setLocacaoSinalPago((baseVal * 0.5).toFixed(2));
    }
  };

  // Carregar solicitações do formulário da página /locacao
  useEffect(() => {
    if (!caixaAberto && tipoTurno === 'locacao') {
      setLoadingLeadsLocacao(true);
      getDocs(collection(db, 'leads')).then(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() as any }))
          .filter(lead => {
            const orig = (lead.origin || '').toLowerCase();
            return orig.includes('locação') || orig.includes('locacao') || (Array.isArray(lead.tags) && lead.tags.includes('RES_LOCACAO'));
          });
        list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        setLeadsLocacao(list);
      }).catch(err => {
        console.error("Erro ao buscar leads de locação:", err);
      }).finally(() => {
        setLoadingLeadsLocacao(false);
      });
    }
  }, [caixaAberto, tipoTurno]);

  const calculateHorarioFim = (horaInicio: string, duracaoHoras: number) => {
    if (!horaInicio) return '17:00';
    const [h, m] = horaInicio.split(':').map(Number);
    const endH = (h + Number(duracaoHoras || 2)) % 24;
    return `${String(endH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
  };

  const handleSelectLeadLocacao = (lead: any) => {
    setSelectedLeadId(lead.id);
    const fullName = lead.name || '';
    const parts = fullName.trim().split(' ');
    const fName = parts[0] || '';
    const lName = parts.slice(1).join(' ') || '';

    const orig = (lead.origin || '').trim();
    setLocacaoNome(orig ? `Locação: ${orig.replace('Reserva Form:', '').trim()}` : `Locação: ${fullName}`);
    setLocacaoContratanteNome(fName);
    setLocacaoContratanteSobrenome(lName);
    setLocacaoContratanteWhatsapp(lead.phone || '');
    setLocacaoContratanteEmail(lead.email || '');
    setLocacaoContratanteCpf(lead.cpf || '');

    if (lead.reservationDate) {
      setLocacaoData(lead.reservationDate);
    }
    if (lead.reservationTime) {
      setLocacaoHorarioInicio(lead.reservationTime);
    }

    const origLower = orig.toLowerCase();
    if (origLower.includes('gravacao') || origLower.includes('gravação')) {
      setLocacaoDuracaoHoras(2);
      setLocacaoValorTotal('600.00'); // 6 pessoas x 100
      setLocacaoSinalPago('300.00');
    } else if (origLower.includes('prive') || origLower.includes('privê')) {
      setLocacaoDuracaoHoras(4);
      setLocacaoValorTotal('900.00');
      setLocacaoSinalPago('450.00');
    }

    if (fullName) {
      setLocacaoParticipantes([
        {
          id: 'lead-master-1',
          nome: fName,
          sobrenome: lName,
          whatsapp: lead.phone || '',
          email: lead.email || '',
          cpf: lead.cpf || ''
        }
      ]);
    }
  };

  const handleAddParticipant = () => {
    if (!novoPartNome.trim()) {
      alert("Por favor, informe ao menos o primeiro nome do participante.");
      return;
    }
    const novo = {
      id: `part-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      nome: formatName(novoPartNome),
      sobrenome: formatName(novoPartSobrenome),
      whatsapp: formatPhone(novoPartWhatsapp),
      email: novoPartEmail.toLowerCase().trim(),
      cpf: novoPartCpf.replace(/\D/g, '')
    };
    setLocacaoParticipantes(prev => { const updated = [...prev, novo]; recalcularValoresComParticipantes(updated.length); return updated; });
    setNovoPartNome('');
    setNovoPartSobrenome('');
    setNovoPartWhatsapp('');
    setNovoPartEmail('');
    setNovoPartCpf('');
  };

  const handleRemoveParticipant = (id: string) => {
    setLocacaoParticipantes(prev => { const updated = prev.filter(p => p.id !== id); recalcularValoresComParticipantes(updated.length); return updated; });
  };

  const handleAbrirCaixaLocacao = async () => {
    if (!funcionario || funcionario === 'novo') {
      alert("Selecione o funcionário responsável pela abertura.");
      return;
    }
    if (!locacaoNome.trim()) {
      alert("Por favor, informe o nome ou descrição da locação.");
      return;
    }
    if (!locacaoContratanteNome.trim()) {
      alert("Por favor, informe o nome do contratante responsável pela locação.");
      return;
    }
    if (locacaoParticipantes.length === 0) {
      alert("Por favor, cadastre ao menos 1 participante na locação.");
      return;
    }

    // Verificar se há comandas abertas de turnos anteriores
    try {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const qComandas = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
      const snapComandas = await getDocs(qComandas);
      if (!snapComandas.empty) {
        const detalhesAbertas = snapComandas.docs.map(d => {
          const cd = d.data();
          return `• ${cd.clienteNome || 'Cliente'} (Armário ${cd.armarioNumero || cd.armarioId || 'S/N'})`;
        }).join('\n');

        const msg = `Não é possível abrir um novo caixa enquanto houver comanda(s) em aberto:\n\n${detalhesAbertas}\n\nÉ obrigatório dar baixa ou fechar as comandas pendentes antes de iniciar um novo turno.`;
        if (setActiveTab) {
          const querIrFechamento = window.confirm(`${msg}\n\nDeseja ir para a tela de Fechamento/Comandas para verificar estas comandas?`);
          if (querIrFechamento) {
            setActiveTab('fechamento');
          }
        } else {
          alert(msg);
        }
        return;
      }
    } catch(errComandas) {
      console.error("Erro ao verificar comandas abertas:", errComandas);
    }

    const valTroco = parseFloat(valorInicial || '0');
    const valorTotalNum = parseFloat(locacaoValorTotal || '0');
    const sinalPagoNum = parseFloat(locacaoSinalPago || '0');
    const saldoRestanteNum = Math.max(0, valorTotalNum - sinalPagoNum);
    const horaFimPrevisto = calculateHorarioFim(locacaoHorarioInicio, locacaoDuracaoHoras);

    try {
      // 1. Alocar armários livres para cada participante
      const snapArm = await getDocs(collection(db, 'pdv_armarios'));
      const armariosLivres = snapArm.docs
        .map(d => ({ id: d.id, ...d.data() as any }))
        .filter(a => a.categoria === 'Armário' && a.status === 'livre');

      const { doc, setDoc, updateDoc, writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);

      const participantesAlocados: any[] = [];
      let armIdx = 0;

      for (const p of locacaoParticipantes) {
        const arm = armariosLivres[armIdx];
        armIdx++;
        const armNumero = arm ? (arm.numero || arm.id) : null;
        const comandaId = `LOC_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
        const comandaNumero = armNumero ? parseInt(armNumero, 10) : (100 + armIdx);

        const nomeCompleto = `${p.nome} ${p.sobrenome}`.trim();
        const comandaData = {
          id: comandaId,
          numeroComanda: comandaNumero,
          clienteNome: nomeCompleto,
          clienteWhatsapp: p.whatsapp,
          clienteEmail: p.email,
          clienteCpf: p.cpf,
          armarioNumero: armNumero,
          armarioId: armNumero,
          status: 'aberta',
          tipoEntrada: 'Locação',
          valorEntrada: 0, // Regra solicitada: entrada zerada, só cobra produtos consumidos!
          itens: [],
          totalConsumo: 0,
          totalPago: 0,
          horaEntrada: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          isLocacao: true,
          locacaoNome: locacaoNome,
          contratantePrincipal: `${locacaoContratanteNome} ${locacaoContratanteSobrenome}`.trim()
        };

        batch.set(doc(db, 'comandas', comandaId), comandaData);

        if (arm) {
          batch.update(doc(db, 'pdv_armarios', arm.id), {
            status: 'ocupado',
            clienteNome: nomeCompleto,
            clienteWhatsapp: p.whatsapp,
            clienteEmail: p.email,
            clienteCpf: p.cpf,
            comandaAtualId: comandaId,
            horaEntrada: new Date().toISOString(),
            reservadoEm: null,
            eventDate: locacaoData
          });
        }

        participantesAlocados.push({
          ...p,
          comandaId,
          armarioNumero
        });
      }

      await batch.commit();

      // 2. Montar objeto com metadados completos da locação
      const locacaoObj = {
        isLocacao: true,
        nome: locacaoNome,
        contratanteNome: locacaoContratanteNome,
        contratanteSobrenome: locacaoContratanteSobrenome,
        contratanteWhatsapp: locacaoContratanteWhatsapp,
        contratanteEmail: locacaoContratanteEmail,
        contratanteCpf: locacaoContratanteCpf,
        dataLocacao: locacaoData,
        horarioInicio: locacaoHorarioInicio,
        duracaoHoras: Number(locacaoDuracaoHoras),
        horarioFimPrevisto: horaFimPrevisto,
        valorTotal: valorTotalNum,
        sinalPago: sinalPagoNum,
        metodoPagamentoSinal: locacaoMetodoSinal,
        saldoRestante: saldoRestanteNum,
        taxaHoraExtraPessoa: Number(locacaoTaxaHoraExtra || 50),
        participantes: participantesAlocados,
        quantidadeParticipantes: participantesAlocados.length
      };

      const eventoObj = {
        id: 'locacao-privada',
        title: locacaoNome,
        date: locacaoData,
        isLocacao: true,
        startTime: locacaoHorarioInicio,
        closingTime: horaFimPrevisto,
        duracaoHoras: Number(locacaoDuracaoHoras),
        locacaoData: locacaoObj
      };

      // 3. Salvar no admin_config/pdv_caixa_atual
      await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
        aberto: true,
        isLocacao: true,
        horaAbertura: new Date(),
        funcionario: funcionario,
        valorInicial: valTroco,
        evento: eventoObj
      });

      // 4. Se veio de um lead de locação, atualizar status
      if (selectedLeadId) {
        try {
          await updateDoc(doc(db, 'leads', selectedLeadId), {
            status: 'atendido_pdv',
            dataAtendimento: new Date().toISOString(),
            caixaAbertoPor: funcionario
          });
        } catch(eLeadUp) {
          console.error("Erro ao atualizar lead de locação:", eLeadUp);
        }
      }

      // 5. Auditoria
      await registrarAuditoria('abertura_caixa_locacao', {
        funcionario,
        locacao: locacaoNome,
        valorTotal: valorTotalNum,
        sinalPago: sinalPagoNum,
        metodoPagamentoSinal: locacaoMetodoSinal,
        saldoRestante: saldoRestanteNum,
        duracaoHoras: locacaoDuracaoHoras,
        participantes: participantesAlocados.length
      }, funcionario);

      onAbrirCaixa(valTroco, funcionario, eventoObj);

    } catch (err) {
      console.error("Erro ao abrir caixa de locação:", err);
      alert("Erro ao abrir caixa de locação. Verifique o console.");
    }
  };

  const handleConfirmaAbertura = async () => {
    if (tipoTurno === 'locacao') {
      return handleAbrirCaixaLocacao();
    }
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

    if (globalCaixa?.aberto) {
      alert("O caixa deste evento já está aberto no sistema!");
      const evt = eventos.find((e: any) => e.id === eventoSelecionado);
      onAbrirCaixa(Number(globalCaixa.valorInicial || 0), globalCaixa.funcionario || funcionario, globalCaixa.evento || { ...evt, date: dataEdicaoEvento });
      return;
    }

    try {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const qComandas = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
      const snapComandas = await getDocs(qComandas);
      if (!snapComandas.empty) {
        const detalhesAbertas = snapComandas.docs.map(d => {
          const cd = d.data();
          return `• ${cd.clienteNome || 'Cliente'} (Armário ${cd.armarioNumero || cd.armarioId || 'S/N'})`;
        }).join('\n');

        const msg = `Não é possível abrir um novo caixa enquanto houver comanda(s) em aberto:\n\n${detalhesAbertas}\n\nÉ obrigatório dar baixa ou cancelar as comandas pendentes antes de iniciar um novo turno.`;
        if (setActiveTab) {
          const querIrFechamento = window.confirm(`${msg}\n\nDeseja ir para a tela de Fechamento/Comandas para verificar estas comandas?`);
          if (querIrFechamento) {
            setActiveTab('fechamento');
          }
        } else {
          alert(msg);
        }
        return;
      }
    } catch(errComandas) {
      console.error("Erro ao verificar comandas abertas:", errComandas);
    }

    // SALVAR ESTOQUES DE FORMA AUTOMÁTICA
    const { doc, updateDoc } = await import('firebase/firestore');
    for (const p of produtosDB) {
       const inp = document.getElementById(`est-${p.id}`) as HTMLInputElement;
       if (inp) {
          const valNum = parseInt(inp.value || '0');
          if (valNum !== p.estoqueAtual) {
             try {
                await updateDoc(doc(db, 'pdv_produtos', p.id), { estoqueAtual: Number(valNum) });
                console.log(`Estoque de ${p.nome} autoverificado e salvo como ${valNum}`);
             } catch (eOnEstoque) {
                console.error(`Erro ao salvar estoque para ${p.nome}:`, eOnEstoque);
             }
          }
       }
    }

    // RESERVA AUTOMATICA DE ARMARIOS
    try {
        const evt = eventos.find((e: any) => e.id === eventoSelecionado);
        if (evt) {
            const qsArm = await getDocs(collection(db, 'pdv_armarios'));
            const todosArmarios = qsArm.docs.map(d => ({id: d.id, ...d.data() as any}));
            const armariosDisponiveis = todosArmarios
              .filter(a => a.categoria === 'Armário' && a.status === 'livre' && parseInt(a.numero) >= 30 && parseInt(a.numero) <= 70);
            
            // Randomizar armariosDisponiveis
            armariosDisponiveis.sort(() => Math.random() - 0.5);

            const qCompras = query(collection(db, 'compras'));
            const snapCompras = await getDocs(qCompras);
            
            let alocadosCount = 0;
            const evtDateBR = dataEdicaoEvento.split('-').reverse().join('/');
            
            const eventDateMap: Record<string, string> = {};
            eventos.forEach((ev: any) => {
              if (ev.title && ev.date) {
                eventDateMap[ev.title.toUpperCase().trim()] = ev.date;
              }
            });

            const getEventDateOfDoc = (c: any) => {
              if (c.eventDate) return c.eventDate;
              if (c.dateStr) {
                const parts = c.dateStr.split('/');
                if (parts.length === 3) {
                  return `${parts[2]}-${parts[1]}-${parts[0]}`;
                }
              }
              if (c.dataEvento) return c.dataEvento;
              const title = (c.ingresso?.eventoNome || c.eventoId || c.eventoNome || c.items?.title || "").toUpperCase().trim();
              if (title && eventDateMap[title]) {
                return eventDateMap[title];
              }
              return null;
            };

            const targetTitle = (evt.title || "").toUpperCase().trim();
            const targetId = String(eventoSelecionado || "");

            for (const compDoc of snapCompras.docs) {
               const c = compDoc.data();
               const docTitle = (c.nomeEvento || c.eventoId || c.ingresso?.eventoNome || c.items?.title || "").toUpperCase().trim();
               const matchEvent = 
                  (c.eventId && String(c.eventId) === targetId) ||
                  (c.eventoId && String(c.eventoId) === targetId) ||
                  (targetTitle && docTitle.includes(targetTitle));
               
               const evDateStr = getEventDateOfDoc(c);
               const cleanEvDate = evDateStr ? evDateStr.split('T')[0].trim() : '';
               const cleanEvDateBR = cleanEvDate.includes('-') ? cleanEvDate.split('-').reverse().join('/') : cleanEvDate;
               const matchDate = cleanEvDate === dataEdicaoEvento || cleanEvDateBR === evtDateBR;

               const isApproved = ['aprovado', 'approved', 'confirmed', 'pendente', 'pending', 'pendente_mp'].includes(c.statusPagamento || c.status);
               
               if (matchEvent && matchDate && isApproved && !c.usado) {
                  const voucherCode = c.codigoIngresso || compDoc.id;
                  const cpfClean = (c.clienteCpf || c.customerDetails?.document || '').replace(/\D/g, '');
                  const emailClean = (c.email || c.customerEmail || c.clienteEmail || '').toLowerCase().trim();

                  // Checar se já existe armário alocado/reservado para este voucher, CPF ou e-mail
                  const existingLocker = todosArmarios.find(a => 
                    (voucherCode && a.codigoSite === voucherCode) ||
                    (cpfClean && a.clienteCpf && a.clienteCpf.replace(/\D/g, '') === cpfClean) ||
                    (emailClean && a.clienteEmail && a.clienteEmail.toLowerCase().trim() === emailClean)
                  );

                  if (existingLocker) {
                    if (!c.armarioAlocado || c.armarioAlocado !== existingLocker.numero) {
                      await updateDoc(compDoc.ref, { armarioAlocado: existingLocker.numero });
                    }
                    continue;
                  }

                  if (!c.armarioAlocado) {
                    if (armariosDisponiveis.length === 0) break;
                    const armAlocado = armariosDisponiveis.pop();
                    if (armAlocado) {
                        const newArmData = {
                           status: 'reservado',
                           clienteNome: c.nome || c.customerName || c.clienteNome || 'Comprador Online',
                           clienteEmail: c.email || c.customerEmail || c.clienteEmail || '',
                           clienteWhatsapp: c.whatsapp || c.celular || c.customerCel || '',
                           clienteCpf: c.clienteCpf || c.customerDetails?.document || '',
                           codigoSite: voucherCode,
                           eventDate: dataEdicaoEvento,
                           reservadoEm: new Date().toISOString()
                        };
                        await updateDoc(doc(db, 'pdv_armarios', armAlocado.id), newArmData);
                        await updateDoc(compDoc.ref, { armarioAlocado: armAlocado.numero });
                        todosArmarios.push({ id: armAlocado.id, ...newArmData, numero: armAlocado.numero });
                        alocadosCount++;
                    }
                  }
               }
            }
            console.log(`Reservados ${alocadosCount} armários automaticamente para compras online.`);
        }
    } catch(errA) {
       console.error("Erro na alocação automatica de armarios:", errA);
    }

    const evt = eventos.find((e: any) => e.id === eventoSelecionado);
    
    // REGISTRAR NO BANCO QUE O CAIXA ESTÁ ABERTO
    try {
        const { doc, setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
           aberto: true,
           horaAbertura: new Date(),
           funcionario: funcionario,
           evento: { ...evt, date: dataEdicaoEvento },
           valorInicial: val
        });
    } catch(errCaixa) {
        console.error("Erro ao registrar abertura global do caixa:", errCaixa);
    }

    // LOG ABERTURA DE CAIXA NA AUDITORIA
    try {
        await registrarAuditoria('abertura_caixa', {
            evento: evt?.title || 'N/A',
            funcionario: funcionario,
            valorInicial: val,
            dataAbertura: new Date().toISOString(),
        }, funcionario);
    } catch(errLog) {
        console.error('[Auditoria] Erro ao registrar abertura de caixa:', errLog);
    }

    onAbrirCaixa(val, funcionario, { ...evt, date: dataEdicaoEvento });
  };

  const handleUpdateEstoque = async (prodId: string, novoEstoqueVal: number) => {
     setSavingEstoqueId(prodId);
     try {
        const { doc, updateDoc } = await import('firebase/firestore');
        await updateDoc(doc(db, 'pdv_produtos', prodId), { estoqueAtual: Number(novoEstoqueVal) });
        setProdutosDB(prev => prev.map(p => p.id === prodId ? { ...p, estoqueAtual: Number(novoEstoqueVal) } : p));
     } catch (err) {
        console.error("Erro ao salvar produto estoque:", err);
        alert("Erro ao salvar o estoque");
     } finally {
        setSavingEstoqueId(null);
     }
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
        <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full mt-4">
           {/* Assistente de Passos de Abertura */}
           <div className="bg-black/50 border border-white/10 p-6 rounded shadow-lg">
               <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-4">
                   {(tipoTurno === 'locacao' ? [
                      { key: 'responsavel', label: '1. Responsável', emoji: '👤' },
                      { key: 'evento', label: '2. Horários', emoji: '🏠' },
                      { key: 'contratante', label: '3. Contratante', emoji: '🧑‍💼' },
                      { key: 'valores_locacao', label: '4. Valores & Sinal', emoji: '💵' },
                      { key: 'participantes', label: '5. Convidados', emoji: '👥' }
                   ] : [
                      { key: 'responsavel', label: '1. Responsável', emoji: '👤' },
                      { key: 'evento', label: '2. Evento', emoji: '📅' },
                      { key: 'valor_inicial', label: '3. Valor Inicial', emoji: '💵' },
                      { key: 'estoque', label: '4. Estoque', emoji: '📦' }
                   ]).map((stepItem, idx, allSteps) => {
                      const currentIdx = allSteps.findIndex(s => s.key === stepAbertura);
                      const isPassed = currentIdx >= idx;
                      const isCurrent = stepAbertura === stepItem.key;
                     return (
                        <div key={stepItem.key} className="flex flex-col items-center gap-1 shrink-0">
                           <div className={`w-8 h-8 rounded-full flex items-center justify-center font-oswald text-xs font-bold transition-all ${isCurrent ? 'bg-[#ff4d00] text-black font-extrabold ring-4 ring-[#ff4d00]/20 scale-110' : isPassed ? 'bg-green-500 text-black' : 'bg-[#0f0f0f] border border-white/20 text-gray-400'}`}>
                              {isPassed && !isCurrent ? '✓' : idx + 1}
                           </div>
                           <span className={`text-[10px] md:text-xs font-oswald uppercase tracking-wider ${isCurrent ? 'text-[#ff4d00] font-bold' : isPassed ? 'text-green-500' : 'text-gray-500'}`}>
                              {stepItem.label.split('. ')[1]}
                           </span>
                        </div>
                     );
                  })}
               </div>

               {/* PASSO 1 - RESPONSÁVEL */}
               {stepAbertura === 'responsavel' && (
                  <div className="animate-fadeIn">
                     <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-4 flex items-center gap-2">
                        <span>👤</span> Escolha o Responsável pelo Caixa
                     </h3>
                     <p className="font-barlow text-gray-400 text-sm mb-6">Selecione o operador responsável pelo turno atual.</p>

                     <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {funcionarios.map(f => {
                          const mNome = cleanNameText(f.name || f.nome || 'Desconhecido');
                          return (
                            <button 
                               key={f.id}
                               onClick={() => setFuncionario(mNome)}
                               className={`border p-4 rounded font-oswald uppercase tracking-widest transition-all text-sm flex flex-col items-center justify-center gap-2 ${funcionario === mNome ? 'border-[#ff4d00] bg-[#ff4d00]/15 text-[#ff4d00] font-bold shadow-[0_0_15px_rgba(242,34,136,0.1)]' : 'border-white/10 text-white bg-black/45 hover:bg-white/5 hover:border-gray-500'}`}
                            >
                               <span>{mNome}</span>
                            </button>
                          );
                        })}
                     </div>

                     <div className="flex justify-end gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => {
                              if (!funcionario) {
                                 alert("Por favor, selecione o responsável!");
                                 return;
                              }
                              setStepAbertura('evento');
                           }}
                           className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white transition-all flex items-center gap-2"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 2 - EVENTO OU LOCAÇÃO */}
               {stepAbertura === 'evento' && (
                  <div className="animate-fadeIn">
                     {/* SELETOR DE MODALIDADE DE TURNO */}
                     <div className="flex bg-[#0a0a0a] p-1.5 rounded-lg border border-white/10 mb-6 gap-2">
                        <button
                           type="button"
                           onClick={() => setTipoTurno('evento')}
                           className={`flex-1 py-3 px-4 rounded font-oswald uppercase tracking-wider text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all ${tipoTurno === 'evento' ? 'bg-[#ff4d00] text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                        >
                           <CalendarBlank size={18} />
                           <span>Evento do Clube (Qua - Dom)</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              setTipoTurno('locacao');
                              if (!locacaoNome) setLocacaoNome('Locação Privada do Espaço');
                           }}
                           className={`flex-1 py-3 px-4 rounded font-oswald uppercase tracking-wider text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all ${tipoTurno === 'locacao' ? 'bg-[#ff4d00] text-black shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                        >
                           <House size={18} />
                           <span>Locação do Espaço (Privado)</span>
                        </button>
                     </div>

                     {tipoTurno === 'evento' ? (
                        <>
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-4 flex items-center gap-2">
                              <span>📅</span> Selecione o Evento do Turno
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-6">Defina o evento e a edição/data correspondente para realizar as vendas.</p>

                           <div className="mb-6">
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Filtrar por dia da semana</label>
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
                                       className={`p-2 rounded border font-oswald uppercase tracking-widest text-xs transition-colors ${diaSemanaSelecionado === d.id ? 'bg-[#ff4d00] text-black border-[#ff4d00] font-bold' : 'bg-[#0a0a0a] text-white border-white/10 hover:border-gray-400'}`}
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
                                           className={`border p-4 rounded flex flex-col justify-center items-center gap-1 transition-colors ${eventoSelecionado === evt.id ? 'border-[#ff4d00] bg-[#ff4d00]/10 text-[#ff4d00]' : 'border-white/10 bg-black/40 text-white hover:bg-white/5 hover:border-gray-300'}`}
                                         >
                                            <span className="font-oswald uppercase tracking-widest text-lg">{evt.emoji || '📅'} {evt.title}</span>
                                            <span className="font-barlow text-sm text-gray-400">{datesStr} ( {evtDayStr} )</span>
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
                                    <div className="bg-[#0a0a0a] p-4 border border-[#ff4d00] rounded flex justify-between items-start cursor-pointer hover:bg-white/5 transition-colors" onClick={() => setEventoSelecionado('')} title="Clique para trocar o evento principal">
                                       <div className="flex gap-3 text-[#ff4d00] items-start">
                                         <CalendarBlank size={24} className="mt-1 shrink-0" />
                                         <div className="flex flex-col items-start text-left">
                                            <p className="font-oswald uppercase tracking-widest leading-none mb-1 text-base">{eventos.find(e => e.id === eventoSelecionado)?.title}</p>
                                            <p className="font-barlow text-sm opacity-80 mb-1">({evtDayStr})</p>
                                         </div>
                                       </div>
                                       <button onClick={(e) => { e.stopPropagation(); setEventoSelecionado(''); }} className="bg-white/5 px-3 py-2 rounded text-xs font-oswald uppercase text-gray-400 hover:text-white transition-colors border border-white/10 shrink-0">Trocar</button>
                                    </div>

                                    <div className="mt-2">
                                       <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-3">Qual a edição / data do evento? *</label>
                                       <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                                          {upcomingDatesForSelectedEvent.map((d: string) => {
                                            const [y, m, day] = d.split('-');
                                            const isSel = dataEdicaoEvento === d;
                                            const isPast = d < dataAberturaBase;
                                            return (
                                               <button 
                                                  key={d}
                                                  onClick={() => { if (!isPast) setDataEdicaoEvento(d) }}
                                                  className={`p-3 rounded border font-oswald font-bold tracking-widest text-sm transition-colors text-center ${isPast ? 'opacity-30 cursor-not-allowed bg-black text-gray-500 border-white/5' : isSel ? 'bg-[#ff4d00] text-black border-[#ff4d00] font-extrabold shadow-sm' : 'bg-black text-white border-white/10 hover:border-[#ff4d00]'}`}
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
                        </>
                     ) : (
                                                 /* MODO LOCAÇÃO DO ESPAÇO - SELEÇÃO DO TIPO E HORÁRIOS */
                         <div className="space-y-6">
                            <div>
                               <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-1 flex items-center gap-2">
                                  <House size={22} /> Selecione o Tipo de Locação
                               </h3>
                               <p className="font-barlow text-gray-400 text-sm">
                                  Escolha uma das modalidades cadastradas na página de locação. Os valores, duração e capacidade serão preenchidos automaticamente.
                               </p>
                            </div>

                            {/* 1. SELETOR DOS TIPOS DE LOCAÇÃO CADASTRADOS */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                               {tiposLocacaoDisponiveis.map((tipo: any) => {
                                  const isSel = tipoLocacaoSelecionadoId === tipo.id;
                                  return (
                                     <button
                                        key={tipo.id}
                                        type="button"
                                        onClick={() => handleSelecionarTipoLocacao(tipo)}
                                        className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between gap-3 ${
                                           isSel 
                                              ? 'border-[#ff4d00] bg-[#ff4d00]/15 ring-2 ring-[#ff4d00]/40 shadow-lg' 
                                              : 'border-white/10 bg-black/40 hover:border-gray-500 hover:bg-white/5'
                                        }`}
                                     >
                                        <div className="flex items-start justify-between w-full">
                                           <div className="flex items-center gap-3">
                                              <div className={`p-2.5 rounded ${isSel ? 'bg-[#ff4d00] text-black' : 'bg-white/10 text-white'}`}>
                                                 {tipo.id.includes('gravacao') ? <VideoCamera size={22} /> :
                                                  tipo.id.includes('prive') ? <LockKey size={22} /> :
                                                  tipo.id.includes('festa') ? <UsersThree size={22} /> :
                                                  <Handshake size={22} />}
                                              </div>
                                              <div>
                                                 <span className="font-oswald text-base font-bold uppercase text-white block">
                                                    {tipo.nome}
                                                 </span>
                                                 <span className="text-[11px] text-gray-400 font-barlow">
                                                    {tipo.categoria}
                                                 </span>
                                              </div>
                                           </div>
                                           <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded font-bold ${
                                              isSel ? 'bg-[#ff4d00] text-black' : 'bg-white/10 text-gray-400'
                                           }`}>
                                              {isSel ? '✓ Selecionado' : 'Selecionar'}
                                           </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 bg-black/50 p-2.5 rounded border border-white/5 text-center w-full">
                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Valor Base</span>
                                              <span className="font-oswald text-xs font-bold text-[#ff4d00]">{tipo.valorDesc}</span>
                                           </div>
                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Duração</span>
                                              <span className="font-oswald text-xs font-bold text-white">{tipo.duracaoHoras} Horas</span>
                                           </div>
                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Capacidade</span>
                                              <span className="font-oswald text-xs font-bold text-green-400">Até {tipo.capacidadeBase} pess.</span>
                                           </div>
                                        </div>

                                        {tipo.valorPessoaExtra > 0 && (
                                           <p className="text-[11px] font-barlow text-amber-300/90 leading-tight">
                                              ⚡ Participante adicional: + R$ {tipo.valorPessoaExtra},00 por pessoa além de {tipo.capacidadeBase} integrantes
                                           </p>
                                        )}
                                     </button>
                                  );
                               })}
                            </div>

                            {/* 2. DATA E HORÁRIO DE INÍCIO */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 p-4 rounded-lg border border-white/10">
                               <div>
                                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                     Data da Locação *
                                  </label>
                                  <input
                                     type="date"
                                     value={locacaoData}
                                     onChange={e => setLocacaoData(e.target.value)}
                                     className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                                  />
                               </div>

                               <div>
                                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                     Horário de Início *
                                  </label>
                                  <input
                                     type="time"
                                     value={locacaoHorarioInicio}
                                     onChange={e => setLocacaoHorarioInicio(e.target.value)}
                                     className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                                  />
                               </div>
                            </div>

                            {/* 3. Previsão de Encerramento */}
                            <div className="bg-gradient-to-r from-[#ff4d00]/10 to-transparent border border-[#ff4d00]/30 p-4 rounded-lg flex items-center justify-between">
                               <div className="flex items-center gap-3">
                                  <Clock size={24} className="text-[#ff4d00]" />
                                  <div>
                                     <p className="font-oswald text-sm text-white uppercase tracking-wider font-bold">
                                        Modalidade: {locacaoNome} ({locacaoDuracaoHoras}h) → Início: {locacaoHorarioInicio} → Término Previsto: {calculateHorarioFim(locacaoHorarioInicio, locacaoDuracaoHoras)}
                                     </p>
                                     <p className="text-xs text-gray-400 font-barlow">
                                        Tolerância de 30 minutos após o término antes da contagem de horas extras.
                                     </p>
                                  </div>
                               </div>
                            </div>

                            {/* 4. Importar Solicitações do Site (Opcional) */}
                            {leadsLocacao.length > 0 && (
                               <div className="bg-[#0f0f0f] border border-white/10 p-4 rounded-lg">
                                  <div className="flex items-center justify-between mb-3">
                                     <label className="font-oswald text-xs uppercase tracking-wider text-rg-orange flex items-center gap-2">
                                        <Clock size={16} /> Vincular Solicitação Recebida pelo Site (/locacao)
                                     </label>
                                     <span className="text-[11px] text-gray-400 font-barlow">
                                        {leadsLocacao.length} solicitação(ões) disponível(is)
                                     </span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                     {leadsLocacao.map(lead => {
                                        const isSelected = selectedLeadId === lead.id;
                                        const dtFmt = lead.reservationDate ? lead.reservationDate.split('-').reverse().join('/') : (lead.eventDate || 'Data a confirmar');
                                        return (
                                           <button
                                              key={lead.id}
                                              type="button"
                                              onClick={() => handleSelectLeadLocacao(isSelected ? '' : lead.id)}
                                              className={`text-left p-3 rounded border transition-all flex flex-col justify-between gap-1 ${isSelected ? 'border-[#ff4d00] bg-[#ff4d00]/15 ring-2 ring-[#ff4d00]/30' : 'border-white/10 bg-black/40 hover:border-gray-500'}`}
                                           >
                                              <div className="flex items-center justify-between">
                                                 <span className="font-oswald text-sm text-white font-bold uppercase">{lead.name || 'Sem Nome'}</span>
                                                 <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${isSelected ? 'bg-[#ff4d00] text-black font-bold' : 'bg-white/10 text-gray-400'}`}>
                                                    {isSelected ? '✓ Vinculado' : 'Vincular'}
                                                 </span>
                                              </div>
                                              <div className="text-xs font-barlow text-gray-400 flex items-center gap-3">
                                                 <span>📅 {dtFmt}</span>
                                                 {lead.reservationTime && <span>⏰ {lead.reservationTime}</span>}
                                              </div>
                                           </button>
                                        );
                                     })}
                                  </div>
                               </div>
                            )}
                         </div>
                      )}
                      <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => setStepAbertura('responsavel')}
                           className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           onClick={() => {
                              if (tipoTurno === 'evento') {
                                  if (!eventoSelecionado) {
                                     alert("Selecione o evento!");
                                     return;
                                  }
                                  if (!dataEdicaoEvento) {
                                     alert("Selecione a data do evento!");
                                     return;
                                  }
                                  setStepAbertura('valor_inicial');
                               } else {
                                  if (!locacaoNome.trim()) {
                                     alert("Por favor, informe o nome ou identificador da locação.");
                                     return;
                                  }
                                  if (!locacaoHorarioInicio) {
                                     alert("Por favor, informe o horário de início da locação.");
                                     return;
                                  }
                                  setStepAbertura('contratante');
                               }
                           }}
                           className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white transition-all flex items-center gap-2"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 3 - CONTRATANTE (EXCLUSIVO LOCAÇÃO) */}
               {stepAbertura === 'contratante' && (
                  <div className="animate-fadeIn space-y-6">
                     <div>
                        <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-1 flex items-center gap-2">
                           <span>🧑‍💼</span> 3. Contratante Responsável pela Locação
                        </h3>
                        <p className="font-barlow text-gray-400 text-sm">
                           Pesquise no banco de dados para importar o cadastro ou preencha as informações do contratante.
                        </p>
                     </div>

                     {/* Barra de Pesquisa no Banco (CRM & Leads) */}
                     <div className="bg-[#0f0f0f] border border-white/10 p-4 rounded-lg">
                        <label className="block font-oswald text-xs uppercase tracking-wider text-rg-orange mb-2 flex items-center gap-2">
                           <MagnifyingGlass size={16} /> Pesquisar Contratante no Banco de Dados (CRM & Leads)
                        </label>
                        <div className="relative">
                           <input
                              type="text"
                              value={crmSearchContratante}
                              onChange={async (e) => {
                                 const val = e.target.value;
                                 setCrmSearchContratante(val);
                                 if (val.trim().length >= 2) {
                                    const res = await buscarClientesNoBanco(val);
                                    setCrmResultsContratante(res);
                                 } else {
                                    setCrmResultsContratante([]);
                                 }
                              }}
                              placeholder="Digite nome, telefone/whatsapp ou CPF para buscar..."
                              className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                           />
                           <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                           {loadingCrm && (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-barlow text-gray-400 animate-pulse">
                                 Buscando...
                              </span>
                           )}
                        </div>

                        {/* Resultados da Busca */}
                        {crmResultsContratante.length > 0 && (
                           <div className="mt-2 bg-[#141414] border border-white/15 rounded-lg max-h-56 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                              {crmResultsContratante.map((cli) => (
                                 <button
                                    key={cli.id}
                                    type="button"
                                    onClick={() => handleSelectContratanteCrm(cli)}
                                    className="w-full text-left p-3 hover:bg-[#ff4d00]/15 transition-colors flex items-center justify-between group"
                                 >
                                    <div>
                                       <p className="font-oswald text-sm font-bold text-white group-hover:text-[#ff4d00] transition-colors">
                                          {cli.nomeCompleto}
                                       </p>
                                       <div className="flex items-center gap-3 text-xs text-gray-400 font-barlow">
                                          {cli.whatsapp && <span>📱 {cli.whatsapp}</span>}
                                          {cli.cpf && <span>🪪 CPF: {cli.cpf}</span>}
                                          {cli.email && <span>✉️ {cli.email}</span>}
                                       </div>
                                    </div>
                                    <span className="bg-[#ff4d00] text-black font-oswald text-[10px] uppercase font-bold px-2 py-1 rounded">
                                       Selecionar
                                    </span>
                                 </button>
                              ))}
                           </div>
                        )}
                     </div>

                     {/* Formulário com Informações para Completar ou Cadastrar */}
                     <div className="bg-black/40 p-5 rounded-lg border border-white/10 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                           <span className="font-oswald text-xs uppercase tracking-wider text-gray-300">
                              Dados do Contratante (Complete ou altere se necessário)
                           </span>
                           <span className="text-[11px] text-gray-500 font-barlow">
                              Nome e Sobrenome são obrigatórios (*). Preencha ao menos WhatsApp, E-mail ou CPF.
                           </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 Primeiro Nome *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteNome}
                                 onChange={e => setLocacaoContratanteNome(e.target.value)}
                                 placeholder="Primeiro Nome"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 Sobrenome *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteSobrenome}
                                 onChange={e => setLocacaoContratanteSobrenome(e.target.value)}
                                 placeholder="Sobrenome"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 WhatsApp *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteWhatsapp}
                                 onChange={e => setLocacaoContratanteWhatsapp(e.target.value)}
                                 placeholder="(11) 99999-9999"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 CPF (Opcional)
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteCpf}
                                 onChange={e => setLocacaoContratanteCpf(e.target.value)}
                                 placeholder="000.000.000-00"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>

                           <div className="md:col-span-2">
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 E-mail (Opcional)
                              </label>
                              <input
                                 type="email"
                                 value={locacaoContratanteEmail}
                                 onChange={e => setLocacaoContratanteEmail(e.target.value)}
                                 placeholder="cliente@email.com"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>
                        </div>
                     </div>

                     <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           type="button"
                           onClick={() => setStepAbertura('evento')}
                           className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              if (!locacaoContratanteNome.trim()) {
                                 alert("Por favor, informe o primeiro nome do contratante.");
                                 return;
                              }
                              if (!locacaoContratanteSobrenome.trim()) {
                                 alert("Por favor, informe o sobrenome do contratante.");
                                 return;
                              }
                              const temContato = locacaoContratanteWhatsapp.trim() !== '' || locacaoContratanteEmail.trim() !== '' || locacaoContratanteCpf.trim() !== '';
                              if (!temContato) {
                                 alert("É obrigatório informar ao menos uma forma de identificação/contato do contratante: WhatsApp, E-mail ou CPF.");
                                 return;
                              }
                              // Sincronizar contratante na lista de participantes como o participante nº 1
                              setLocacaoParticipantes(prev => {
                                 const semContratante = prev.filter(p => !p.isContratante);
                                 return [
                                    {
                                       id: 'contratante-principal',
                                       nome: locacaoContratanteNome.trim(),
                                       sobrenome: locacaoContratanteSobrenome.trim(),
                                       whatsapp: locacaoContratanteWhatsapp.trim(),
                                       cpf: locacaoContratanteCpf.trim(),
                                       email: locacaoContratanteEmail.trim(),
                                       isContratante: true
                                    },
                                    ...semContratante
                                 ];
                               });
                              setStepAbertura('valores_locacao');
                           }}
                           className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white transition-all flex items-center gap-2"
                        >
                           Continuar para Valores <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 4 - VALORES E SINAL (EXCLUSIVO LOCAÇÃO) */}
               {stepAbertura === 'valores_locacao' && (
                  <div className="animate-fadeIn space-y-6">
                     <div>
                        <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-1 flex items-center gap-2">
                           <CurrencyDollar size={22} /> 4. Valores, Sinal e Condições da Locação
                        </h3>
                        <p className="font-barlow text-gray-400 text-sm">
                           Configure o valor total fechado, o sinal recebido na reserva e a forma de pagamento.
                        </p>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 p-5 rounded-lg border border-white/10">
                        {/* Valor Total Fechado */}
                        <div>
                           <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                              Valor Total da Locação *
                           </label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                              <input
                                 type="number"
                                 value={locacaoValorTotal}
                                 onChange={e => setLocacaoValorTotal(e.target.value)}
                                 placeholder="600,00"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow font-bold text-lg focus:border-[#ff4d00] outline-none"
                              />
                           </div>
                           <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Ex: R$ 600,00 (6 pessoas) ou R$ 750,00 (7 pessoas)</span>
                        </div>

                        {/* Sinal Já Pago */}
                        <div>
                           <div className="flex justify-between items-center mb-1">
                              <label className="font-oswald uppercase tracking-widest text-xs text-gray-400">
                                 Sinal Já Pago (Entrada) *
                              </label>
                              <button
                                 type="button"
                                 onClick={() => {
                                    const tot = parseFloat(locacaoValorTotal || '0');
                                    if (tot > 0) setLocacaoSinalPago((tot * 0.5).toFixed(2));
                                 }}
                                 className="text-[10px] text-rg-orange hover:underline font-oswald uppercase"
                              >
                                 Preencher 50%
                              </button>
                           </div>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                              <input
                                 type="number"
                                 value={locacaoSinalPago}
                                 onChange={e => setLocacaoSinalPago(e.target.value)}
                                 placeholder="300,00"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow font-bold text-lg focus:border-[#ff4d00] outline-none"
                              />
                           </div>
                           <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Sinal pago antecipadamente para reservar a data</span>
                        </div>

                        {/* Método de Pagamento do Sinal */}
                        <div>
                           <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                              Forma de Pagamento do Sinal *
                           </label>
                           <select
                              value={locacaoMetodoSinal}
                              onChange={e => setLocacaoMetodoSinal(e.target.value)}
                              className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                           >
                              <option value="Pix">Pix (Recomendado)</option>
                              <option value="Cartão de Crédito">Cartão de Crédito</option>
                              <option value="Cartão de Débito">Cartão de Débito</option>
                              <option value="Dinheiro">Dinheiro</option>
                              <option value="Transferência Bancária">Transferência Bancária</option>
                           </select>
                           <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Aparecerá como sinal discriminado no fechamento</span>
                        </div>

                        {/* Saldo Restante a Cobrar */}
                        <div className="bg-[#0f0f0f] border border-white/10 p-3 rounded flex flex-col justify-center">
                           <span className="text-xs font-oswald uppercase tracking-wider text-gray-400">Saldo Restante da Locação:</span>
                           <span className="text-xl font-bold font-barlow text-green-400 mt-1">
                              R$ {Math.max(0, (parseFloat(locacaoValorTotal || '0') - parseFloat(locacaoSinalPago || '0'))).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                           </span>
                           <span className="text-[11px] text-gray-500 font-barlow">A ser cobrado no encerramento da locação</span>
                        </div>

                        {/* Taxa de Hora Extra */}
                        <div>
                           <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                              Taxa de Hora Extra (por Pessoa)
                           </label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                              <input
                                 type="number"
                                 value={locacaoTaxaHoraExtra}
                                 onChange={e => setLocacaoTaxaHoraExtra(Number(e.target.value))}
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>
                           <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Regra: 30 min de tolerância; após isso 1h extra</span>
                        </div>

                        {/* Troco em Gaveta */}
                        <div>
                           <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                              Troco em Gaveta (Opcional)
                           </label>
                           <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                              <input
                                 type="number"
                                 value={valorInicial}
                                 onChange={e => setValorInicial(e.target.value)}
                                 placeholder="0,00"
                                 className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              />
                           </div>
                           <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Dinheiro inicial para troco no bar durante a locação</span>
                        </div>
                     </div>

                     <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           type="button"
                           onClick={() => setStepAbertura('contratante')}
                           className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              const tot = parseFloat(locacaoValorTotal || '0');
                              if (isNaN(tot) || tot <= 0) {
                                 alert("Por favor, informe o valor total acordado para a locação.");
                                 return;
                              }
                              setStepAbertura('participantes');
                           }}
                           className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white transition-all flex items-center gap-2"
                        >
                           Continuar para Convidados <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 5 - CONVIDADOS E GERAÇÃO DE COMANDAS (EXCLUSIVO LOCAÇÃO) */}
               {stepAbertura === 'participantes' && (
                  <div className="animate-fadeIn space-y-6">
                     <div>
                        <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-1 flex items-center gap-2">
                           <UsersThree size={22} /> 5. Convidados da Locação e Geração de Comandas
                        </h3>
                        <p className="font-barlow text-gray-400 text-sm">
                           Pesquise convidados cadastrados no banco ou adicione novos participantes para gerar as comandas e armários.
                        </p>
                     </div>

                     {/* Aviso de Regra de Entrada Zerada e Regra de Participantes Extras */}
                     <div className="space-y-3">
                        <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg flex items-start gap-3">
                           <CheckCircle size={22} className="text-green-400 shrink-0 mt-0.5" />
                           <div className="text-xs font-barlow text-gray-300">
                              <p className="font-bold text-green-400 uppercase font-oswald tracking-wide">
                                 Regra de Entrada Zerada (Inclusa na Locação)
                              </p>
                              <p className="mt-1">
                                 Os participantes não pagam entrada individual na portaria. As comandas abertas servirão exclusivamente para registrar o consumo de produtos no bar durante o evento.
                              </p>
                           </div>
                        </div>

                        {/* Banner específico da regra de Gravação de Conteúdo ou Privê */}
                        {(tipoLocacaoSelecionadoId.includes('gravacao') || locacaoNome.toLowerCase().includes('gravação')) && (
                           <div className={`p-4 rounded-lg border flex items-center justify-between gap-4 ${
                              locacaoParticipantes.length > 6 
                                 ? 'bg-amber-500/15 border-amber-500/50 text-amber-200' 
                                 : 'bg-black/40 border-white/10 text-gray-300'
                           }`}>
                              <div>
                                 <p className="font-oswald text-xs uppercase tracking-wider font-bold">
                                    Cota Base: Até 6 pessoas inclusas no pacote (R$ 600,00)
                                 </p>
                                 <p className="text-xs font-barlow opacity-90 mt-0.5">
                                    {locacaoParticipantes.length > 6 ? (
                                       <span className="font-bold text-amber-300">
                                          ⚡ {locacaoParticipantes.length - 6} pessoa(s) adicional(is) detectada(s): + R$ {((locacaoParticipantes.length - 6) * 150).toFixed(2)} (R$ 150/pessoa) a ser cobrado ao final do evento.
                                       </span>
                                    ) : (
                                       <span>Cadastrados {locacaoParticipantes.length} de 6 integrantes da cota base. Se adicionar mais de 6, será cobrado R$ 150 por pessoa adicional no encerramento.</span>
                                    )}
                                 </p>
                              </div>
                              <span className="font-oswald text-sm font-bold bg-black/60 px-3 py-1 rounded border border-white/10 shrink-0">
                                 Total: R$ {locacaoValorTotal}
                              </span>
                           </div>
                        )}
                     </div>

                     {/* 1. Pesquisar Convidados no Banco de Dados (CRM & Leads) */}
                     <div className="bg-[#0f0f0f] border border-white/10 p-4 rounded-lg">
                        <label className="block font-oswald text-xs uppercase tracking-wider text-rg-orange mb-2 flex items-center gap-2">
                           <MagnifyingGlass size={16} /> Pesquisar Convidado no Banco de Dados (CRM & Leads)
                        </label>
                        <div className="relative">
                           <input
                              type="text"
                              value={crmSearchConvidado}
                              onChange={async (e) => {
                                 const val = e.target.value;
                                 setCrmSearchConvidado(val);
                                 if (val.trim().length >= 2) {
                                    const res = await buscarClientesNoBanco(val);
                                    setCrmResultsConvidado(res);
                                 } else {
                                    setCrmResultsConvidado([]);
                                 }
                              }}
                              placeholder="Digite nome, telefone/whatsapp ou CPF para buscar convidado..."
                              className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                           />
                           <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        </div>

                        {crmResultsConvidado.length > 0 && (
                           <div className="mt-2 bg-[#141414] border border-white/15 rounded-lg max-h-56 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                              {crmResultsConvidado.map((cli) => (
                                 <button
                                    key={cli.id}
                                    type="button"
                                    onClick={() => handleSelectConvidadoCrm(cli)}
                                    className="w-full text-left p-3 hover:bg-[#ff4d00]/15 transition-colors flex items-center justify-between group"
                                 >
                                    <div>
                                       <p className="font-oswald text-sm font-bold text-white group-hover:text-[#ff4d00] transition-colors">
                                          {cli.nomeCompleto}
                                       </p>
                                       <div className="flex items-center gap-3 text-xs text-gray-400 font-barlow">
                                          {cli.whatsapp && <span>📱 {cli.whatsapp}</span>}
                                          {cli.cpf && <span>🪪 CPF: {cli.cpf}</span>}
                                       </div>
                                    </div>
                                    <span className="bg-[#ff4d00] text-black font-oswald text-[10px] uppercase font-bold px-2 py-1 rounded">
                                       + Adicionar Convidado
                                    </span>
                                 </button>
                              ))}
                           </div>
                        )}
                     </div>

                     {/* 2. Formulário Rápido para Novo Convidado Manual */}
                     <div className="bg-black/40 p-4 rounded-lg border border-white/10">
                        <label className="block font-oswald text-xs uppercase tracking-wider text-gray-300 mb-2">
                           Ou Cadastrar Convidado Manualmente
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                           <input
                              type="text"
                              value={novoPartNome}
                              onChange={e => setNovoPartNome(e.target.value)}
                              placeholder="Nome do convidado *"
                              className="bg-[#0a0a0a] border border-white/20 p-2.5 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              onKeyDown={e => { if (e.key === 'Enter') handleAddParticipant(); }}
                           />
                           <input
                              type="text"
                              value={novoPartWhatsapp}
                              onChange={e => setNovoPartWhatsapp(e.target.value)}
                              placeholder="WhatsApp (opcional)"
                              className="bg-[#0a0a0a] border border-white/20 p-2.5 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                              onKeyDown={e => { if (e.key === 'Enter') handleAddParticipant(); }}
                           />
                           <button
                              type="button"
                              onClick={handleAddParticipant}
                              className="bg-[#ff4d00] text-black font-oswald font-bold text-xs uppercase tracking-wider py-2.5 px-4 rounded hover:bg-white transition-colors flex items-center justify-center gap-2"
                           >
                              <Plus size={16} /> Adicionar Convidado
                           </button>
                        </div>
                     </div>

                     {/* Lista de Participantes Cadastrados */}
                     <div className="border border-white/10 rounded-lg overflow-hidden bg-black/30">
                        <div className="bg-black/60 p-3 border-b border-white/10 flex justify-between items-center">
                           <span className="font-oswald text-xs uppercase tracking-wider text-gray-300">
                              Participantes Cadastrados ({locacaoParticipantes.length})
                           </span>
                           <span className="text-[11px] text-gray-500 font-barlow">
                              Armários serão alocados sequencialmente
                           </span>
                        </div>

                        <div className="max-h-56 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                           {locacaoParticipantes.map((part, index) => (
                              <div key={part.id || index} className="p-3 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                                 <div className="flex items-center gap-3">
                                    <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center font-oswald text-xs font-bold text-white">
                                       {index + 1}
                                    </div>
                                    <div>
                                       <div className="flex items-center gap-2">
                                          <span className="font-oswald text-sm text-white font-bold">{part.nome} {part.sobrenome || ''}</span>
                                          {part.isContratante && (
                                             <span className="bg-[#ff4d00]/20 text-[#ff4d00] border border-[#ff4d00]/30 text-[10px] font-oswald uppercase px-2 py-0.5 rounded font-bold">
                                                Contratante
                                             </span>
                                          )}
                                       </div>
                                       {part.whatsapp && (
                                          <span className="text-xs text-gray-500 font-barlow">📱 {part.whatsapp}</span>
                                       )}
                                    </div>
                                 </div>

                                 <div className="flex items-center gap-3">
                                       {index >= 6 && (tipoLocacaoSelecionadoId.includes('gravacao') || locacaoNome.toLowerCase().includes('gravação')) && (
                                          <span className="text-[11px] font-oswald uppercase text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-1 rounded font-bold animate-pulse">
                                             + R$ 150 Extra
                                          </span>
                                       )}
                                    <span className="text-[11px] font-oswald uppercase text-green-400 bg-green-500/10 px-2 py-1 rounded">
                                       Entrada R$ 0,00
                                    </span>
                                    {!part.isContratante && (
                                       <button
                                          type="button"
                                          onClick={() => handleRemoveParticipant(part.id)}
                                          className="text-gray-500 hover:text-red-400 p-1 transition-colors"
                                          title="Remover participante"
                                       >
                                          <Trash size={16} />
                                       </button>
                                    )}
                                 </div>
                              </div>
                           ))}

                           {locacaoParticipantes.length === 0 && (
                              <p className="p-6 text-center text-xs font-barlow text-gray-500">
                                 Nenhum participante adicionado ainda.
                              </p>
                           )}
                        </div>
                     </div>

                     <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           type="button"
                           onClick={() => setStepAbertura('valores_locacao')}
                           className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button 
                           type="button"
                           onClick={handleConfirmaAbertura}
                           className="bg-[#ff4d00] text-black font-oswald font-bold text-base uppercase px-8 py-3 rounded hover:bg-white transition-all flex items-center gap-3 shadow-md"
                        >
                           <Wallet size={18} /> Abrir Caixa de Locação e Gerar Comandas ({locacaoParticipantes.length})
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 3 - VALOR INICIAL (EXCLUSIVO EVENTO DO CLUBE) */}
               {stepAbertura === 'valor_inicial' && (
                  <div className="animate-fadeIn">
                     {tipoTurno === 'evento' ? (
                        <>
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-4 flex items-center gap-2">
                              <span>💵</span> Defina o Saldo Inicial em Caixa
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-6">Com quanto em dinheiro (troco inicial) o caixa está iniciando as operações de hoje?</p>

                           <div className="mb-6 bg-black/35 p-6 rounded border border-white/5">
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Dinheiro de Abertura *</label>
                              <div className="relative">
                                 <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-barlow text-lg">R$</span>
                                 <input 
                                   type="number" 
                                   value={valorInicial}
                                   onChange={e => setValorInicial(e.target.value)}
                                   placeholder="0,00"
                                   className="w-full bg-[#0a0a0a] border border-white/20 p-4 pl-12 text-white font-barlow font-bold text-2xl focus:border-[#ff4d00] outline-none transition-colors"
                                 />
                              </div>
                           </div>
                        </>
                     ) : (
                        /* VALORES DA LOCAÇÃO */
                        <div className="space-y-6">
                           <div>
                              <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-1 flex items-center gap-2">
                                 <CurrencyDollar size={22} /> Valores e Pagamento da Locação
                              </h3>
                              <p className="font-barlow text-gray-400 text-sm">
                                 Informe o valor total fechado, o sinal recebido na reserva e o método de pagamento utilizado.
                              </p>
                           </div>

                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 p-5 rounded-lg border border-white/10">
                              {/* Valor Total Fechado */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Valor Total da Locação *
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoValorTotal}
                                       onChange={e => setLocacaoValorTotal(e.target.value)}
                                       placeholder="600,00"
                                       className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow font-bold text-lg focus:border-[#ff4d00] outline-none"
                                    />
                                 </div>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Ex: R$ 600,00 (6 pessoas x R$ 100)</span>
                              </div>

                              {/* Sinal Já Pago */}
                              <div>
                                 <div className="flex justify-between items-center mb-1">
                                    <label className="font-oswald uppercase tracking-widest text-xs text-gray-400">
                                       Sinal Já Pago (Entrada) *
                                    </label>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          const tot = parseFloat(locacaoValorTotal || '0');
                                          if (tot > 0) setLocacaoSinalPago((tot * 0.5).toFixed(2));
                                       }}
                                       className="text-[10px] text-rg-orange hover:underline font-oswald uppercase"
                                    >
                                       Preencher 50%
                                    </button>
                                 </div>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoSinalPago}
                                       onChange={e => setLocacaoSinalPago(e.target.value)}
                                       placeholder="300,00"
                                       className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow font-bold text-lg focus:border-[#ff4d00] outline-none"
                                    />
                                 </div>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Geralmente 50% pago antecipadamente</span>
                              </div>

                              {/* Método de Pagamento do Sinal */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Forma de Pagamento do Sinal *
                                 </label>
                                 <select
                                    value={locacaoMetodoSinal}
                                    onChange={e => setLocacaoMetodoSinal(e.target.value)}
                                    className="w-full bg-[#0a0a0a] border border-white/20 p-3 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                                 >
                                    <option value="Pix">Pix (Recomendado)</option>
                                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                                    <option value="Cartão de Débito">Cartão de Débito</option>
                                    <option value="Dinheiro">Dinheiro</option>
                                    <option value="Transferência Bancária">Transferência Bancária</option>
                                 </select>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Será discriminado no relatório oficial de fechamento</span>
                              </div>

                              {/* Saldo Restante a Cobrar */}
                              <div className="bg-[#0f0f0f] border border-white/10 p-3 rounded flex flex-col justify-center">
                                 <span className="text-xs font-oswald uppercase tracking-wider text-gray-400">Saldo Restante da Locação:</span>
                                 <span className="text-xl font-bold font-barlow text-green-400 mt-1">
                                    R$ {Math.max(0, (parseFloat(locacaoValorTotal || '0') - parseFloat(locacaoSinalPago || '0'))).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                 </span>
                                 <span className="text-[11px] text-gray-500 font-barlow">A ser cobrado no fechamento do caixa</span>
                              </div>

                              {/* Taxa de Hora Extra */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Taxa de Hora Extra (por Pessoa)
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoTaxaHoraExtra}
                                       onChange={e => setLocacaoTaxaHoraExtra(e.target.value)}
                                       className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                                    />
                                 </div>
                                 <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Regra: 30 min de tolerância; após 30 min, 1h cheia</span>
                              </div>

                              {/* Troco em Dinheiro no Caixa */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Troco em Gaveta (Opcional)
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={valorInicial}
                                       onChange={e => setValorInicial(e.target.value)}
                                       placeholder="0,00"
                                       className="w-full bg-[#0a0a0a] border border-white/20 p-3 pl-10 rounded text-white font-barlow text-sm focus:border-[#ff4d00] outline-none"
                                    />
                                 </div>
                                 <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Dinheiro inicial para troco no bar durante a locação</span>
                              </div>
                           </div>
                        </div>
                     )}

                     <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => setStepAbertura('evento')}
                           className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           onClick={() => {
                              if (tipoTurno === 'evento') {
                                 const parsed = parseFloat(valorInicial || '0');
                                 if (isNaN(parsed) || parsed < 0) {
                                    alert("Por favor, digite um valor monetário válido para o troco inicial.");
                                    return;
                                 }
                              } else {
                                 const tot = parseFloat(locacaoValorTotal || '0');
                                 if (isNaN(tot) || tot <= 0) {
                                    alert("Por favor, informe o valor total acordado para a locação.");
                                    return;
                                 }
                              }
                              setStepAbertura('estoque');
                           }}
                           className="bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white transition-all flex items-center gap-2"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 4 - ESTOQUE (EVENTO NORMAL) OU PARTICIPANTES (LOCAÇÃO) */}
               {stepAbertura === 'estoque' && (
                  <div className="animate-fadeIn">
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#ff4d00] uppercase mb-4 flex items-center gap-2">
                              <span>📦</span> Verificação de Estoque Mínimo
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-4">
                              Antes de abrir o caixa, verifique os produtos críticos ou abaixo do estoque mínimo e atualize seu estoque rapidamente se necessário!
                           </p>

                           {/* Alerta de Produtos Críticos */}
                           {(() => {
                              const criticos = produtosDB.filter(p => (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0));
                              if (criticos.length > 0) {
                                 return (
                                    <div className="bg-red-500/10 border border-red-500/30 p-4 rounded text-red-500 text-sm font-oswald flex items-start gap-3 mb-6 animate-pulse">
                                       <Warning size={20} className="shrink-0 mt-0.5" />
                                       <div>
                                          <p className="font-bold uppercase tracking-wide">ATENÇÃO: {criticos.length} PRODUTOS ABAIXO DO ESTOQUE MÍNIMO!</p>
                                          <p className="font-barlow text-gray-300 text-xs mt-1">Sugerimos reabastecer as geladeiras ou atualizar as quantidades abaixo para evitar furos de consumo durante o evento.</p>
                                       </div>
                                    </div>
                                 );
                              }
                              return (
                                 <div className="bg-green-500/10 border border-green-500/30 p-4 rounded text-green-500 text-sm font-oswald flex items-start gap-3 mb-6">
                                    <CheckCircle size={20} className="shrink-0 mt-0.5" />
                                    <div>
                                       <p className="font-bold uppercase tracking-wide">ESTOQUE PARCIALMENTE SEGURO!</p>
                                       <p className="font-barlow text-gray-300 text-xs mt-1">Nenhum produto está abaixo do limite mínimo recomendado no momento.</p>
                                    </div>
                                 </div>
                              );
                           })()}

                           {/* Barra de Busca e Filtro de Estoque */}
                           <div className="flex gap-3 mb-4">
                              <div className="relative flex-1">
                                 <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                    <MagnifyingGlass size={16} />
                                 </span>
                                 <input 
                                    type="text"
                                    value={searchStockTerm}
                                    onChange={e => setSearchStockTerm(e.target.value)}
                                    placeholder="Pesquisar produto no estoque..."
                                    className="w-full bg-black/40 border border-white/10 pl-9 pr-3 py-2 rounded text-xs text-white outline-none focus:border-[#ff4d00]"
                                 />
                              </div>
                              <button
                                 type="button"
                                 onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
                                 className={`px-3 py-2 rounded text-xs font-oswald uppercase tracking-wider transition-colors border ${filterLowStockOnly ? 'bg-[#ff4d00]/20 border-[#ff4d00] text-[#ff4d00]' : 'bg-black/20 border-white/10 text-gray-400 hover:border-white/30'}`}
                              >
                                 {filterLowStockOnly ? '⚠️ Abaixo do Mínimo' : '📦 Todos os Produtos'}
                              </button>
                           </div>

                           <div className="max-h-[250px] overflow-y-auto pr-2 custom-scrollbar border border-white/5 rounded bg-black/30">
                              <table className="w-full text-left border-collapse">
                                 <thead>
                                    <tr className="border-b border-white/10 bg-black/50 text-[10px] uppercase font-oswald text-gray-400 tracking-wider">
                                       <th className="p-3">Nome</th>
                                       <th className="p-3 text-center">Mín</th>
                                       <th className="p-3 text-center">Atual</th>
                                       <th className="p-3 text-right">Ação Rápida</th>
                                    </tr>
                                 </thead>
                                 <tbody>
                                    {(() => {
                                       const listFiltered = produtosDB.filter(p => {
                                          const matchesSearch = p.nome?.toLowerCase().includes(searchStockTerm.toLowerCase());
                                          const isLow = (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0);
                                          if (filterLowStockOnly) {
                                             return matchesSearch && (isLow || (p.estoqueAtual || 0) === 0);
                                          }
                                          return matchesSearch;
                                       });
                                       
                                       if (listFiltered.length === 0) {
                                          return (
                                             <tr>
                                                <td colSpan={4} className="p-6 text-center text-xs font-barlow text-gray-500">Nenhum produto para gerenciar nesta visualização.</td>
                                             </tr>
                                          );
                                       }

                                       return listFiltered.map(p => {
                                          const isCrit = (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0);
                                          return (
                                             <tr key={p.id} className="border-b border-white/5 hover:bg-white/[0.02] text-xs transition-colors">
                                                <td className="p-3">
                                                   <p className="font-oswald text-white font-medium">{p.nome}</p>
                                                   <p className="text-[10px] text-gray-500 font-barlow capitalize">{p.categoria || 'Geral'}</p>
                                                </td>
                                                <td className="p-3 text-center font-mono text-gray-400">
                                                   {p.estoqueMinimo || 0}
                                                </td>
                                                <td className="p-3 text-center font-mono font-bold">
                                                   <span className={`${isCrit ? 'text-red-500 bg-red-500/5 px-2 py-0.5 rounded border border-red-500/20' : 'text-green-500'}`}>
                                                      {p.estoqueAtual || 0}
                                                   </span>
                                                </td>
                                                <td className="p-3 text-right">
                                                   <div className="flex items-center justify-end gap-2">
                                                      <input 
                                                         type="number" 
                                                         disabled={savingEstoqueId === p.id}
                                                         defaultValue={p.estoqueAtual || 0}
                                                         id={`est-${p.id}`}
                                                         className="w-20 bg-black border border-white/10 rounded px-3 py-1.5 text-center font-mono text-white text-sm focus:border-[#ff4d00]"
                                                      />
                                                      <button
                                                         type="button"
                                                         title="Salvar quantidade estoque"
                                                         disabled={savingEstoqueId === p.id}
                                                         onClick={() => {
                                                            const inp = document.getElementById(`est-${p.id}`) as HTMLInputElement;
                                                            if (inp) {
                                                               const valNum = parseInt(inp.value || '0');
                                                               handleUpdateEstoque(p.id, valNum);
                                                            }
                                                         }}
                                                         className="hidden p-1 px-2 border border-white/10 rounded hover:border-[#ff4d00] bg-[#0a0a0a] text-gray-400 hover:text-[#ff4d00] transition-colors items-center justify-center gap-1 shrink-0"
                                                      >
                                                         {savingEstoqueId === p.id ? (
                                                            <span className="text-[9px] font-barlow">...</span>
                                                         ) : (
                                                            <>
                                                               <FloppyDisk size={12} />
                                                               <span className="text-[10px] font-oswald uppercase tracking-wider">Salvar</span>
                                                            </>
                                                         )}
                                                      </button>
                                                   </div>
                                                </td>
                                             </tr>
                                          );
                                       });
                                    })()}
                                 </tbody>
                              </table>
                           </div>

                           <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                              <button
                                 onClick={() => setStepAbertura('valor_inicial')}
                                 className="bg-white/10 text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded hover:bg-white/20 transition-all flex items-center gap-2"
                              >
                                 <ArrowLeft size={16} /> Voltar
                              </button>
                              <button 
                                onClick={handleConfirmaAbertura}
                                className="bg-[#ff4d00] text-black font-oswald font-bold text-base uppercase px-8 py-3 rounded hover:bg-white transition-all flex items-center gap-3 shadow-md"
                              >
                                <Wallet size={18} /> Abrir Caixa com Sucesso
                              </button>
                           </div>
                  </div>
               )}

           </div>

           {/* Painel Histórico de Fechamentos */}
           <div className="mt-6 flex flex-col gap-4">
             <h3 className="font-oswald text-xl uppercase tracking-widest text-white flex items-center gap-2">
               <Article size={24} className="text-[#ff4d00]" /> Histórico de Fechamentos
             </h3>
             <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
               <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="border-b border-white/10 text-gray-500 font-oswald text-xs uppercase tracking-widest bg-black">
                     <th className="py-3 px-4">Data Fechamento</th>
                     <th className="py-3 px-4">Abertura</th>
                     <th className="py-3 px-4">Evento</th>
                     <th className="py-3 px-4">Faturamento</th>
                     <th className="py-3 px-4">Responsável</th>
                     <th className="py-3 px-4">Ação</th>
                   </tr>
                 </thead>
                 <tbody className="font-barlow text-sm text-gray-300">
                   {recentCaixas.length > 0 ? (
                     recentCaixas.map((f: any) => (
                       <tr
                         key={f.id}
                         className="border-b border-white/5 hover:bg-white/5 transition-colors"
                       >
                         <td className="py-3 px-4">
                           {f.dataFechamento ? new Date(f.dataFechamento).toLocaleDateString("pt-BR") : "-"} {" "}
                           {f.dataFechamento ? new Date(f.dataFechamento).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                         </td>
                         <td className="py-3 px-4">
                           {f.dataAbertura ? new Date(f.dataAbertura).toLocaleDateString("pt-BR") : "-"} {" "}
                           {f.dataAbertura ? new Date(f.dataAbertura).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                         </td>
                         <td className="py-3 px-4">
                           {f.evento || "Sem Evento"}
                         </td>
                         <td className="py-3 px-4 text-green-500 font-bold">
                           R$ {Number(f.faturamentoTotal || 0).toFixed(2).replace(".", ",")}
                         </td>
                         <td className="py-3 px-4">
                           {f.funcionarioFechamento || f.funcionarioAbertura}
                         </td>
                         <td className="py-3 px-4">
                           <button
                             onClick={() => generateFechamentoPDF(f)}
                             className="text-[#ff4d00] hover:text-white underline font-oswald tracking-widest text-xs uppercase"
                           >
                             Baixar PDF
                           </button>
                         </td>
                       </tr>
                     ))
                   ) : (
                     <tr>
                       <td colSpan={6} className="py-10 text-center text-gray-500">
                         Nenhum fechamento registrado.
                       </td>
                     </tr>
                   )}
                  </tbody>
                </table>
              </div>
            </div>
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
             <div className="space-y-4 font-barlow text-lg text-gray-300">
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
           </div>

           <div className="bg-black border border-white/10 rounded p-6">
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

                 const valorAtualEmCaixa = (valorInicialCaixa || 0) + dinheiro;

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
                    <div className="flex justify-between border-b border-white/5 pb-2 text-green-400 font-bold">
                      <span>Valor Atual na Gaveta:</span>
                      <strong className="text-green-400">R$ {valorAtualEmCaixa.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="text-[#ff4d00] font-bold font-oswald uppercase">Total Recebido (Pagas):</span>
                      <strong className="text-[#ff4d00] font-oswald md:font-alfa font-bold text-2xl">R$ {recebido.toFixed(2).replace('.', ',')}</strong>
                    </div>
                  </div>
                 );
              })()}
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
                 <h4 className="font-oswald text-lg text-[#ff4d00] uppercase tracking-widest mb-4">Por Pessoa/Armário</h4>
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
                 <h4 className="font-oswald text-lg text-[#ff4d00] uppercase tracking-widest mb-4">Por Categoria / Serviços</h4>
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
                          generateFechamentoPDF(relatorio, true);
                          generateFechamentoExcel(relatorio, true);

                       } catch(e) {
                          console.error('Erro ao salvar caixa', e);
                          alert('Erro ao processar fechamento do caixa.');
                       }
                        if (!window.confirm("⚠️ CONFIRMAÇÃO DE ENCERRAMENTO:\n\nDeseja realmente ENCERRAR O CAIXA GLOBALMENTE no sistema?\n\nIsso fechará o caixa para todos os computadores e operadores em tempo real.")) {
                           return;
                        }
                        try {
                           const { doc, setDoc } = await import('firebase/firestore');
                           await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
                              aberto: false,
                              dataFechamento: new Date().toISOString(),
                              funcionarioFechamento: funcionarioAbertura || 'Operador Atual'
                           }, { merge: true });
                        } catch (errClose) {
                           console.error('Erro ao atualizar pdv_caixa_atual no fechamento:', errClose);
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
