import React, { useEffect, useState } from "react";

export const SUPPORT_WHATSAPP_NUMBER = "5511980295452";
export const DEMO_DURATION_SECONDS = 5 * 60; // 5 minutos de visualização/degustação

export function isDemoSessionUser(): boolean {
  try {
    if (sessionStorage.getItem("adminAuth") !== "true") return false;
    const rawUser = (sessionStorage.getItem("adminUsername") || "").trim().toLowerCase();
    if (!rawUser) return false;
    const isSuporte = rawUser === "orabolasdigital" || rawUser === "suporte";
    const isAnderson = rawUser === "anderson" || rawUser.includes("anderson");
    return !isSuporte && !isAnderson;
  } catch {
    return false;
  }
}

export function formatDemoTime(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Detecta exclusivamente ações explícitas de gravação, alteração ou exclusão.
 * NUNCA bloqueia troca de abas, navegação, buscas, filtros, inputs de visualização ou abertura de telas.
 */
export function isReadOnlyClickMutating(target: HTMLElement | null): boolean {
  if (!target) return false;

  const fileInput = target.closest('input[type="file"]');
  if (fileInput) return true;

  const btn = target.closest(
    'button, input[type="submit"], label[for*="upload"], label[for*="up-"]'
  ) as HTMLElement | null;
  if (!btn) return false;

  if (btn.getAttribute("data-demo-allow") === "true") return false;

  const text = (
    btn.innerText ||
    btn.getAttribute("title") ||
    btn.getAttribute("aria-label") ||
    ""
  )
    .trim()
    .toUpperCase();

  if (
    !text ||
    /VOLTAR|RETORNAR|FECHAR|CANCELAR|COPIAR|RELATÓRIO|BAIXAR|EXPORTAR|REESCANEAR|VER |EXIBIR|FILTRAR|BUSCAR|PESQUISAR|DETALHES|IMPRIMIR|ESPELHAR|TELA CHEIA|TEMA |PAINEL|CAIXA$|ARMÁRIO|COMANDA$|FECHAMENTO$|CUSTOS$|EXIBIÇÃO$|CONFIGURAÇÕES$/.test(
      text
    )
  ) {
    if (btn.getAttribute("type") !== "submit") return false;
  }

  if (btn.getAttribute("type") === "submit") {
    return true;
  }

  return /\b(SALVAR|GRAVAR|EXCLUIR|APAGAR|DELETAR|REMOVER|PUBLICAR|DUPLICAR|LIMPAR|ABRIR CAIXA|FECHAR CAIXA|FINALIZAR|CONFIRMAR PAGAMENTO|CONFIRMAR EXCLUSÃO|CONFIRMAR ALTERAÇÃO|APLICAR ALTERAÇÕES|SUBSTITUIR|ENVIAR MÍDIA|UPLOAD|CADASTRAR|REGISTRAR)\b/.test(
    text
  );
}

interface DemoModeOverlayProps {
  active?: boolean;
  onSecondsChange?: (secondsLeft: number) => void;
}

export function DemoModeOverlay({ active, onSecondsChange }: DemoModeOverlayProps) {
  const isDemo = active !== undefined ? active : isDemoSessionUser();
  const [secondsLeft, setSecondsLeft] = useState<number>(DEMO_DURATION_SECONDS);
  const [showFiveMinPopup, setShowFiveMinPopup] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cronômetro de 5 minutos (sincronizado entre Painel de Controles e Balcão PDV)
  useEffect(() => {
    if (!isDemo) {
      setShowFiveMinPopup(false);
      setSecondsLeft(DEMO_DURATION_SECONDS);
      return;
    }

    let startedAt = Number(sessionStorage.getItem("adminDemoStartedAt") || "0");
    if (!startedAt || Number.isNaN(startedAt)) {
      startedAt = Date.now();
      sessionStorage.setItem("adminDemoStartedAt", String(startedAt));
    }

    const tick = () => {
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, DEMO_DURATION_SECONDS - elapsedSec);
      setSecondsLeft(remaining);
      if (onSecondsChange) onSecondsChange(remaining);

      if (remaining <= 0 && sessionStorage.getItem("adminDemoPopupDismissed") !== "true") {
        setShowFiveMinPopup(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [isDemo, onSecondsChange]);

  // Toast não-bloqueante ao tentar gravar/alterar dados em modo visualização
  useEffect(() => {
    let hideTimeout: number | null = null;
    const onBlockedAction = () => {
      setToastMessage(
        "Modo Visualização (Somente Leitura): para gravar ou alterar dados é necessário assinar os módulos."
      );
      if (hideTimeout) window.clearTimeout(hideTimeout);
      hideTimeout = window.setTimeout(() => setToastMessage(null), 4500);
    };

    window.addEventListener("adminDemoBlockedAction", onBlockedAction);
    return () => {
      window.removeEventListener("adminDemoBlockedAction", onBlockedAction);
      if (hideTimeout) window.clearTimeout(hideTimeout);
    };
  }, []);

  const handleDismissPopup = () => {
    sessionStorage.setItem("adminDemoPopupDismissed", "true");
    setShowFiveMinPopup(false);
  };

  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Olá Suporte! Estava visualizando o Painel de Controles e o Balcão PDV em modo demonstrativo e gostaria de contratar e liberar os módulos completos."
  )}`;

  return (
    <>
      {/* TOAST NÃO-BLOQUEANTE AO TENTAR GRAVAR OU ALTERAR DADOS */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[100055] bg-[#0A0A0A] border border-[#ff4d00] text-white px-5 py-3.5 shadow-[0_0_25px_rgba(255,77,0,0.35)] flex items-center gap-3 max-w-md rounded-lg">
          <i className="ph-fill ph-lock-simple text-[#ff4d00] text-xl shrink-0"></i>
          <div className="flex-1">
            <p className="font-barlow text-sm leading-snug">{toastMessage}</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-oswald uppercase tracking-widest text-[#25D366] hover:text-white transition-colors"
            >
              <i className="ph-fill ph-whatsapp-logo text-sm"></i>
              Contratar no WhatsApp do Suporte
            </a>
          </div>
          <button
            type="button"
            data-demo-allow="true"
            onClick={() => setToastMessage(null)}
            className="text-gray-400 hover:text-white p-1 shrink-0"
            aria-label="Fechar aviso"
          >
            <i className="ph ph-x text-base"></i>
          </button>
        </div>
      )}

      {/* CRONÔMETRO DISCRETO DE VISUALIZAÇÃO NO CANTO INFERIOR ESQUERDO */}
      {isDemo && (
        <div className="fixed bottom-4 left-4 z-[100050] bg-[#0A0A0A]/95 backdrop-blur-md border border-amber-500/50 text-amber-200 px-3.5 py-2 rounded-lg shadow-[0_0_20px_rgba(0,0,0,0.6)] flex items-center gap-2.5 text-xs font-oswald uppercase tracking-wider">
          <i className="ph-fill ph-clock text-amber-400 text-base shrink-0"></i>
          <span>
            {secondsLeft > 0
              ? `Visualização • ${formatDemoTime(secondsLeft)}`
              : "Visualização • Somente Leitura"}
          </span>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 bg-[#25D366] hover:bg-white text-black font-bold px-2.5 py-1 rounded text-[10px] tracking-widest transition-colors"
          >
            CONTRATAR
          </a>
        </div>
      )}

      {/* POP-UP DE CONTRATAÇÃO — EXIBIDO EXCLUSIVAMENTE APÓS 5 MINUTOS DE VISUALIZAÇÃO (DISPENSÁVEL) */}
      {isDemo && showFiveMinPopup && (
        <div className="fixed inset-0 z-[100060] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0A0A0A] border-2 border-[#ff4d00] p-8 text-center relative shadow-[0_0_50px_rgba(255,77,0,0.3)]">
            <button
              type="button"
              data-demo-allow="true"
              onClick={handleDismissPopup}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Fechar e continuar visualizando"
            >
              <i className="ph ph-x text-2xl"></i>
            </button>

            <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-[#ff4d00]/15 border border-[#ff4d00]/50 flex items-center justify-center">
              <i className="ph-fill ph-lock-key text-3xl text-[#ff4d00]"></i>
            </div>

            <span className="inline-block font-oswald text-[11px] uppercase tracking-[0.2em] text-[#ff4d00] border border-[#ff4d00]/40 bg-[#ff4d00]/10 px-3 py-1 mb-3">
              5 MINUTOS DE VISUALIZAÇÃO CONCLUÍDOS
            </span>

            <h2 className="font-oswald text-2xl md:text-3xl text-white uppercase tracking-wider mb-3">
              Libere os Módulos Completos
            </h2>

            <p className="font-barlow text-gray-300 text-base leading-relaxed mb-7">
              Você explorou o sistema por 5 minutos em modo de visualização. Fale com o nosso suporte no WhatsApp para contratar e liberar gravações e alterações — ou continue visualizando normalmente sem compromisso.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#25D366] hover:bg-white text-black font-oswald font-bold uppercase tracking-widest py-3.5 px-6 transition-colors flex items-center justify-center gap-2"
              >
                <i className="ph-fill ph-whatsapp-logo text-xl"></i>
                FALAR NO WHATSAPP DO SUPORTE
              </a>

              <button
                type="button"
                data-demo-allow="true"
                onClick={handleDismissPopup}
                className="border border-white/25 hover:border-white text-gray-200 hover:text-white font-oswald uppercase tracking-widest py-3.5 px-5 text-sm transition-colors cursor-pointer"
              >
                CONTINUAR VISUALIZANDO
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
