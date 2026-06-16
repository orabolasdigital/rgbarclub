import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';

export function Aprovado() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');
  const paymentId = searchParams.get('payment_id');
  const preferenceId = searchParams.get('preference_id');

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [orderType, setOrderType] = useState<'evento' | 'produto' | null>(null);

  useEffect(() => {
    async function fetchOrder() {
      if (!externalReference) {
        setLoading(false);
        return;
      }

      try {
        // 1. Tentar buscar em orders (evento)
        const orderDocRef = doc(db, 'orders', externalReference);
        const orderSnap = await getDoc(orderDocRef);

        if (orderSnap.exists()) {
          setOrder(orderSnap.data());
          setOrderType('evento');
          setLoading(false);
          return;
        }

        // 2. Tentar buscar em orders_store (produto)
        const storeDocRef = doc(db, 'orders_store', externalReference);
        const storeSnap = await getDoc(storeDocRef);

        if (storeSnap.exists()) {
          setOrder(storeSnap.data());
          setOrderType('produto');
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error("Erro ao buscar pedido no banco:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [externalReference]);

  // Mensagem do WhatsApp personalizada do suporte
  const wppNum = "5511925256659";
  const voucherCodeStr = order?.voucherCode || 'Pendente';
  const customerName = order?.customerDetails ? `${order.customerDetails.firstName} ${order.customerDetails.lastName}` : 'Cliente';
  const itemsText = orderType === 'evento' 
    ? `${order?.items?.quantity || 1}x - ${order?.items?.title || 'Ingresso'}`
    : (order?.items || []).map((i: any) => `${i.quantity}x - ${i.name || i.title}`).join(', ');

  const whatsappMessage = `Olá Suporte RG Bar Club! Meu pagamento foi aprovado pelo site.
Pedido Ref: ${externalReference || 'Sem Ref'}
Status: Aprovado (Pago)
Voucher: ${voucherCodeStr}
Nome: ${customerName}
Desejo confirmar a entrega/detalhes dos itens: ${itemsText}.`;

  const wppUrl = `https://wa.me/${wppNum}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="min-h-screen bg-[#06060c] text-white font-sans flex flex-col items-center justify-center py-16 px-4 relative overflow-hidden">
      <Helmet>
        <title>Sua jornada começou! — RG Bar Club</title>
        <meta name="description" content="Seu pagamento foi confirmado. Prepare sua nave, a jornada está para decolar!" />
      </Helmet>

      {/* Atmosfera de Galáxia de Fundo */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#1d143c] via-[#06060c] to-[#010103] z-0" />
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-[#f22288]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-[#ff4d00]/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl bg-black/60 border border-white/10 p-8 rounded-2xl backdrop-blur-xl z-10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col items-center text-center relative"
      >
        {/* Glow de Borda de Tag */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-[#f22288] to-[#ff4d00] text-black font-mono text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-[0_0_20px_rgba(242,34,136,0.6)]">
          PAGAMENTO SEGURO
        </div>

        {/* Ícone Emoji 3D Gigante */}
        <div className="my-6 text-7xl select-none animate-bounce">
          🚀
        </div>

        <h1 className="font-sans font-extrabold text-white text-4xl leading-tight mb-2 uppercase tracking-wide">
          Sua Nave Está Pronta!
        </h1>
        <p className="font-sans text-gray-400 max-w-md mx-auto mb-8 text-sm">
          Seu pagamento foi aprovado e confirmado. Nós garantimos que sua compra está devidamente registrada na nossa central do universo.
        </p>

        {loading ? (
          <div className="w-full py-12 flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 border-4 border-[#f22288]/30 border-t-[#f22288] rounded-full animate-spin"></div>
            <p className="text-gray-400 font-mono text-xs uppercase tracking-wider">Buscando detalhes do seu pedido na base...</p>
          </div>
        ) : (
          <div className="w-full bg-white/5 border border-white/5 rounded-xl p-6 mb-8 text-left relative overflow-hidden">
            <h3 className="font-sans font-bold text-lg text-white mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
              <span>🌌</span> Detalhes da sua Jornada
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div>
                <p className="text-gray-500 text-xs uppercase tracking-wider font-mono">Identificador de Compra</p>
                <p className="text-gray-200 font-mono font-bold text-xs truncate mt-0.5">{externalReference || 'Não localizado'}</p>
              </div>

              <div>
                <p className="text-gray-500 text-xs uppercase tracking-wider font-mono">Código do Voucher/Ingresso</p>
                <p className="text-lg font-mono font-black text-[#f22288] mt-0.5 tracking-wider">{voucherCodeStr}</p>
              </div>

              <div className="md:col-span-2 border-t border-white/5 pt-4">
                <p className="text-gray-500 text-xs uppercase tracking-wider font-mono">Comprador</p>
                <p className="text-gray-300 font-semibold mt-0.5">{customerName}</p>
                <p className="text-gray-400 text-xs font-mono">{order?.customerDetails?.email || 'N/A'}</p>
              </div>

              <div className="md:col-span-2 border-t border-white/5 pt-4">
                <p className="text-gray-500 text-xs uppercase tracking-wider font-mono">Conteúdo do Pedido</p>
                {orderType === 'evento' ? (
                  <div className="flex justify-between items-center mt-1 bg-black/40 p-3 rounded border border-white/5">
                    <span className="text-[#f22288] font-bold text-xs font-mono uppercase bg-[#f22288]/10 px-2.5 py-1 rounded">INGRESSO</span>
                    <span className="text-gray-200 font-semibold max-w-[280px] truncate text-right text-sm">{order?.items?.title || 'Entrada Evento'}</span>
                    <span className="text-gray-400 text-xs font-mono font-bold">Qty: {order?.items?.quantity || 1}</span>
                  </div>
                ) : orderType === 'produto' ? (
                  <div className="flex flex-col gap-2 mt-1">
                    {(order?.items || []).map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center bg-black/40 p-2.5 rounded border border-white/5 text-xs">
                        <span className="text-gray-400 font-bold">{item.quantity}x</span>
                        <span className="text-gray-200 font-medium ml-2 mr-auto">{item.name || item.title} {item.size ? `(${item.size})` : ''}</span>
                        <span className="text-gray-400 font-mono">R$ {Number(item.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                      </div>
                    ))}
                    {order?.shippingOption && (
                      <div className="text-right text-xs text-gray-400 mt-1 italic">
                        Entrega via: {order.shippingOption.name}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-400 text-xs mt-1 italic">Nenhum item localizado no pacote.</p>
                )}
              </div>

              <div className="md:col-span-2 border-t border-white/5 pt-4 flex justify-between items-center">
                <span className="text-xs text-gray-500 uppercase font-mono">Valor Total</span>
                <span className="text-xl font-mono font-extrabold text-[#ff4d00]">
                  R$ {Number(order?.total || 0).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="w-full flex flex-col sm:flex-row gap-4 justify-center mt-4">
          <a
            href={wppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-[#25D366] hover:bg-[#20ba56] text-black font-sans font-black text-xs uppercase tracking-widest py-4 px-6 rounded-full transition-all duration-300 transform hover:-translate-y-1 cursor-pointer flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(37,211,102,0.4)]"
          >
            Falar com Suporte (WhatsApp)
          </a>
          
          <Link
            to="/"
            className="flex-1 bg-gradient-to-r from-[#f22288] to-[#ff4d00] hover:opacity-90 text-white font-sans font-black text-xs uppercase tracking-widest py-4 px-6 rounded-full transition-all duration-300 transform hover:-translate-y-1 flex items-center justify-center gap-1 shadow-[0_4px_20px_rgba(242,34,136,0.4)]"
          >
            Voltar ao Início
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
