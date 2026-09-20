import React from 'react';
import { Link } from 'react-router-dom';

export interface MaintenanceNoticeBoxProps {
  badgeDate?: string;
  badgeStatus?: string;
  title?: string;
  highlightWord?: string;
  message?: string;
  returnBadge?: string;
  agendaButtonText?: string;
  whatsappButtonText?: string;
  whatsappNumber?: string;
  agendaUrl?: string;
  footerLine1?: string;
  footerLine2?: string;
}

export function MaintenanceNoticeBox({
  badgeDate = 'COMUNICADO • 20/09',
  badgeStatus = 'CLUBE FECHADO HOJE',
  title = 'FECHADO PARA',
  highlightWord = 'MANUTENÇÃO',
  message = 'Hoje o clube estará fechado para manutenção e retornaremos a todo vapor a partir de quarta-feira com os horários normais.',
  returnBadge = 'RETORNO QUARTA-FEIRA',
  agendaButtonText = 'VER AGENDA DA SEMANA →',
  whatsappButtonText = 'DÚVIDAS NO WHATSAPP',
  whatsappNumber = '+5511926596659',
  agendaUrl = '/agenda',
  footerLine1 = 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
  footerLine2 = 'AGUARDAMOS VOCÊ A TODO VAPOR!'
}: MaintenanceNoticeBoxProps) {
  const cleanWhatsappNumber = whatsappNumber.replace(/\D/g, '');

  return (
    <div className="w-full max-w-3xl flex flex-col items-center justify-center my-auto relative z-10 py-4 sm:py-6">
      {/* Linha decorativa no topo */}
      <div className="absolute -top-8 sm:-top-12 md:-top-16 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 animate-pulse"></div>
      
      {/* Ícone de Alerta */}
      <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-amber-500/20 border-2 border-amber-500/70 flex items-center justify-center text-amber-400 text-3xl md:text-4xl shadow-[0_0_25px_rgba(245,158,11,0.35)] animate-pulse mb-6">
        <i className="ph ph-warning"></i>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
        <span className="bg-amber-500 text-black font-oswald text-xs md:text-sm uppercase font-bold px-3.5 py-1 tracking-wider">
          {badgeDate}
        </span>
        {badgeStatus && (
          <span className="text-amber-400 font-oswald text-xs md:text-sm uppercase tracking-widest font-semibold border border-amber-500/40 px-3 py-1 bg-amber-500/10">
            {badgeStatus}
          </span>
        )}
      </div>

      {/* Título Principal */}
      <h2 className="font-alfa text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white uppercase leading-[0.95] tracking-tight mb-6 drop-shadow-md text-center">
        {title} {highlightWord && <span className="text-amber-400">{highlightWord}</span>}
      </h2>

      {/* Mensagem Principal */}
      <p className="font-barlow text-gray-200 text-base sm:text-lg md:text-xl leading-relaxed max-w-2xl mb-8 text-center">
        {message}
      </p>

      {/* Botões de Ação */}
      <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
        <Link 
          to={agendaUrl} 
          className="w-full sm:w-auto font-oswald font-bold text-base md:text-lg uppercase tracking-widest px-8 py-4 bg-amber-500 hover:bg-amber-400 text-black transition-all shadow-[0_0_25px_rgba(245,158,11,0.35)] flex items-center justify-center gap-2 cursor-pointer"
        >
          {agendaButtonText}
        </Link>
        <a 
          href={`https://wa.me/${cleanWhatsappNumber}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="w-full sm:w-auto font-oswald text-sm md:text-base uppercase tracking-widest px-6 py-4 border border-white/20 hover:border-amber-400 text-gray-300 hover:text-white transition-all bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 cursor-pointer"
        >
          <i className="ph ph-whatsapp-logo text-lg text-green-400"></i> {whatsappButtonText}
        </a>
      </div>

      {/* Rodapé institucional */}
      {(footerLine1 || footerLine2) && (
        <div className="mt-8 pt-6 border-t border-white/10 w-full flex flex-col sm:flex-row items-center justify-center gap-3 font-oswald text-[10px] md:text-xs text-gray-400 uppercase tracking-widest">
          {footerLine1 && <span>{footerLine1}</span>}
          {footerLine1 && footerLine2 && <span className="hidden sm:inline">•</span>}
          {footerLine2 && <span>{footerLine2}</span>}
        </div>
      )}
    </div>
  );
}
