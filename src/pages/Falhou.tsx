import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';

export function Falhou() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');

  // Mensagem do WhatsApp personalizada do suporte caso ocorra erro
  const wppNum = "5511925256659";
  const whatsappMessage = `Olá Suporte! Tentei realizar o pagamento do pedido Ref: ${externalReference || 'Sem Ref'} no site do RG Bar Club, mas o pagamento não foi aprovado pelo gateway. Gostaria de entender o ocorrido ou realizar o acerto via PIX de suporte.`;
  const wppUrl = `https://wa.me/${wppNum}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="min-h-screen bg-[#06060c] text-white font-sans flex flex-col items-center justify-center py-16 px-4 relative overflow-hidden">
      <Helmet>
        <title>Pagamento Não Aprovado — RG Bar Club</title>
        <meta name="description" content="Seu pagamento não pôde ser aprovado pelo gateway. Solicite suporte ou altere a modalidade de pagamento." />
      </Helmet>

      <div className="absolute inset-0 bg-black z-0" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-lg bg-[#111119] border border-white/5 p-8 rounded-2xl z-10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col items-center text-center relative"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-600 text-white font-oswald text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded shadow-[0_0_15px_rgba(220,38,38,0.5)]">
          PAGAMENTO MALSUCEDIDO
        </div>

        {/* Ícone */}
        <div className="my-6">
          <i className="ph-fill ph-x-circle text-7xl text-red-500 animate-pulse"></i>
        </div>

        <h1 className="font-oswald font-extrabold text-white text-3xl leading-tight mb-2 uppercase tracking-widest">
          Pagamento Não Aprovado
        </h1>
        <p className="font-barlow text-gray-400 max-w-sm mx-auto mb-8 text-sm mt-2">
          Sua transação não pôde ser validada pela bandeira do cartão ou instituição financeira. Nenhuma cobrança foi efetivada.
        </p>

        {/* Informações Auxiliares */}
        <div className="w-full bg-white/5 border border-white/5 rounded-xl p-5 mb-8 text-left mt-2">
          <h4 className="font-barlow font-bold text-sm text-white mb-2 flex items-center gap-2">
            <i className="ph-fill ph-warning-circle text-red-500 text-lg"></i> Causas comuns de recusa:
          </h4>
          <ul className="list-disc list-inside text-xs text-gray-400 space-y-1.5 font-barlow">
            <li>Dados do cartão preenchidos incorretamente;</li>
            <li>Instituição financeira bloqueou por suspeita preventiva;</li>
            <li>Limite insuficiente para conclusão da compra;</li>
            <li>Tempo limite da sessão de pagamento expirou.</li>
          </ul>
          {externalReference && (
            <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center text-xs font-mono text-gray-500">
              <span className="font-oswald tracking-widest">REF:</span>
              <span className="font-bold text-gray-400">{externalReference}</span>
            </div>
          )}
        </div>

        <div className="w-full flex-col sm:flex-row gap-3 grid grid-cols-1 sm:grid-cols-2">
          <a
            href={wppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-white/5 hover:bg-white/10 text-white font-oswald font-bold text-sm uppercase tracking-widest py-4 px-5 rounded transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border border-white/10"
          >
            <i className="ph ph-whatsapp-logo text-lg"></i> Suporte
          </a>

          <Link
            to="/"
            className="w-full bg-[#ff4d00] hover:bg-[#e64600] text-black font-oswald font-bold text-sm uppercase tracking-widest py-4 px-5 rounded transition-all duration-300 flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(255,77,0,0.3)]"
          >
            TENTAR OUTRO <i className="ph ph-arrow-right"></i>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
