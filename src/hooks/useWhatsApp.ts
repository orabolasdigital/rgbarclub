import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export function useWhatsApp() {
  const [config, setConfig] = useState({
    centralNumber: '5511925256659',
    msgVoucher: 'Oi Rick,\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de R$30 de consuma*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: {validade}\n- CPF: {cpf}\n- Voucher: {codigo}',
    msgIngresso: 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}',
    msgLocacao: 'Oi Rick,\nFiz uma solicitação de reserva do clube, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Agendamento: {data}\n- Horario: {horario}\n- Código: {codigo}',
    msgLoja: 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}\n- Código: {codigo}',
    msgAcessorios: 'Oi Rick,\nFiz uma solicitação de reserva de acessórios, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Código: {codigo}',
    msgGeral: 'Oi Rick,\nVim pelo site!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Assunto: {assunto}\n- Tipo: {classificacao}\n- Código: {codigo}',
    msgResgateVip: 'Olá, eu resgatei o voucher VIP para sábado, pode me confirmar?\n\n- Nome: {nome}\n- WhatsApp: {whatsapp}\n- E-mail: {email}\n- Código do Voucher: {codigo}\n- Nome da festa: {festa}\n- Data da festa: {data}\n- Código: {codigo}',
    msgMassagem: 'Oi Rick,\nFiz uma solicitação de agendamento de massagem pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Agendamento: {data}\n- Horario: {horario}\n- Código: *{codigo}*',
    msgBarbearia: 'Oi Rick,\nFiz uma solicitação de agendamento de barbearia pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Agendamento: {data}\n- Horario: {horario}\n- Código: *{codigo}*'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const snap = await getDoc(doc(db, 'system_settings', 'whatsapp_config'));
        if (snap.exists()) {
          setConfig(prev => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
         console.error('Falha ao buscar config do WhatsApp', err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  return { config, loading };
}
