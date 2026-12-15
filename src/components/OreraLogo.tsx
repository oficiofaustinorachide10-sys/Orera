import React from 'react';
import { resolveAssetUrl } from '../lib/assets';

interface OreraLogoProps {
  variant?: 'header' | 'footer' | 'full';
  className?: string;
}

const OFFICIAL_LOGO_SRC = resolveAssetUrl('assets/aistudio/IMG-20261215-WA0013_43ee35cc.jpg');

export const OreraLogo: React.FC<OreraLogoProps> = ({ variant = 'header', className = '' }) => {
  if (variant === 'header') {
    return (
      <div
        className={`relative h-11 w-[132px] sm:h-12 sm:w-[152px] shrink-0 overflow-hidden rounded-lg border border-stone-200/80 bg-white ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="Associação Rede de Raparigas em Acção — ORERA"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.06] object-cover object-center"
        />
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div
        className={`relative aspect-[16/9] w-64 sm:w-72 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.04] object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[16/9] w-full max-w-md overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm ${className}`}
    >
      <img
        src={OFFICIAL_LOGO_SRC}
        alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
        referrerPolicy="no-referrer"
        className="h-full w-full scale-[1.03] object-cover object-center"
      />
    </div>
  );
};
