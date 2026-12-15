import React, { useState } from 'react';
import { Menu, Search, ShieldAlert, User, X } from 'lucide-react';
import { OreraLogo } from './OreraLogo';
import type { SessionData } from '../types/orera';

export type PublicPage =
  | 'home'
  | 'about'
  | 'projects'
  | 'news'
  | 'events'
  | 'gallery'
  | 'education'
  | 'partners'
  | 'contact';

export type WorkspaceArea = 'public' | 'member' | 'partner' | 'admin';

interface HeaderProps {
  activeArea: WorkspaceArea;
  activePublicPage: PublicPage;
  session: SessionData | null;
  onNavigatePublic: (page: PublicPage) => void;
  onSelectArea: (area: WorkspaceArea) => void;
  onOpenSOS: () => void;
  onOpenAuth: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: Array<{ id: PublicPage; label: string }> = [
  { id: 'home', label: 'Página Inicial' },
  { id: 'about', label: 'Sobre Nós' },
  { id: 'projects', label: 'Projectos' },
  { id: 'news', label: 'Notícias' },
  { id: 'events', label: 'Eventos' },
  { id: 'gallery', label: 'Galeria' },
  { id: 'education', label: 'Formação' },
  { id: 'partners', label: 'Parceiros' },
  { id: 'contact', label: 'Contactos' },
];

export const Header: React.FC<HeaderProps> = ({
  activeArea,
  activePublicPage,
  session,
  onNavigatePublic,
  onSelectArea,
  onOpenSOS,
  onOpenAuth,
  onOpenSearch,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handlePublicClick = (page: PublicPage) => {
    onSelectArea('public');
    onNavigatePublic(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReservedClick = () => {
    setMobileMenuOpen(false);
    if (!session) {
      onOpenAuth();
      return;
    }
    const role = session.user.role;
    if (['administrador', 'superadministrador', 'coordenador', 'editor'].includes(role)) {
      onSelectArea('admin');
    } else if (role === 'parceiro') {
      onSelectArea('partner');
    } else {
      onSelectArea('member');
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-white/98 backdrop-blur-md shadow-[0_4px_24px_-10px_rgba(76,29,149,0.22)] no-print">
      <div className="mx-auto flex h-[76px] max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Official ORERA Logo + Association Wordmark */}
        <button
          type="button"
          onClick={() => handlePublicClick('home')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] rounded-xl shrink-0"
          aria-label="Página inicial da ORERA"
        >
          <OreraLogo variant="header" />
          <div className="hidden sm:flex flex-col leading-none">
            <span className="text-[10px] font-semibold tracking-wide uppercase text-[#4C1D95]">
              Associação Rede de
            </span>
            <span className="mt-0.5 text-base font-extrabold tracking-tight text-[#3B0764]">
              RAPARIGAS
            </span>
            <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#4C1D95]">
              EM ACÇÃO
            </span>
          </div>
        </button>

        {/* Center: Exact Reference Horizontal Navigation */}
        <nav
          className="hidden xl:flex items-center gap-5"
          aria-label="Navegação principal"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeArea === 'public' && activePublicPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePublicClick(item.id)}
                className={`relative py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#4C1D95]'
                    : 'text-[#3B1976]/85 hover:text-[#4C1D95]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-[2.5px] rounded-full bg-[#5B21B6]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Search + Red SOS Pill + Purple Member Area Pill + Mobile Drawer */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 bg-white text-[#4C1D95] hover:bg-purple-50 transition-colors shrink-0"
            aria-label="Pesquisar na plataforma"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenSOS}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#DC2626] to-[#B91C1C] px-3.5 sm:px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#B91C1C] hover:to-[#991B1B] transition-all whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Pedir Socorro</span>
          </button>

          <button
            type="button"
            onClick={handleReservedClick}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#4C1D95] hover:to-[#3B0764] transition-all whitespace-nowrap shrink-0"
          >
            <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{session ? 'Minha Área' : 'Área de Membros'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex xl:hidden items-center justify-center rounded-full border border-purple-200 p-2 text-[#4C1D95] hover:bg-purple-50 min-h-[38px] min-w-[38px]"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Subtle Curved Decorative Header Edge (Matches Reference Image) */}
      <div
        className="pointer-events-none absolute -bottom-3 left-0 right-0 h-3 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 24"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M0,0 L1440,0 L1440,4 C1100,20 750,8 420,16 C220,21 90,23 0,8 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      {/* Tablet / Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-purple-100 bg-white px-4 py-4 shadow-xl">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePublicClick(item.id)}
                className={`rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                  activeArea === 'public' && activePublicPage === item.id
                    ? 'bg-purple-50 text-[#4C1D95] border border-purple-200'
                    : 'text-[#2E1065] hover:bg-purple-50/60'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 border-t border-purple-100 pt-3 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleReservedClick}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              {session ? `Minha Área (${session.user.displayName})` : 'Área de Membros'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSearch();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-purple-200 px-4 py-2.5 text-sm font-semibold text-[#4C1D95]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Pesquisar
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
