import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  Globe,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Search,
  Share2,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { OreraLogo } from './OreraLogo';
import { SafeImage } from './SafeImage';
import type { PublicPage } from './Header';
import type {
  EventItem,
  NewsItem,
  ProjectItem,
  PublicBootstrapData,
  SessionData,
} from '../types/orera';

interface PublicPortalProps {
  data: PublicBootstrapData;
  activePage: PublicPage;
  session: SessionData | null;
  onNavigate: (page: PublicPage) => void;
  onOpenSOS: () => void;
  onOpenAuth: () => void;
  onRefreshPublic: () => Promise<void>;
}

export const PublicPortal: React.FC<PublicPortalProps> = ({
  data,
  activePage,
  session,
  onNavigate,
  onOpenSOS,
  onOpenAuth,
  onRefreshPublic,
}) => {
  const settings = data.settings;

  // Project filters
  const [projectCat, setProjectCat] = useState('Todos');
  const [projectStatus, setProjectStatus] = useState('Todos');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  // News filters & reader
  const [newsSearch, setNewsSearch] = useState('');
  const [newsCategory, setNewsCategory] = useState('Todas');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [copiedArticleId, setCopiedArticleId] = useState<number | null>(null);

  // Event registration modal
  const [registeringEvent, setRegisteringEvent] = useState<EventItem | null>(null);
  const [regName, setRegName] = useState(session?.user.displayName ?? '');
  const [regEmail, setRegEmail] = useState(session?.user.email ?? '');
  const [regPhone, setRegPhone] = useState(session?.user.phone ?? '');
  const [regStatus, setRegStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  // Gallery filter
  const [galleryCategory, setGalleryCategory] = useState('Todas');

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactFeedback, setContactFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  const projectCategories = useMemo(() => {
    const set = new Set(data.projects.map((p) => p.category));
    return ['Todos', ...Array.from(set)];
  }, [data.projects]);

  const filteredProjects = useMemo(() => {
    return data.projects.filter((p) => {
      const catMatch = projectCat === 'Todos' || p.category === projectCat;
      const statusMatch = projectStatus === 'Todos' || p.status === projectStatus;
      return catMatch && statusMatch;
    });
  }, [data.projects, projectCat, projectStatus]);

  const newsCategories = useMemo(() => {
    const set = new Set(data.news.map((n) => n.category));
    return ['Todas', ...Array.from(set)];
  }, [data.news]);

  const filteredNews = useMemo(() => {
    const q = newsSearch.trim().toLowerCase();
    return data.news.filter((n) => {
      const catOk = newsCategory === 'Todas' || n.category === newsCategory;
      const textOk =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        n.authorName.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [data.news, newsCategory, newsSearch]);

  const galleryCategories = useMemo(() => {
    const set = new Set(data.gallery.map((g) => g.category));
    return ['Todas', ...Array.from(set)];
  }, [data.gallery]);

  const filteredGallery = useMemo(() => {
    return data.gallery.filter(
      (g) => galleryCategory === 'Todas' || g.category === galleryCategory,
    );
  }, [data.gallery, galleryCategory]);

  const handleEventRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registeringEvent) return;
    setRegLoading(true);
    setRegStatus(null);
    try {
      const res = await fetch(`/api/events/${registeringEvent.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantName: regName,
          participantEmail: regEmail,
          participantPhone: regPhone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRegStatus({ ok: false, text: json.error || 'Não foi possível concluir a inscrição.' });
      } else {
        setRegStatus({ ok: true, text: json.message });
        await onRefreshPublic();
      }
    } catch {
      setRegStatus({ ok: false, text: 'Erro de comunicação ao inscrever-se.' });
    } finally {
      setRegLoading(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactLoading(true);
    setContactFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setContactFeedback({ ok: false, text: json.error || 'Erro ao enviar mensagem.' });
      } else {
        setContactFeedback({ ok: true, text: json.message });
        setContactName('');
        setContactEmail('');
        setContactPhone('');
        setContactSubject('');
        setContactMessage('');
      }
    } catch {
      setContactFeedback({ ok: false, text: 'Falha de ligação ao servidor.' });
    } finally {
      setContactLoading(false);
    }
  };

  const handleShareArticle = async (article: NewsItem) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#noticia-${article.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedArticleId(article.id);
        setTimeout(() => setCopiedArticleId(null), 2500);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const subNavTabs: Array<{ id: PublicPage; label: string }> = [
    { id: 'home', label: 'Página Inicial' },
    { id: 'about', label: 'Sobre Nós' },
    { id: 'projects', label: 'Projectos' },
    { id: 'news', label: 'Notícias' },
    { id: 'events', label: 'Eventos' },
    { id: 'gallery', label: 'Galeria' },
    { id: 'partners', label: 'Parceiros' },
    { id: 'contact', label: 'Contactos' },
  ];

  return (
    <div className="pt-16">
      {/* Clean Editorial Section Bar */}
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
          {subNavTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onNavigate(t.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activePage === t.id
                  ? 'bg-[#4C1D95] text-white'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* HOME PAGE                                                             */}
      {/* ===================================================================== */}
      {activePage === 'home' && (
        <div>
          {/* Institutional Hero Split */}
          <section className="border-b border-stone-200 bg-[#FBF9F5]">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="flex flex-col justify-center lg:col-span-6">
                  <p className="text-xs font-semibold tracking-wider uppercase text-[#4C1D95]">
                    Associação Rede de Raparigas em Acção · ORERA
                  </p>
                  <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl lg:text-5xl leading-[1.12]">
                    Proteção imediata, voz ativa e liderança para cada rapariga.
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-700">
                    {settings?.tagline ||
                      'Ecossistema institucional dedicado à prevenção e resposta rápida contra a violência, educação, mobilização comunitária e defesa dos direitos das raparigas.'}
                  </p>

                  {/* Primary Action Focus: SOS Emergency + Secondary Institutional Path */}
                  <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenSOS}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                      Pedir Socorro Agora (Sem Registo)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3.5 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      Aderir como Membro ou Parceiro
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-stone-500">
                    Em situação de violência ou risco? Clique em Pedir Socorro, conte o que está a
                    acontecer e deixe o seu número de telemóvel. A equipa entra em contacto consigo.
                  </p>
                </div>

                <div className="lg:col-span-6">
                  <div className="h-full min-h-[280px] sm:min-h-[360px] overflow-hidden rounded-2xl border border-stone-200 bg-white">
                    <SafeImage
                      src="/src/assets/images/hero_orera_community_1797338954566.jpg"
                      alt="Raparigas e jovens mulheres reunidas em acção comunitária pela ORERA"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Operational / Institutional Summary Strip */}
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-stone-200 pt-8 sm:grid-cols-4">
                <div>
                  <p className="font-mono text-2xl font-bold text-stone-950 tabular-nums">
                    {data.projects.length}
                  </p>
                  <p className="mt-1 text-xs font-medium text-stone-600">
                    Projectos Registados
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-stone-950 tabular-nums">
                    {data.events.length}
                  </p>
                  <p className="mt-1 text-xs font-medium text-stone-600">
                    Eventos Comunitários
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-stone-950 tabular-nums">
                    {data.partners.length}
                  </p>
                  <p className="mt-1 text-xs font-medium text-stone-600">
                    Parceiros Aprovados
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">24h</p>
                  <p className="mt-1 text-xs font-medium text-stone-600">
                    Canal SOS Confidencial
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Announcements Strip if available */}
          {data.announcements.length > 0 && (
            <section className="border-b border-stone-200 bg-white">
              <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 text-stone-800">
                    <span className="font-semibold text-[#4C1D95]">Comunicado:</span>
                    <span>{data.announcements[0].title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSOS}
                    className="text-xs font-semibold text-red-700 hover:underline text-left whitespace-nowrap shrink-0"
                  >
                    Abrir Canal de Socorro →
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Mission, Vision, Values */}
          <section className="border-b border-stone-200 bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-semibold text-stone-950 sm:text-3xl">
                  Identidade e Propósito Institucional
                </h2>
                <p className="mt-3 text-base leading-relaxed text-stone-600">
                  {settings?.whoWeAre}
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-[#FBF9F5] p-6">
                  <h3 className="text-lg font-semibold text-stone-950">Missão</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-700">
                    {settings?.mission}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-[#FBF9F5] p-6">
                  <h3 className="text-lg font-semibold text-stone-950">Visão</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-700">
                    {settings?.vision}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-[#FBF9F5] p-6">
                  <h3 className="text-lg font-semibold text-stone-950">Valores</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-700">
                    {settings?.valuesText}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Intervention Areas */}
          <section className="border-b border-stone-200 bg-[#FBF9F5] py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold text-stone-950 sm:text-3xl">
                    Áreas de Intervenção
                  </h2>
                  <p className="mt-2 text-sm text-stone-600">
                    Pilares de atuação comunitária, educativa e de proteção social da ORERA.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-sm font-semibold text-[#4C1D95] hover:underline whitespace-nowrap shrink-0"
                >
                  Ver estrutura completa →
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    num: '01',
                    title: 'Proteção Contra Violência',
                    desc: 'Escuta confidencial, pedidos de socorro sem barreiras de registo e encaminhamento rápido para segurança e apoio jurídico.',
                  },
                  {
                    num: '02',
                    title: 'Educação e Mentoria',
                    desc: 'Acompanhamento escolar, literacia digital e prevenção do abandono escolar e casamentos prematuros.',
                  },
                  {
                    num: '03',
                    title: 'Liderança e Participação',
                    desc: 'Mobilização de raparigas, voluntárias e coordenadoras para atuação cívica e defesa de direitos nas comunidades.',
                  },
                  {
                    num: '04',
                    title: 'Redes e Parcerias',
                    desc: 'Articulação transparente com instituições públicas, organizações locais e parceiros internacionais.',
                  },
                ].map((area) => (
                  <div
                    key={area.num}
                    className="rounded-xl border border-stone-200 bg-white p-6 flex flex-col justify-between"
                  >
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#4C1D95]">
                        {area.num}
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-stone-950">{area.title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-stone-600">{area.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Featured Projects & Recent Activities */}
          <section className="border-b border-stone-200 bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold text-stone-950 sm:text-3xl">
                    Projectos em Destaque
                  </h2>
                  <p className="mt-2 text-sm text-stone-600">
                    Iniciativas registadas na plataforma (itens demonstrativos assinalados para
                    validação e edição administrativa).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="text-sm font-semibold text-[#4C1D95] hover:underline whitespace-nowrap shrink-0"
                >
                  Ver todos os projectos →
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {data.projects.slice(0, 3).map((proj) => (
                  <article
                    key={proj.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#FBF9F5]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                      <SafeImage
                        src={proj.imageUrl}
                        alt={proj.title}
                        fallbackTitle={proj.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-xs text-stone-500">
                          {proj.category} · {proj.status}
                          {proj.isDemo ? ' · Demonstração' : ''}
                        </p>
                        <h3 className="mt-2 text-lg font-semibold text-stone-950 leading-snug">
                          {proj.title}
                        </h3>
                        <p className="mt-2 text-sm text-stone-600 line-clamp-3">
                          {proj.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProject(proj)}
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95] hover:underline"
                      >
                        Consultar detalhes e resultados
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Recent Activities */}
              {data.activities.length > 0 && (
                <div className="mt-12 border-t border-stone-200 pt-10">
                  <h3 className="text-lg font-semibold text-stone-950">Actividades Recentes</h3>
                  <div className="mt-4 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
                    {data.activities.slice(0, 4).map((act) => (
                      <div
                        key={act.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-stone-900">{act.title}</p>
                          <p className="text-xs text-stone-600 mt-0.5">{act.description}</p>
                        </div>
                        <div className="text-xs text-stone-500 whitespace-nowrap shrink-0 tabular-nums">
                          {act.activityDate} · {act.location} · {act.participantsCount} participantes
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Recent News & Approved Partners */}
          <section className="border-b border-stone-200 bg-[#FBF9F5] py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                {/* Recent News */}
                <div className="lg:col-span-7">
                  <div className="flex items-end justify-between gap-4">
                    <h2 className="text-2xl font-semibold text-stone-950">Notícias Recentes</h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('news')}
                      className="text-xs font-semibold text-[#4C1D95] hover:underline"
                    >
                      Arquivo de notícias →
                    </button>
                  </div>
                  <div className="mt-6 space-y-5">
                    {data.news.slice(0, 3).map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col sm:flex-row gap-4 rounded-xl border border-stone-200 bg-white p-4"
                      >
                        <div className="sm:w-40 aspect-[4/3] shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          <SafeImage
                            src={item.coverImage}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col justify-between">
                          <div>
                            <p className="text-xs text-stone-500">
                              {item.category} · {item.publishedAt}
                              {item.isDemo ? ' · Demonstração' : ''}
                            </p>
                            <h3 className="mt-1 text-base font-semibold text-stone-950">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-sm text-stone-600 line-clamp-2">
                              {item.excerpt}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedArticle(item)}
                            className="mt-3 self-start text-xs font-semibold text-[#4C1D95] hover:underline"
                          >
                            Ler artigo completo →
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Partners + Membership Invitation */}
                <div className="lg:col-span-5 space-y-8">
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-stone-950">Parceiros Aprovados</h2>
                      <button
                        type="button"
                        onClick={() => onNavigate('partners')}
                        className="text-xs font-semibold text-[#4C1D95] hover:underline"
                      >
                        Ver todos
                      </button>
                    </div>
                    <div className="mt-4 divide-y divide-stone-200">
                      {data.partners.length === 0 ? (
                        <p className="py-4 text-sm text-stone-500">
                          Nenhum parceiro aprovado publicado de momento.
                        </p>
                      ) : (
                        data.partners.slice(0, 4).map((partner) => (
                          <div key={partner.id} className="py-3.5">
                            <p className="text-sm font-semibold text-stone-900">
                              {partner.organizationName}
                            </p>
                            <p className="text-xs text-stone-500">{partner.sector}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Membership Invitation Box */}
                  <div className="rounded-xl border border-purple-200 bg-purple-950 p-6 text-white">
                    <h3 className="text-xl font-semibold">Faça Parte da Rede ORERA</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-purple-100">
                      Junte-se como membro, voluntária ou organização parceira. Após aprovação,
                      recebe cartão digital verificável, acesso a documentos internos e participa
                      nas actividades comunitárias.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-purple-950 hover:bg-purple-50 transition-colors"
                      >
                        Solicitar Adesão
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('contact')}
                        className="rounded-lg border border-purple-400/50 px-4 py-2.5 text-xs font-semibold text-white hover:bg-purple-900 transition-colors"
                      >
                        Falar Connosco
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Quick Contact Section */}
          <section className="bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-4">
                  <h2 className="text-2xl font-semibold text-stone-950">Contacto Rápido</h2>
                  <p className="text-sm leading-relaxed text-stone-600">
                    Para parcerias institucionais, imprensa, voluntariado ou informações gerais,
                    envie-nos uma mensagem ou utilize o correio oficial da associação.
                  </p>
                  <div className="pt-2 space-y-2.5 text-sm text-stone-700">
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                      <span>{settings?.email || 'associacaoorera.org@gmail.com'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                      <span>{settings?.phone}</span>
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleContactSubmit}
                  className="lg:col-span-7 rounded-xl border border-stone-200 bg-[#FBF9F5] p-6 space-y-4"
                >
                  {contactFeedback && (
                    <div
                      className={`rounded-lg border px-4 py-2.5 text-sm ${
                        contactFeedback.ok
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      {contactFeedback.text}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Nome completo *"
                      className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Correio electrónico *"
                      className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Telefone (opcional)"
                      className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Assunto *"
                      className="rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Escreva a sua mensagem... *"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={contactLoading}
                    className="rounded-lg bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] disabled:opacity-60"
                  >
                    {contactLoading ? 'A enviar...' : 'Enviar Mensagem'}
                  </button>
                </form>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ABOUT PAGE                                                            */}
      {/* ===================================================================== */}
      {activePage === 'about' && (
        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
          <div className="border-b border-stone-200 pb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4C1D95]">
                Sobre a Associação
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-stone-950 sm:text-4xl">
                {settings?.name || 'Associação Rede de Raparigas em Acção'}
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-600">
                {settings?.whoWeAre}
              </p>
            </div>
            <OreraLogo variant="full" className="w-full max-w-[260px] shrink-0" />
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold text-stone-950">História</h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line">
                {settings?.history}
              </p>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-stone-950">Objectivos Estratégicos</h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line">
                {settings?.objectives}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-lg font-semibold text-stone-950">Missão</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.mission}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-lg font-semibold text-stone-950">Visão</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.vision}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-lg font-semibold text-stone-950">Valores</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.valuesText}</p>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="text-xl font-semibold text-stone-950">Estrutura Organizacional</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-700">{settings?.orgStructure}</p>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-stone-950">Equipa de Liderança</h2>
            <p className="mt-1 text-xs text-stone-500">
              Conteúdo institucional editável no painel administrativo.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {(settings?.leadershipJson ?? []).map((leader, idx) => (
                <div key={idx} className="rounded-xl border border-stone-200 bg-white p-5">
                  <p className="text-xs font-semibold text-[#4C1D95]">{leader.role}</p>
                  <h3 className="mt-1 text-base font-semibold text-stone-950">{leader.name}</h3>
                  <p className="mt-2 text-sm text-stone-600">{leader.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* PROJECTS PAGE                                                         */}
      {/* ===================================================================== */}
      {activePage === 'projects' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-stone-200 pb-6">
            <h1 className="text-3xl font-semibold text-stone-950">Projectos e Programas</h1>
            <p className="mt-2 text-sm text-stone-600">
              Filtre por área de intervenção e estado de execução.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {projectCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProjectCat(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      projectCat === cat
                        ? 'bg-[#4C1D95] text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Todos', 'Planeado', 'Em execução', 'Suspenso', 'Concluído'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProjectStatus(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      projectStatus === st
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="mt-10 rounded-xl border border-stone-200 bg-white p-10 text-center">
              <p className="text-sm text-stone-600">
                Nenhum projecto encontrado para os filtros selecionados.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((proj) => (
                <article
                  key={proj.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                    <SafeImage
                      src={proj.imageUrl}
                      alt={proj.title}
                      fallbackTitle={proj.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-stone-500">
                        {proj.category} · {proj.status} · {proj.location}
                      </p>
                      <h2 className="mt-2 text-lg font-semibold text-stone-950">{proj.title}</h2>
                      <p className="mt-2 text-sm text-stone-600 line-clamp-3">
                        {proj.description}
                      </p>
                      <div className="mt-3 text-xs text-stone-500 tabular-nums">
                        Início: {proj.startDate}
                        {proj.endDate ? ` · Conclusão: ${proj.endDate}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(proj)}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95] hover:underline"
                    >
                      Ver objectivos e resultados →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* NEWS PAGE                                                             */}
      {/* ===================================================================== */}
      {activePage === 'news' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-stone-200 pb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-stone-950">Notícias e Publicações</h1>
              <p className="mt-2 text-sm text-stone-600">
                Acompanhe comunicados, reportagens e atualizações da rede.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={newsSearch}
                  onChange={(e) => setNewsSearch(e.target.value)}
                  placeholder="Pesquisar notícias..."
                  className="w-full sm:w-64 rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {newsCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewsCategory(c)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium ${
                      newsCategory === c
                        ? 'bg-[#4C1D95] text-white'
                        : 'border border-stone-200 bg-white text-stone-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredNews.length === 0 ? (
            <div className="mt-10 rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-600">
              Nenhuma notícia encontrada para a pesquisa atual.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
                    <SafeImage
                      src={item.coverImage}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs text-stone-500">
                        {item.category} · {item.publishedAt} · Por {item.authorName}
                      </p>
                      <h2 className="mt-2 text-xl font-semibold text-stone-950">{item.title}</h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
                        {item.excerpt}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(item)}
                        className="text-xs font-semibold text-[#4C1D95] hover:underline"
                      >
                        Ler artigo completo →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareArticle(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {copiedArticleId === item.id ? 'Ligação copiada' : 'Partilhar'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* EVENTS PAGE                                                           */}
      {/* ===================================================================== */}
      {activePage === 'events' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-stone-200 pb-6">
            <h1 className="text-3xl font-semibold text-stone-950">Calendário de Eventos</h1>
            <p className="mt-2 text-sm text-stone-600">
              Encontros comunitários, seminários e sessões abertas com inscrição online.
            </p>
          </div>

          {data.events.length === 0 ? (
            <div className="mt-10 rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-600">
              Não existem eventos agendados de momento.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {data.events.map((ev) => {
                const countRegs = ev.registeredCount ?? 0;
                const isFull =
                  ev.maxParticipants !== null && countRegs >= ev.maxParticipants;
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6"
                  >
                    <div>
                      <p className="text-xs text-stone-500">
                        {ev.category} · Estado: {ev.status}
                        {ev.isDemo ? ' · Demonstração' : ''}
                      </p>
                      <h2 className="mt-2 text-xl font-semibold text-stone-950">{ev.title}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-stone-600">
                        {ev.description}
                      </p>
                      <div className="mt-4 space-y-1.5 text-xs text-stone-700 tabular-nums">
                        <p className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                          <span>
                            {ev.eventDate} às {ev.eventTime}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                          <span>{ev.location}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                          <span>
                            Inscritas: {countRegs}
                            {ev.maxParticipants ? ` / ${ev.maxParticipants} vagas` : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-stone-100">
                      <button
                        type="button"
                        disabled={ev.status === 'Cancelado' || isFull}
                        onClick={() => {
                          setRegisteringEvent(ev);
                          setRegStatus(null);
                          setRegName(session?.user.displayName ?? '');
                          setRegEmail(session?.user.email ?? '');
                        }}
                        className="rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764] disabled:bg-stone-300 disabled:text-stone-600"
                      >
                        {ev.status === 'Cancelado'
                          ? 'Evento Cancelado'
                          : isFull
                            ? 'Lotação Esgotada'
                            : 'Inscrever-me Online'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* GALLERY PAGE                                                          */}
      {/* ===================================================================== */}
      {activePage === 'gallery' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-stone-200 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-stone-950">Galeria Multimédia</h1>
              <p className="mt-2 text-sm text-stone-600">
                Registos fotográficos publicados exclusivamente com consentimento verificado.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {galleryCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setGalleryCategory(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    galleryCategory === c
                      ? 'bg-[#4C1D95] text-white'
                      : 'border border-stone-200 bg-white text-stone-700'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGallery.map((item) => (
              <figure
                key={item.id}
                className="overflow-hidden rounded-xl border border-stone-200 bg-white"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                  <SafeImage
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="p-4">
                  <p className="text-xs text-stone-500">
                    {item.album} · {item.category}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-stone-900">{item.title}</p>
                  <p className="mt-1 text-xs text-stone-600">{item.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* PARTNERS PAGE                                                         */}
      {/* ===================================================================== */}
      {activePage === 'partners' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-stone-200 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-stone-950">Parceiros Institucionais</h1>
              <p className="mt-2 text-sm text-stone-600">
                Organizações aprovadas que colaboram com a ORERA em projectos sociais e comunitários.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4C1D95] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3B0764] whitespace-nowrap shrink-0"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              Propor Parceria Institucional
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {data.partners.map((partner) => {
              const related = data.projects.filter((p) => p.partnerId === partner.id);
              return (
                <div
                  key={partner.id}
                  className="rounded-xl border border-stone-200 bg-white p-6 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#4C1D95]">{partner.sector}</p>
                      <h2 className="mt-1 text-xl font-semibold text-stone-950">
                        {partner.organizationName}
                      </h2>
                    </div>
                    <Building2 className="h-5 w-5 text-stone-400 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-sm leading-relaxed text-stone-600">{partner.description}</p>
                  {partner.website && (
                    <a
                      href={partner.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C1D95] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      {partner.website}
                    </a>
                  )}
                  {related.length > 0 && (
                    <div className="border-t border-stone-100 pt-3">
                      <p className="text-xs font-semibold text-stone-800">
                        Projectos em Colaboração:
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-stone-600">
                        {related.map((p) => (
                          <li key={p.id}>· {p.title}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* CONTACT & PUBLIC DOCUMENTS PAGE                                       */}
      {/* ===================================================================== */}
      {activePage === 'contact' && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h1 className="text-3xl font-semibold text-stone-950">Contactos e Documentos</h1>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  Canal oficial de comunicação institucional da ORERA. Para situações urgentes de
                  violência, utilize o botão Pedir Socorro para resposta prioritária sem registo.
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3 text-sm">
                <p className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                  <span>{settings?.email || 'associacaoorera.org@gmail.com'}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                  <span>{settings?.phone}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                  <span>{settings?.address}</span>
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <h2 className="text-base font-semibold text-stone-950">Documentos Públicos</h2>
                <div className="mt-3 divide-y divide-stone-100">
                  {data.documents.map((doc) => (
                    <div key={doc.id} className="py-3">
                      <p className="flex items-center gap-2 text-sm font-medium text-stone-900">
                        <FileText className="h-4 w-4 text-[#4C1D95]" aria-hidden="true" />
                        <span>{doc.title}</span>
                      </p>
                      <p className="mt-1 text-xs text-stone-600">{doc.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 space-y-4"
              >
                <h2 className="text-xl font-semibold text-stone-950">Enviar Mensagem</h2>
                {contactFeedback && (
                  <div
                    className={`rounded-lg border px-4 py-2.5 text-sm ${
                      contactFeedback.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {contactFeedback.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Nome completo *"
                    className="rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Correio electrónico *"
                    className="rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Telefone (opcional)"
                    className="rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    placeholder="Assunto *"
                    className="rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={5}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Escreva a sua mensagem... *"
                  className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={contactLoading}
                  className="rounded-lg bg-[#4C1D95] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B0764] disabled:opacity-60"
                >
                  {contactLoading ? 'A enviar...' : 'Enviar Mensagem'}
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* PROJECT DETAIL MODAL                                                  */}
      {/* ===================================================================== */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
              <div>
                <p className="text-xs text-stone-500">
                  {selectedProject.category} · {selectedProject.status}
                </p>
                <h3 className="text-lg font-bold text-stone-950">{selectedProject.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm text-stone-700">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-stone-100">
                <SafeImage
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="leading-relaxed">{selectedProject.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs">
                <div>
                  <span className="font-semibold text-stone-900">Localização:</span>{' '}
                  {selectedProject.location}
                </div>
                <div>
                  <span className="font-semibold text-stone-900">Público-alvo:</span>{' '}
                  {selectedProject.targetAudience}
                </div>
                <div>
                  <span className="font-semibold text-stone-900">Responsável:</span>{' '}
                  {selectedProject.responsibleName}
                </div>
                <div>
                  <span className="font-semibold text-stone-900">Cronograma:</span>{' '}
                  {selectedProject.startDate}
                  {selectedProject.endDate ? ` até ${selectedProject.endDate}` : ''}
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-stone-950">Objectivos</h4>
                <p className="mt-1 leading-relaxed">{selectedProject.objectives}</p>
              </div>
              {selectedProject.indicators && (
                <div>
                  <h4 className="font-semibold text-stone-950">Indicadores</h4>
                  <p className="mt-1 leading-relaxed">{selectedProject.indicators}</p>
                </div>
              )}
              {selectedProject.results && (
                <div>
                  <h4 className="font-semibold text-stone-950">Resultados Publicados</h4>
                  <p className="mt-1 leading-relaxed">{selectedProject.results}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* NEWS ARTICLE READER MODAL                                             */}
      {/* ===================================================================== */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
              <p className="text-xs text-stone-500">
                {selectedArticle.category} · {selectedArticle.publishedAt} ·{' '}
                {selectedArticle.authorName}
              </p>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <h2 className="text-2xl font-semibold text-stone-950">{selectedArticle.title}</h2>
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-stone-100">
                <SafeImage
                  src={selectedArticle.coverImage}
                  alt={selectedArticle.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-4 text-base leading-relaxed text-stone-700 whitespace-pre-line">
                {selectedArticle.content}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* EVENT ONLINE REGISTRATION MODAL                                       */}
      {/* ===================================================================== */}
      {registeringEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-stone-950">Inscrição no Evento</h3>
                <p className="mt-1 text-xs text-stone-500">{registeringEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setRegisteringEvent(null)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {regStatus?.ok ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <span>{regStatus.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRegisteringEvent(null)}
                  className="w-full rounded-lg bg-stone-900 py-2.5 text-sm font-semibold text-white"
                >
                  Concluir
                </button>
              </div>
            ) : (
              <form onSubmit={handleEventRegister} className="mt-4 space-y-3">
                {regStatus && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {regStatus.text}
                  </p>
                )}
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nome completo *"
                  className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Correio electrónico *"
                  className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="Telemóvel (opcional)"
                  className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full rounded-lg bg-[#4C1D95] py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] disabled:opacity-60"
                >
                  {regLoading ? 'A registar...' : 'Confirmar Inscrição'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
