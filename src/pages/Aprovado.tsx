import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { SuccessDialog } from '../components/SuccessDialog';
import { useWhatsApp } from '../hooks/useWhatsApp';

export function Aprovado() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');
  const paymentId = searchParams.get('payment_id');
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [orderType, setOrderType] = useState<'evento' | 'produto' | null>(null);
  const { config: wppConfig } = useWhatsApp();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchOrder() {
      if (!externalReference) {
        setLoading(false);
        return;
      }

      try {
        const orderDocRef = doc(db, 'orders', externalReference);
        const orderSnap = await getDoc(orderDocRef);

        if (orderSnap.exists()) {
          setOrder(orderSnap.data());
          setOrderType('evento');
          setLoading(false);
          return;
        }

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

  const voucherCodeStr = order?.voucherCode || paymentId || externalReference || 'Pendente';
  const itemsText = orderType === 'evento' 
    ? `${order?.items?.quantity || 1}x - ${order?.items?.title || 'Ingresso'}`
    : (order?.items || []).map((i: any) => `${i.quantity}x - ${i.name || i.title}`).join(', ');

  let whatsappMsg = wppConfig?.msgVoucher || 'Olá!\nComprei meus produtos e o pagamento foi aprovado!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Ref: {codigo}\n- CPF: {cpf}';
  whatsappMsg = whatsappMsg.replace(/{nome}/gi, order?.customerDetails ? `${order.customerDetails.firstName} ${order.customerDetails.lastName}` : 'Cliente')
    .replace(/{whatsapp}/gi, order?.customerDetails?.phone || '')
    .replace(/{email}/gi, order?.customerDetails?.email || '')
    .replace(/{cpf}/gi, order?.customerDetails?.document || '')
    .replace(/{codigo}/gi, String(voucherCodeStr))
    .replace(/{geracao}/gi, new Date().toLocaleDateString())
    .replace(/{validade}/gi, '')
    .replace(/{evento}/gi, itemsText);

  return (
    <div className="min-h-screen bg-[#06060c] text-white flex flex-col items-center justify-center p-4 relative font-barlow">
      <Helmet>
        <title>Pagamento Aprovado — RG Bar Club</title>
      </Helmet>
      
      {loading ? (
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="w-12 h-12 border-4 border-[#ff4d00]/30 border-t-[#ff4d00] rounded-full animate-spin"></div>
          <p className="font-oswald text-gray-400 uppercase tracking-widest text-xs">Aguarde, processando...</p>
        </div>
      ) : order ? (
        <SuccessDialog
          isOpen={true}
          onClose={() => navigate('/')}
          title="Pagamento Aprovado!"
          message={`Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nItens: ${itemsText}\nValor: R$ ${Number(order?.totalAmount || order?.total || 0).toFixed(2).replace('.', ',')}`}
          code={voucherCodeStr}
          whatsappMessage={whatsappMsg}
        />
      ) : (
        <div className="z-10 text-center">
          <p className="font-oswald text-xl text-gray-400 uppercase tracking-widest mb-4">Pedido não encontrado.</p>
          <Link to="/" className="text-[#ff4d00] hover:text-white border border-[#ff4d00] hover:bg-[#ff4d00] font-oswald text-sm px-6 py-3 uppercase tracking-widest font-bold transition-all inline-block">IR PARA O INÍCIO</Link>
        </div>
      )}
    </div>
  );
}
