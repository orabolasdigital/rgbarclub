import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useWhatsApp } from '../hooks/useWhatsApp';

interface SuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  code: string;
  whatsappMessage: string;
  pixInfo?: { qr_code: string, qr_code_base64: string };
}

export function SuccessDialog({ isOpen, onClose, title, message, code, whatsappMessage, pixInfo }: SuccessDialogProps) {
  const { config: wppConfig } = useWhatsApp();

  const handleWhatsAppRedirect = () => {
    const phone = (wppConfig?.centralNumber || "5511925256659").replace(/\D/g, '');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(url, '_blank');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110000] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="w-full max-w-[480px] bg-[#0d0d0d] border border-[#ff4d00]/30 shadow-[0_0_30px_rgba(255,77,0,0.15)] p-8 text-center relative flex flex-col items-center"
          >
            {/* Success Icon */}
            <div className="w-16 h-16 bg-[#ff4d00]/10 rounded-full border border-[#ff4d00]/30 flex items-center justify-center mb-6 text-[#ff4d00]">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            {/* Title */}
            <h2 className="font-oswald text-2xl uppercase text-[#ff4d00] tracking-widest mb-3">
              {title}
            </h2>

            {/* Message */}
            <p className="font-barlow text-gray-300 text-sm md:text-base mb-6 leading-relaxed">
              {message}
            </p>

            {pixInfo && (
              <div className="w-full bg-white p-4 mb-6 rounded-md text-center max-h-[300px] overflow-y-auto hidden-scrollbar">
                <span className="block font-oswald text-xs text-black uppercase tracking-widest mb-2 font-bold flex items-center justify-center gap-2">Pague via PIX <i className="ph-fill ph-check-circle text-green-500"></i></span>
                <img src={`data:image/jpeg;base64,${pixInfo.qr_code_base64}`} alt="QR Code Pix" className="w-40 h-40 mx-auto object-contain bg-white mb-3" />
                <div className="text-xs text-gray-800 break-all bg-gray-100 p-2 font-mono mb-2 border border-gray-300 rounded">
                  {pixInfo.qr_code}
                </div>
                <button onClick={() => navigator.clipboard.writeText(pixInfo.qr_code)} className="text-[#ff4d00] text-sm uppercase font-bold tracking-widest mt-1 mb-2 hover:text-black">
                  <i className="ph ph-copy"></i> Copiar Código PIX
                </button>
              </div>
            )}

            {/* Generated Code Area */}
            <div className="w-full bg-black/60 border border-white/5 p-4 mb-6 rounded-sm text-center">
              <span className="block font-oswald text-[11px] text-gray-500 uppercase tracking-widest mb-1">CÓDIGO DE CONFIRMAÇÃO</span>
              <span className="font-mono text-xl text-white tracking-widest font-bold">{code}</span>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={handleWhatsAppRedirect}
                className="w-full bg-[#ff4d00] text-black font-oswald font-bold uppercase tracking-widest text-sm py-4 hover:bg-white hover:text-black transition-colors flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(255,77,0,0.2)]"
              >
                <i className="ph-fill ph-whatsapp-logo text-lg"></i>
                Confirmar no WhatsApp
              </button>

              <button
                onClick={onClose}
                className="w-full bg-transparent border border-white/15 text-gray-400 font-oswald uppercase tracking-widest text-xs py-3 hover:text-white hover:bg-white/5 transition-colors"
              >
                Fechar Janela
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
