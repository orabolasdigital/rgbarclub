import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';

export function Pendente() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');
  const paymentId = searchParams.get('payment_id');
  const navigate = useNavigate();
  const location = useLocation();

  // Data passed from checkout for Pix
  const qrCode = location.state?.qr_code;
  const qrCodeBase64 = location.state?.qr_code_base64;

  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'unknown'>('pending');
  const [attempts, setAttempts] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (qrCode) {
      navigator.clipboard.writeText(qrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Função para checar o status atualizado no Firestore
  const checkStatus = async (isManual = false) => {
    if (!externalReference) return;
    if (isManual) setChecking(true);

    try {
      // 1. Checar se é evento (orders)
      const orderRef = doc(db, 'orders', externalReference);
      const orderSnap = await getDoc(orderRef);
      
      if (orderSnap.exists()) {
        const orderData = orderSnap.data();
        if (orderData.status === 'approved') {
          setStatus('approved');
          setChecking(false);
          navigate(`/aprovado?external_reference=${externalReference}&status=approved`);
          return;
        } else if (orderData.status === 'rejected' || orderData.status === 'failed') {
          setStatus('rejected');
          setChecking(false);
          navigate(`/falhou?external_reference=${externalReference}`);
          return;
        }
      }

      // 2. Checar se é produto (orders_store)
      const storeRef = doc(db, 'orders_store', externalReference);
      const storeSnap = await getDoc(storeRef);

      if (storeSnap.exists()) {
        const sData = storeSnap.data();
        if (sData.status === 'approved') {
          setStatus('approved');
          setChecking(false);
          navigate(`/aprovado?external_reference=${externalReference}&status=approved`);
          return;
        } else if (sData.status === 'rejected' || sData.status === 'failed') {
          setStatus('rejected');
          setChecking(false);
          navigate(`/falhou?external_reference=${externalReference}`);
          return;
        }
      }
    } catch (e) {
      console.error("Erro ao verificar status da transação:", e);
    } finally {
      if (isManual) {
        setTimeout(() => setChecking(false), 800);
      }
    }
  };

  // Polling automático no primeiro minuto de processamento
  useEffect(() => {
    if (!externalReference) return;

    checkStatus();

    const interval = setInterval(() => {
      setAttempts(prev => {
        if (prev >= 20) { 
          clearInterval(interval);
          return prev;
        }
        checkStatus();
        return prev + 1;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [externalReference]);

  return (
    <div className="min-h-screen bg-[#06060c] text-white font-sans flex flex-col items-center justify-center py-16 px-4 relative overflow-hidden">
      <Helmet>
        <title>Processando Pagamento — RG Bar Club</title>
        <meta name="description" content="Seu pagamento está em análise e processamento. Por favor, aguarde alguns instantes." />
      </Helmet>

      {/* Atmosfera de Galáxia de Fundo */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#131b31] via-[#06060c] to-[#010103] z-0" />
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-[#594aa1]/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-lg bg-black/60 border border-white/10 p-8 rounded-2xl backdrop-blur-xl z-10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col items-center text-center relative"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#594aa1] text-white font-mono text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-[0_0_15px_rgba(89,74,161,0.5)]">
          ANALISANDO SINAIS
        </div>

        {/* Ícone Emoji 3D Gigante */}
        <div className="my-6 text-7xl select-none animate-pulse">
          ⏳
        </div>

        <h1 className="font-sans font-extrabold text-white text-3xl leading-tight mb-2 uppercase tracking-wide">
          Pagamento Pendente
        </h1>
        
        {qrCodeBase64 ? (
          <div className="w-full mb-6 flex flex-col items-center">
            <p className="font-sans text-gray-300 max-w-sm mx-auto mb-4 text-sm">
              Escaneie o QR Code abaixo com o app do seu banco para finalizar o pagamento via Pix.
            </p>
            <div className="bg-white p-3 rounded-xl mb-4">
              <img src={`data:image/jpeg;base64,${qrCodeBase64}`} alt="QR Code Pix" className="w-48 h-48 object-contain" />
            </div>
            
            <div className="w-full bg-black/40 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3">
              <div className="truncate text-xs font-mono text-gray-400 flex-1 text-left">
                {qrCode}
              </div>
              <button 
                onClick={handleCopy}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition duration-300"
              >
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>
        ) : (
          <p className="font-sans text-gray-400 max-w-sm mx-auto mb-8 text-sm">
            Seu pagamento está em processamento pelo Mercado Pago. Aguarde alguns instantes.
          </p>
        )}

        {/* Indicador de Status */}
        <div className="w-full bg-white/5 border border-white/5 rounded-xl p-5 mb-8 text-left relative overflow-hidden flex flex-col items-center text-center">
          <div className="w-8 h-8 border-3 border-white/20 border-t-[#594aa1] rounded-full animate-spin mb-3"></div>
          <span className="text-gray-300 font-semibold text-sm">Aguardando Confirmação do Gateway</span>
          <span className="text-gray-500 font-mono text-2xs uppercase tracking-wider mt-1.5">Código Ref: {externalReference || 'Buscando...'}</span>
        </div>

        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => checkStatus(true)}
            disabled={checking}
            className="w-full bg-gradient-to-r from-[#f22288] to-[#ff4d00] hover:opacity-90 text-white font-sans font-black text-xs uppercase tracking-widest py-4 px-6 rounded-full transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_25px_rgba(242,34,136,0.3)] disabled:opacity-50"
          >
            {checking ? 'Atualizando Status...' : 'Verificar Status Agora'}
          </button>
          
          <Link
            to="/"
            className="w-full text-gray-500 hover:text-gray-300 font-sans font-medium text-xs py-2 transition-all flex items-center justify-center gap-1"
          >
            Voltar para o Painel Inicial
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
