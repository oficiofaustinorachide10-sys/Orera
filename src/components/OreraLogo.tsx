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
        className={`relative h-12 w-[78px] sm:h-14 sm:w-[92px] shrink-0 overflow-hidden rounded-xl border border-purple-100 bg-white shadow-xs ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="Associação Rede de Raparigas em Acção — ORERA"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.03] object-cover object-center"
        />
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div
        className={`relative aspect-[3/2] w-60 sm:w-64 overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm ${className}`}
      >
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.02] object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/2] w-full max-w-md overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm ${className}`}
    >
      <img
        src={OFFICIAL_LOGO_SRC}
        alt="Logótipo Oficial — Associação Rede de Raparigas em Acção (ORERA)"
        referrerPolicy="no-referrer"
        className="h-full w-full scale-[1.02] object-cover object-center"
      />
    </div>
  );
};
