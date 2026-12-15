import React from 'react';
import { Mail, MapPin, Phone, ShieldAlert } from 'lucide-react';
import { OreraLogo } from './OreraLogo';
import { PWAInstallButton } from './PWAInstallButton';
import type { OrganizationSettings } from '../types/orera';
import type { PublicPage } from './Header';

interface FooterProps {
  settings: OrganizationSettings | null;
  onNavigatePublic: (page: PublicPage) => void;
  onOpenSOS: () => void;
  onOpenAuth: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigatePublic,
  onOpenSOS,
  onOpenAuth,
}) => {
  const email = settings?.email || 'associacaoorera.org@gmail.com';
  const phone = settings?.phone || 'A confirmar pela administração';
  const address = settings?.address || 'A confirmar pela administração';
  const footerNote =
    settings?.footerNote ||
    'Associação Rede de Raparigas em Acção (ORERA). Proteção, dignidade e liderança comunitária.';

  const go = (page: PublicPage) => {
    onNavigatePublic(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative overflow-hidden border-t border-purple-100 bg-white text-stone-700 no-print">
      {/* Subtle Top Purple Curved Wave Accent */}
      <div className="h-2 w-full bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#4C1D95]" />

      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Official Logo */}
          <div className="space-y-4 lg:col-span-1">
            <OreraLogo variant="footer" className="w-full max-w-[240px]" />
            <p className="text-xs leading-relaxed text-stone-600">{footerNote}</p>
            <div className="pt-1">
              <PWAInstallButton variant="light" />
            </div>
          </div>

          {/* Portal Institucional */}
          <div>
            <h3 className="font-serif text-base font-bold text-[#2E1065]">Portal Institucional</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => go('about')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Sobre Nós e Missão
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('projects')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Projectos e Resultados
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('news')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Notícias e Comunicados
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('events')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Calendário de Eventos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('gallery')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Galeria Multimédia
                </button>
              </li>
            </ul>
          </div>

          {/* Participação e Apoio */}
          <div>
            <h3 className="font-serif text-base font-bold text-[#2E1065]">Participação e Apoio</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={onOpenSOS}
                  className="inline-flex items-center gap-1.5 font-semibold text-red-700 hover:text-red-800 transition-colors"
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  Pedido de Socorro (Sem Registo)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Área de Membros e Cartão Digital
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('partners')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Parceiros Institucionais
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('contact')}
                  className="hover:text-[#5B21B6] transition-colors"
                >
                  Contactos e Documentos Públicos
                </button>
              </li>
            </ul>
          </div>

          {/* Contactos */}
          <div>
            <h3 className="font-serif text-base font-bold text-[#2E1065]">
              Contactos Institucionais
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-stone-600">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" aria-hidden="true" />
                <a href={`mailto:${email}`} className="break-all hover:text-[#5B21B6]">
                  {email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" aria-hidden="true" />
                <span>{phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" aria-hidden="true" />
                <span>{address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-purple-100 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Associação Rede de Raparigas em Acção (ORERA). Todos os
            direitos reservados.
          </p>
          <p>Proteção de dados, sigilo em denúncias e salvaguarda de menores.</p>
        </div>
      </div>
    </footer>
  );
};
