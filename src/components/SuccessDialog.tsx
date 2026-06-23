import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { Ticket, ArrowLeft, CheckCircle, WhatsappLogo } from '@phosphor-icons/react';
import { QRCodeSVG } from 'qrcode.react';

interface SuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  code?: string;
  whatsappMessage: string;
  pixInfo?: { qr_code: string, qr_code_base64: string };
  // Extended fields for Ticket Voucher layout
  eventName?: string;
  eventDate?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paymentId?: string;
  totalPaid?: string;
  instructions?: string;
  creationDate?: string;
  validityDate?: string;
  isVoucherSuccess?: boolean;
}

export function SuccessDialog({ 
  isOpen, 
  onClose, 
  title, 
  message, 
  code, 
  whatsappMessage, 
  pixInfo,
  eventName,
  eventDate,
  customerName,
  customerEmail,
  customerPhone,
  paymentId,
  totalPaid,
  instructions,
  creationDate,
  validityDate,
  isVoucherSuccess
}: SuccessDialogProps) {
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
          className="fixed inset-0 z-[120000] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="w-full max-w-[450px] max-h-[85vh] overflow-y-auto bg-black border-[2px] border-[#ff4d00] p-6 sm:p-8 text-center relative flex flex-col items-center shadow-[0_0_50px_rgba(255,77,0,0.3)] hidden-scrollbar my-4 global-responsive-modal"
          >
            {/* TOP ICON */}
            <div className="w-16 h-16 bg-[#ff4d00]/10 rounded-full border border-[#ff4d00]/30 shadow-[0_0_15px_rgba(255,77,0,0.3)] flex items-center justify-center mb-6 text-[#ff4d00]">
              <Ticket size={32} weight="fill" />
            </div>

            {/* TITLE */}
            <h2 className="font-oswald text-3xl sm:text-4xl uppercase text-[#ff4d00] tracking-wider mb-2 font-black leading-none" style={{ WebkitTextStroke: '1px #ff4d00', WebkitTextFillColor: '#ff4d00' }}>
              {title || 'VOUCHER EMITIDO!'}
            </h2>
            
            {/* SUBTITLE */}
            <p className="font-oswald text-[10px] sm:text-xs text-white uppercase tracking-[0.2em] mb-6 whitespace-nowrap">
              MEDIANTE CONFIRMAÇÃO DO CLUBE
            </p>

            {/* DASHED LINE */}
            <div className="w-full border-t border-dashed border-[#ff4d00]/50 mb-6"></div>

            {/* PIX INFO IF ANY */}
            {pixInfo && (
              <div className="mb-6 flex flex-col items-center w-full">
                <img src={`data:image/png;base64,${pixInfo.qr_code_base64}`} alt="QR Code" className="w-[180px] h-[180px] bg-white p-2 mb-4 rounded-sm" />
                <p className="font-oswald text-[#ff4d00] text-xs uppercase tracking-widest font-bold mb-2">ESCANEIE O QR CODE PARA PAGAR</p>
                <div className="w-full bg-[#111] border border-white/10 p-3 flex justify-between items-center text-xs font-mono text-gray-300 break-all mb-2 rounded-sm text-center">
                  {pixInfo.qr_code}
                </div>
                <button onClick={() => navigator.clipboard.writeText(pixInfo.qr_code)} className="text-[#ff4d00] hover:text-white text-[10px] uppercase tracking-widest transition-colors font-oswald mb-4 border border-[#ff4d00]/30 px-3 py-1 rounded">
                  COPIAR CÓDIGO PIX
                </button>
              </div>
            )}

            {/* MESSAGE (only if not a complex voucher) */}
            {!eventName && message && !pixInfo && (
              <p className="font-oswald text-gray-300 text-xs sm:text-sm mb-6 leading-relaxed uppercase tracking-wide">
                {message}
              </p>
            )}

            {/* CODE BOX */}
            {code && !pixInfo && (
              <div className="w-full mb-6 relative flex flex-col items-center gap-4">
                 <div className="flex flex-col items-center">
                   <p className="font-oswald text-[10px] sm:text-xs text-gray-500 uppercase tracking-[0.2em] mb-1">
                     CÓDIGO DO VOUCHER
                   </p>
                   <h3 className="font-oswald text-3xl sm:text-4xl text-white font-bold tracking-widest">
                     {code}
                   </h3>
                 </div>
                 
                 {(creationDate || validityDate) && (
                   <div className="w-full max-w-[310px] bg-[#111] border border-white/10 py-3 px-4 flex justify-around text-xs font-oswald tracking-widest rounded gap-4 my-2">
                     {creationDate && (
                       <div className="flex flex-col items-center">
                         <span className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">DATA EMISSÃO</span>
                         <span className="text-white font-bold text-sm">{creationDate}</span>
                       </div>
                     )}
                     {validityDate && (
                       <div className="flex flex-col items-center border-l border-white/10 pl-4">
                         <span className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">VÁLIDO ATÉ</span>
                         <span className="text-[#25D366] font-bold text-sm">{validityDate}</span>
                       </div>
                     )}
                   </div>
                 )}
              </div>
            )}

            {/* DETAILS METADATA */}
            {eventName && (
              <div className="w-full bg-[#111] border border-white/5 py-4 px-4 flex flex-col items-center justify-center gap-1 text-white font-oswald text-[11px] sm:text-xs tracking-widest mb-2">
                <div className="flex flex-col items-center gap-1 uppercase w-full">
                  <span className="text-gray-500 text-[10px]">PASSAPORTE / PRODUTO</span> 
                  <span className="font-bold text-[#ff4d00] text-sm text-center">{eventName}</span>
                </div>
                {eventDate && (
                  <div className="flex items-center gap-2 uppercase mt-2 pt-2 border-t border-white/5 w-full justify-center">
                    <span className="text-gray-500">DATA:</span> <span className="font-bold">{eventDate}</span>
                  </div>
                )}
              </div>
            )}

            {(totalPaid || customerName) && (
              <div className="w-full bg-[#111] border border-white/5 py-4 px-4 flex flex-col sm:flex-row items-center justify-center gap-4 text-white font-oswald text-[11px] sm:text-xs tracking-widest mb-6">
                {customerName && (
                  <div className="flex flex-col items-center gap-1 uppercase flex-1">
                    <span className="text-gray-500 text-[10px]">TITULAR</span> 
                    <span className="font-bold truncate max-w-[150px]">{customerName}</span>
                  </div>
                )}
                {totalPaid && (
                  <>
                    <span className="hidden sm:inline border-l border-white/10 h-6"></span>
                    <div className="flex flex-col items-center gap-1 uppercase flex-1">
                      <span className="text-gray-500 text-[10px]">VALOR PAGO</span> 
                      <span className="font-bold text-[#39b54a]">R$ {totalPaid}</span>
                    </div>
                  </>
                )}
                {!totalPaid && (
                  <>
                    <span className="hidden sm:inline border-l border-white/10 h-6"></span>
                    <div className="flex flex-col items-center gap-1 uppercase flex-1">
                      <span className="text-gray-500 text-[10px]">STATUS</span> 
                      <span className="font-bold text-[#39b54a]">APROVADO</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {instructions && (
              <p className="font-barlow text-xs text-gray-400 leading-relaxed italic mb-6">
                {instructions}
              </p>
            )}

            {/* DASHED LINE */}
            <div className="w-full border-t border-dashed border-[#ff4d00]/50 mb-6"></div>

            {/* ATTENTION */}
            <p className="font-oswald text-[#39b54a] text-lg sm:text-xl uppercase tracking-wider font-bold leading-tight mb-6" style={{ WebkitTextStroke: '0.5px #39b54a' }}>
              ENVIE PARA O NOSSO WHATSAPP <br /> PARA VALIDAÇÃO.
            </p>

            {/* WHATSAPP BUTTON */}
            <button
              onClick={handleWhatsAppRedirect}
              className={`w-full transition-all duration-300 font-oswald font-extrabold uppercase tracking-widest text-xs py-4 flex items-center justify-center gap-3 rounded-lg cursor-pointer mb-4
                ${isVoucherSuccess 
                  ? 'bg-[#25D366] border border-[#25D366] text-black hover:bg-white hover:text-black shadow-[0_0_20px_rgba(37,211,102,0.4)] font-black text-sm' 
                  : 'bg-black border border-[#39b54a] text-[#39b54a] hover:bg-[#39b54a] hover:text-black shadow-[0_0_15px_rgba(57,181,74,0.15)] hover:shadow-[0_0_20px_rgba(57,181,74,0.4)] animate-pulse hover:animate-none'
                }`}
            >
              <WhatsappLogo size={20} weight={isVoucherSuccess ? "fill" : "regular"} />
              {isVoucherSuccess ? 'VALIDAR AGORA' : 'ENVIAR PARA O WHATSAPP'}
            </button>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

