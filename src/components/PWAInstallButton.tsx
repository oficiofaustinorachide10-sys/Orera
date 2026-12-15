import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'light' | 'dark' }> = ({
  variant = 'light',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 rounded-lg border border-stone-700 bg-stone-800 px-4 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700 transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClasses}>
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Instalar Aplicação (PWA)
      </button>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setShowGuide(true)} className={buttonClasses}>
        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
        {isIOS ? 'Instalar no iPhone / iPad' : 'Instalar no Telemóvel'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-semibold text-stone-900">
                Instalar Plataforma ORERA
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                aria-label="Fechar instruções"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              {isIOS ? (
                <>
                  1. Toque no botão <strong>Partilhar</strong> na barra do Safari.
                  <br />
                  2. Selecione <strong>Adicionar ao Ecrã Principal</strong> para acesso rápido ao
                  canal de socorro e área de membros.
                </>
              ) : (
                <>
                  Abra o menu do seu navegador (Chrome ou Edge) e escolha{' '}
                  <strong>Instalar aplicação</strong> ou{' '}
                  <strong>Adicionar ao ecrã inicial</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#4C1D95] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3B0764] transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
