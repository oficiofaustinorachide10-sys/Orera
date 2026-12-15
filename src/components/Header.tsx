import React, { useState } from 'react';
import { Menu, ShieldAlert, X } from 'lucide-react';
import { OreraLogo } from './OreraLogo';
import type { SessionData } from '../types/orera';

export type PublicPage =
  | 'home'
  | 'about'
  | 'projects'
  | 'news'
  | 'events'
  | 'gallery'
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
}

export const Header: React.FC<HeaderProps> = ({
  activeArea,
  activePublicPage,
  session,
  onNavigatePublic,
  onSelectArea,
  onOpenSOS,
  onOpenAuth,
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

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      isActive
        ? 'border-[#4C1D95] text-[#4C1D95]'
        : 'border-transparent text-stone-700 hover:text-stone-950 hover:border-stone-300'
    }`;

  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Official ORERA Logo */}
        <button
          type="button"
          onClick={() => handlePublicClick('home')}
          className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C1D95] rounded-lg"
          aria-label="Página inicial da ORERA"
        >
          <OreraLogo variant="header" />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Navegação principal">
          <button
            type="button"
            onClick={() => handlePublicClick('home')}
            className={navLinkClass(activeArea === 'public' && activePublicPage === 'home')}
          >
            Início
          </button>
          <button
            type="button"
            onClick={() => handlePublicClick('about')}
            className={navLinkClass(activeArea === 'public' && activePublicPage === 'about')}
          >
            Sobre Nós
          </button>
          <button
            type="button"
            onClick={() => handlePublicClick('projects')}
            className={navLinkClass(activeArea === 'public' && activePublicPage === 'projects')}
          >
            Projectos
          </button>
          <button
            type="button"
            onClick={() => handlePublicClick('news')}
            className={navLinkClass(
              activeArea === 'public' &&
                (activePublicPage === 'news' || activePublicPage === 'events'),
            )}
          >
            Notícias
          </button>
          <button
            type="button"
            onClick={handleReservedClick}
            className={navLinkClass(activeArea !== 'public')}
          >
            {session ? 'Minha Área' : 'Área Reservada'}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action CTA + Mobile Drawer Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSOS}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pedir Socorro</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-100 min-h-[40px] min-w-[40px]"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'home', label: 'Início' },
                { id: 'about', label: 'Sobre Nós' },
                { id: 'projects', label: 'Projectos' },
                { id: 'news', label: 'Notícias' },
                { id: 'events', label: 'Eventos' },
                { id: 'gallery', label: 'Galeria' },
                { id: 'partners', label: 'Parceiros' },
                { id: 'contact', label: 'Contactos' },
              ] as Array<{ id: PublicPage; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePublicClick(item.id)}
                className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  activeArea === 'public' && activePublicPage === item.id
                    ? 'bg-purple-50 text-[#4C1D95]'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 border-t border-stone-200 pt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleReservedClick}
              className="w-full rounded-lg bg-[#4C1D95] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] transition-colors"
            >
              {session ? `Aceder à Minha Área (${session.user.displayName})` : 'Entrar / Área Reservada'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
