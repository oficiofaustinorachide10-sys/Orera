import React from 'react';
import { resolveAssetUrl } from '../lib/assets';

interface OreraLogoProps {
  variant?: 'header' | 'card' | 'footer' | 'full';
  className?: string;
}

const EMBLEM_LOGO_SRC = resolveAssetUrl('assets/aistudio/orera-emblem.png');
const FULL_CARD_LOGO_SRC = resolveAssetUrl('assets/aistudio/orera-logo-full.png');

export const OreraLogo: React.FC<OreraLogoProps> = ({ variant = 'header', className = '' }) => {
  if (variant === 'header') {
    return (
      <img
        src={EMBLEM_LOGO_SRC}
        alt="Logótipo Oficial ORERA — Associação Rede de Raparigas em Acção"
        referrerPolicy="no-referrer"
        className={`h-[68px] w-[70px] sm:h-[76px] sm:w-[78px] shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  if (variant === 'card') {
    return (
      <img
        src={EMBLEM_LOGO_SRC}
        alt="ORERA"
        referrerPolicy="no-referrer"
        className={`h-12 w-12 shrink-0 object-contain select-none ${className}`}
      />
    );
  }

  if (variant === 'footer') {
    return (
      <div
        className={`relative aspect-[720/476] w-64 sm:w-72 overflow-hidden rounded-2xl bg-white shadow-sm ${className}`}
      >
        <img
          src={FULL_CARD_LOGO_SRC}
          alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[720/476] w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-sm ${className}`}
    >
      <img
        src={FULL_CARD_LOGO_SRC}
        alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
        referrerPolicy="no-referrer"
        className="h-full w-full object-contain"
      />
    </div>
  );
};
