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

      {/* Atmosfera de Galáxia de Fundo */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#24081c] via-[#06060c] to-[#010103] z-0" />
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-[#f22288]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-red-600/5 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-lg bg-black/60 border border-white/10 p-8 rounded-2xl backdrop-blur-xl z-10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col items-center text-center relative"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-600 text-white font-mono text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-[0_0_15px_rgba(220,38,38,0.5)]">
          PAGAMENTO MALSUCEDIDO
        </div>

        {/* Ícone Emoji 3D Gigante */}
        <div className="my-6 text-7xl select-none animate-pulse">
          ❌
        </div>

        <h1 className="font-sans font-extrabold text-white text-3xl leading-tight mb-2 uppercase tracking-wide">
          Pagamento Não Aprovado
        </h1>
        <p className="font-sans text-gray-400 max-w-sm mx-auto mb-8 text-sm">
          Sua transação não pôde ser validada pela bandeira do cartão ou instituição financeira. Nenhuma cobrança foi efetivada.
        </p>

        {/* Informações Auxiliares */}
        <div className="w-full bg-white/5 border border-white/5 rounded-xl p-5 mb-8 text-left">
          <h4 className="font-sans font-bold text-sm text-white mb-2 flex items-center gap-1">
            <span>💡</span> Causas comuns de recusa:
          </h4>
          <ul className="list-disc list-inside text-xs text-gray-400 space-y-1.5">
            <li>Dados do cartão preenchidos incorretamente;</li>
            <li>Instituição financeira bloqueou por suspeita preventiva;</li>
            <li>Limite insuficiente para conclusão da compra;</li>
            <li>Tempo limite da sessão de pagamento expirou.</li>
          </ul>
          {externalReference && (
            <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center text-2xs font-mono text-gray-500">
              <span>CÓDIGO DE REFERÊNCIA:</span>
              <span className="font-bold text-gray-400">{externalReference}</span>
            </div>
          )}
        </div>

        <div className="w-full flex flex-col sm:flex-row gap-3">
          <a
            href={wppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-white/10 hover:bg-white/15 text-white font-sans font-bold text-xs uppercase tracking-widest py-3 px-5 rounded-full transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border border-white/10"
          >
            Chamar Suporte
          </a>

          <Link
            to="/"
            className="flex-1 bg-gradient-to-r from-[#f22288] to-[#ff4d00] hover:opacity-90 text-white font-sans font-black text-xs uppercase tracking-widest py-3.5 px-5 rounded-full transition-all duration-300 flex items-center justify-center gap-1 shadow-[0_4px_20px_rgba(242,34,136,0.4)]"
          >
            Tentar Novamente
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
