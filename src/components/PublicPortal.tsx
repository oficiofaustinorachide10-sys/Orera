import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Gem,
  Globe,
  Handshake,
  Heart,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  Target,
  Users,
  X,
} from 'lucide-react';
import { OreraLogo } from './OreraLogo';
import {
  PublicationEngagementBadge,
  PublicationFeedbackPanel,
} from './PublicationFeedback';
import { SafeImage } from './SafeImage';
import { resolveAssetUrl } from '../lib/assets';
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

const HERO_SLIDES = [
  {
    image: '/src/assets/images/hero_orera_community_1797338954566.jpg',
    alt: 'Raparigas e jovens mulheres reunidas em acção comunitária pela ORERA',
  },
  {
    image: '/src/assets/images/project_education_girls_1797338954458.jpg',
    alt: 'Actividades educativas e mentoria comunitária para raparigas',
  },
  {
    image: '/src/assets/images/news_leadership_forum_1797338957356.jpg',
    alt: 'Mobilização comunitária, liderança e cidadania juvenil da ORERA',
  },
];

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

  // Hero background slide & optional institutional video fallback
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [videoAvailable, setVideoAvailable] = useState(true);

  // Project filters
  const [projectCat, setProjectCat] = useState('Todos');
  const [projectStatus, setProjectStatus] = useState('Todos');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  // News filters & reader
  const [newsSearch, setNewsSearch] = useState('');
  const [newsCategory, setNewsCategory] = useState('Todas');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [copiedArticleId, setCopiedArticleId] = useState<number | null>(null);

  // Event registration & discussion modal
  const [registeringEvent, setRegisteringEvent] = useState<EventItem | null>(null);
  const [selectedEventFeedback, setSelectedEventFeedback] = useState<EventItem | null>(null);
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
  const [contactFeedback, setContactFeedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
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

  const activeSlide = HERO_SLIDES[heroSlideIdx] ?? HERO_SLIDES[0];

  return (
    <div className="pt-[84px] bg-white">
      {/* ===================================================================== */}
      {/* HOME PAGE — FAITHFUL REPRODUCTION OF REFERENCE DESIGN                 */}
      {/* ===================================================================== */}
      {activePage === 'home' && (
        <div>
          {/* 1. HERO SECTION */}
          <section className="relative overflow-hidden bg-[#3B0764] min-h-[540px] sm:min-h-[580px] lg:min-h-[615px] flex items-center">
            {/* Background Media Layer (Auto-playing muted looping video if available + seamless static/slide fallback) */}
            <div className="absolute inset-0">
              <img
                src={resolveAssetUrl(activeSlide.image)}
                alt={activeSlide.alt}
                className="h-full w-full object-cover object-center transition-opacity duration-500"
              />
              {videoAvailable && (
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster={resolveAssetUrl(activeSlide.image)}
                  onError={() => setVideoAvailable(false)}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                >
                  <source src={resolveAssetUrl('assets/hero-orera.mp4')} type="video/mp4" />
                </video>
              )}

              {/* Purple Translucent Gradient Overlay (Exact Reference Tonalidade) */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#2E1065]/92 via-[#4C1D95]/72 to-[#6D28D9]/20"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#3B0764]/65 via-transparent to-[#2E1065]/30"
                aria-hidden="true"
              />
            </div>

            {/* Decorative Translucent Curved Purple Ribbons on Right & Bottom */}
            <svg
              viewBox="0 0 1440 620"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M1440,210 C1310,360 1180,470 920,520 C680,565 360,545 0,465 L0,620 L1440,620 Z"
                fill="rgba(124, 58, 237, 0.22)"
              />
              <path
                d="M1440,340 C1270,455 1030,525 740,545 C470,564 230,540 0,485 L0,620 L1440,620 Z"
                fill="rgba(76, 29, 149, 0.48)"
              />
            </svg>

            {/* Left-Aligned White Text Content */}
            <div className="relative z-10 mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8 pt-12 pb-24">
              <div className="max-w-[640px]">
                <h1 className="font-serif text-[2.35rem] sm:text-5xl lg:text-[3.45rem] font-bold text-white leading-[1.06] tracking-tight drop-shadow-sm">
                  Protecção, dignidade e oportunidades para cada rapariga.
                </h1>

                <div
                  className="mt-4 mb-4 h-[2.5px] w-44 rounded-full bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6]/70 to-transparent"
                  aria-hidden="true"
                />

                <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-purple-50/95">
                  Uma rede de união, participação e acção comunitária, dedicada à promoção dos
                  direitos, da liderança e do desenvolvimento das raparigas e jovens mulheres.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('about');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#4C1D95] shadow-md hover:bg-purple-50 transition-all whitespace-nowrap shrink-0"
                  >
                    <span>CONHEÇA A ORERA</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-[#4C1D95]/35 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm hover:bg-[#4C1D95]/65 transition-all whitespace-nowrap shrink-0"
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>JUNTE-SE À NOSSA REDE</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Banner Navigation Indicators (Bottom Center) */}
            <div
              className="absolute bottom-14 left-1/2 z-20 -translate-x-1/2 flex items-center gap-2 rounded-full bg-[#2E1065]/60 px-3 py-1.5 backdrop-blur-sm"
              role="tablist"
              aria-label="Diapositivos do banner institucional"
            >
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.image}
                  type="button"
                  onClick={() => setHeroSlideIdx(idx)}
                  aria-label={`Ver imagem ${idx + 1} do banner`}
                  aria-selected={heroSlideIdx === idx}
                  className={`h-2.5 rounded-full transition-all ${
                    heroSlideIdx === idx ? 'w-3 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>

            {/* Organic White Wave Transition into QUEM SOMOS */}
            <div
              className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 overflow-hidden leading-none"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 1440 86"
                preserveAspectRatio="none"
                className="h-12 sm:h-16 lg:h-[78px] w-full"
              >
                <path
                  d="M0,26 C240,-10 560,6 880,38 C1130,63 1300,68 1440,38 L1440,86 L0,86 Z"
                  fill="#FFFFFF"
                />
              </svg>
            </div>
          </section>

          {/* 2. SECÇÃO QUEM SOMOS (EXACT 3-ZONE REFERENCE COMPOSITION) */}
          <section className="relative overflow-hidden bg-white py-10 sm:py-14">
            {/* Sweeping Purple Curve Accent on Right Edge (Matches Reference) */}
            <svg
              viewBox="0 0 320 420"
              preserveAspectRatio="none"
              className="pointer-events-none absolute right-0 top-0 hidden lg:block h-full w-44"
              aria-hidden="true"
            >
              <path
                d="M320,0 C250,115 245,250 105,360 C65,392 25,410 0,420 L320,420 Z"
                fill="url(#quemSomosRightCurve)"
              />
              <defs>
                <linearGradient id="quemSomosRightCurve" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#3B0764" stopOpacity="0.96" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-7">
                {/* Left: Title + Copy + Saber Mais */}
                <div className="lg:col-span-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5B21B6]">
                      QUEM SOMOS
                    </span>
                    <span
                      className="h-[1.5px] flex-1 max-w-[140px] bg-gradient-to-r from-[#7C3AED]/60 to-transparent"
                      aria-hidden="true"
                    />
                  </div>

                  <h2 className="mt-2.5 font-serif text-3xl sm:text-[2.1rem] font-bold leading-[1.12] text-[#1E103C]">
                    Uma associação comprometida com o futuro das raparigas.
                  </h2>

                  <p className="mt-3.5 text-sm leading-relaxed text-stone-600">
                    A ORERA é uma rede que inspira, apoia e mobiliza raparigas e jovens mulheres
                    para uma sociedade mais justa, igualitária e inclusiva.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('about');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:from-[#4C1D95] hover:to-[#3B0764] transition-all"
                  >
                    <span>Saber Mais</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Center: Organic Tilted Photo Card */}
                <div className="lg:col-span-3 flex justify-center">
                  <div className="relative w-full max-w-[300px] overflow-hidden rounded-[24px] border-4 border-white bg-purple-50 shadow-[0_18px_40px_-14px_rgba(76,29,149,0.28)] ring-1 ring-purple-200/70 -rotate-1 hover:rotate-0 transition-transform duration-300 aspect-[4/3]">
                    <SafeImage
                      src="/src/assets/images/project_education_girls_1797338954458.jpg"
                      alt="Raparigas em actividade educativa e comunitária da ORERA"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                {/* Right: 3 Cards (Missão, Visão, Valores) */}
                <div className="lg:col-span-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-purple-100 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgba(76,29,149,0.18)]">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100/80 text-[#5B21B6]">
                        <Target className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 font-sans text-base font-bold text-[#2E1065]">Missão</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                        Promover a igualdade, a educação e a participação das raparigas.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-purple-100 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgba(76,29,149,0.18)]">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100/80 text-[#5B21B6]">
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 font-sans text-base font-bold text-[#2E1065]">Visão</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                        Uma sociedade onde todas as raparigas tenham oportunidades.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-purple-100 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgba(76,29,149,0.18)]">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100/80 text-[#5B21B6]">
                        <Gem className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 font-sans text-base font-bold text-[#2E1065]">Valores</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                        Igualdade, Solidariedade, Respeito e Liderança.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. AS NOSSAS ÁREAS DE INTERVENÇÃO + FAÇA PARTE DA TRANSFORMAÇÃO */}
          <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#FAF7FF] to-white pb-14 pt-4">
            <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                {/* Left 5 Intervention Area Cards */}
                <div className="lg:col-span-8 flex flex-col justify-center">
                  <div className="flex items-center justify-center gap-4">
                    <span
                      className="hidden sm:block h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-[#7C3AED]/50"
                      aria-hidden="true"
                    />
                    <h2 className="font-serif text-2xl sm:text-[1.7rem] font-bold text-[#2E1065] text-center">
                      As Nossas Áreas de Intervenção
                    </h2>
                    <span
                      className="hidden sm:block h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-[#7C3AED]/50"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                      {
                        label: 'Educação e Formação',
                        icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
                        target: 'education' as PublicPage,
                      },
                      {
                        label: 'Saúde e Bem-Estar',
                        icon: <Heart className="h-5 w-5" aria-hidden="true" />,
                        target: 'projects' as PublicPage,
                      },
                      {
                        label: 'Participação Comunitária',
                        icon: <Users className="h-5 w-5" aria-hidden="true" />,
                        target: 'events' as PublicPage,
                      },
                      {
                        label: 'Direitos e Cidadania',
                        icon: <Scale className="h-5 w-5" aria-hidden="true" />,
                        target: 'projects' as PublicPage,
                      },
                      {
                        label: 'Parcerias e Cooperação',
                        icon: <Handshake className="h-5 w-5" aria-hidden="true" />,
                        target: 'partners' as PublicPage,
                      },
                    ].map((area) => (
                      <button
                        key={area.label}
                        type="button"
                        onClick={() => {
                          onNavigate(area.target);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="group rounded-2xl border border-purple-200/80 bg-white px-3 py-5 text-center shadow-[0_8px_24px_-12px_rgba(91,33,182,0.16)] hover:border-[#7C3AED] hover:-translate-y-0.5 transition-all"
                      >
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-purple-100/85 text-[#5B21B6] group-hover:bg-[#5B21B6] group-hover:text-white transition-colors">
                          {area.icon}
                        </div>
                        <p className="mt-3 text-xs font-bold leading-snug text-[#2E1065]">
                          {area.label}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Purple Visual Card: Faça parte da transformação */}
                <div className="lg:col-span-4">
                  <div className="relative flex h-full min-h-[205px] items-center overflow-hidden rounded-[26px] shadow-[0_18px_42px_-12px_rgba(76,29,149,0.45)] p-6 sm:p-7">
                    <SafeImage
                      src="/src/assets/images/news_leadership_forum_1797338957356.jpg"
                      alt="Mobilização comunitária da ORERA"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-[#3B0764]/88 via-[#5B21B6]/82 to-[#6D28D9]/90"
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute -left-8 -bottom-10 h-44 w-44 rounded-full bg-purple-400/20 blur-xl"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 ml-auto max-w-[235px] text-left">
                      <h3 className="font-serif text-[1.65rem] font-bold leading-[1.15] text-white">
                        Faça parte da transformação.
                      </h3>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#4C1D95] shadow hover:bg-purple-50 transition-colors"
                      >
                        <span>Juntar-me à ORERA</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. RESTANTES SECÇÕES INSTITUCIONAIS (MESMA LINGUAGEM VISUAL BRANCA & ROXA) */}
          {data.announcements.length > 0 && (
            <section className="border-y border-purple-100 bg-purple-50/50">
              <div className="mx-auto max-w-[1380px] px-4 py-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 text-[#2E1065]">
                    <span className="font-bold text-[#5B21B6]">Comunicado:</span>
                    <span>{data.announcements[0].title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSOS}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 hover:underline text-left whitespace-nowrap shrink-0"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Abrir Canal de Socorro →
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Featured Projects & Recent Activities */}
          <section className="border-b border-purple-100 bg-white py-14 sm:py-16">
            <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5B21B6]">
                    Acção no Terreno
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-bold text-[#2E1065] sm:text-3xl">
                    Projectos em Destaque
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('projects');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 px-4 py-2 text-xs font-bold text-[#4C1D95] hover:bg-purple-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Ver todos os projectos →
                </button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {data.projects.slice(0, 3).map((proj) => (
                  <article
                    key={proj.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-[0_10px_28px_-14px_rgba(76,29,149,0.18)]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-purple-50">
                      <SafeImage
                        src={proj.imageUrl}
                        alt={proj.title}
                        fallbackTitle={proj.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-xs font-semibold text-[#5B21B6]">
                          {proj.category} · {proj.status}
                          {proj.isDemo ? ' · Demonstração' : ''}
                        </p>
                        <h3 className="mt-2 font-serif text-lg font-bold text-[#2E1065] leading-snug">
                          {proj.title}
                        </h3>
                        <p className="mt-2 text-sm text-stone-600 line-clamp-3">
                          {proj.description}
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-purple-50">
                        <button
                          type="button"
                          onClick={() => setSelectedProject(proj)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6] hover:underline"
                        >
                          Consultar detalhes
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <PublicationEngagementBadge
                          summary={proj.engagement}
                          onClick={() => setSelectedProject(proj)}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Recent Activities */}
              {data.activities.length > 0 && (
                <div className="mt-12 border-t border-purple-100 pt-10">
                  <h3 className="font-serif text-xl font-bold text-[#2E1065]">
                    Actividades Recentes
                  </h3>
                  <div className="mt-4 divide-y divide-purple-100 rounded-2xl border border-purple-100 bg-[#FAF7FF]/50">
                    {data.activities.slice(0, 4).map((act) => (
                      <div
                        key={act.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#2E1065]">{act.title}</p>
                          <p className="text-xs text-stone-600 mt-0.5">{act.description}</p>
                        </div>
                        <div className="text-xs font-medium text-[#5B21B6] whitespace-nowrap shrink-0 tabular-nums">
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
          <section className="border-b border-purple-100 bg-[#FAF7FF]/70 py-14 sm:py-16">
            <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                {/* Recent News */}
                <div className="lg:col-span-7">
                  <div className="flex items-end justify-between gap-4">
                    <h2 className="font-serif text-2xl font-bold text-[#2E1065]">
                      Notícias Recentes
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('news');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-xs font-bold text-[#5B21B6] hover:underline"
                    >
                      Arquivo de notícias →
                    </button>
                  </div>
                  <div className="mt-6 space-y-5">
                    {data.news.slice(0, 3).map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-purple-100 bg-white p-4 shadow-xs"
                      >
                        <div className="sm:w-40 aspect-[4/3] shrink-0 overflow-hidden rounded-xl bg-purple-50">
                          <SafeImage
                            src={item.coverImage}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col justify-between">
                          <div>
                            <p className="text-xs font-semibold text-[#5B21B6]">
                              {item.category} · {item.publishedAt}
                              {item.isDemo ? ' · Demonstração' : ''}
                            </p>
                            <h3 className="mt-1 font-serif text-base font-bold text-[#2E1065]">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-sm text-stone-600 line-clamp-2">
                              {item.excerpt}
                            </p>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedArticle(item)}
                              className="text-xs font-bold text-[#5B21B6] hover:underline"
                            >
                              Ler artigo completo →
                            </button>
                            <PublicationEngagementBadge
                              summary={item.engagement}
                              onClick={() => setSelectedArticle(item)}
                            />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Partners + Quick Help Banner */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif text-xl font-bold text-[#2E1065]">
                        Parceiros Aprovados
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('partners');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-bold text-[#5B21B6] hover:underline"
                      >
                        Ver todos
                      </button>
                    </div>
                    <div className="mt-4 divide-y divide-purple-100">
                      {data.partners.length === 0 ? (
                        <p className="py-4 text-sm text-stone-500">
                          Nenhum parceiro aprovado publicado de momento.
                        </p>
                      ) : (
                        data.partners.slice(0, 4).map((partner) => (
                          <div key={partner.id} className="py-3.5">
                            <p className="text-sm font-bold text-[#2E1065]">
                              {partner.organizationName}
                            </p>
                            <p className="text-xs text-stone-500">{partner.sector}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Confidential Emergency Support Card */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#4C1D95] via-[#5B21B6] to-[#3B0764] p-6 text-white shadow-lg">
                    <h3 className="font-serif text-xl font-bold">
                      Precisa de Ajuda ou Quer Denunciar Violência?
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-purple-100">
                      Não precisa de se cadastrar. Clique no botão abaixo, conte o que está a
                      acontecer e deixe o seu número de telemóvel. A nossa equipa entra em contacto
                      consigo com máxima discrição.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={onOpenSOS}
                        className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-red-700 transition-colors"
                      >
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        Pedir Socorro Agora
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('contact');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="rounded-full border border-white/50 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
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
            <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-4">
                  <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5B21B6]">
                    Fale Connosco
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2E1065]">
                    Contacto Rápido
                  </h2>
                  <p className="text-sm leading-relaxed text-stone-600">
                    Para parcerias institucionais, imprensa, voluntariado ou informações gerais,
                    envie-nos uma mensagem ou utilize o correio oficial da associação.
                  </p>
                  <div className="pt-2 space-y-2.5 text-sm text-stone-700">
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                      <span>{settings?.email || 'associacaoorera.org@gmail.com'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                      <span>{settings?.phone}</span>
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleContactSubmit}
                  className="lg:col-span-7 rounded-2xl border border-purple-100 bg-[#FAF7FF]/60 p-6 space-y-4"
                >
                  {contactFeedback && (
                    <div
                      className={`rounded-xl border px-4 py-2.5 text-sm ${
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
                      className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Correio electrónico *"
                      className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Telefone (opcional)"
                      className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Assunto *"
                      className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Escreva a sua mensagem... *"
                    className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={contactLoading}
                    className="rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:from-[#4C1D95] hover:to-[#3B0764] disabled:opacity-60"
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
          <div className="border-b border-purple-100 pb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5B21B6]">
                Sobre a Associação
              </p>
              <h1 className="mt-2 font-serif text-3xl font-bold text-[#2E1065] sm:text-4xl">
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
              <h2 className="font-serif text-xl font-bold text-[#2E1065]">História</h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line">
                {settings?.history}
              </p>
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#2E1065]">
                Objectivos Estratégicos
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line">
                {settings?.objectives}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/50 p-6">
              <h3 className="font-serif text-lg font-bold text-[#2E1065]">Missão</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.mission}</p>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/50 p-6">
              <h3 className="font-serif text-lg font-bold text-[#2E1065]">Visão</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.vision}</p>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/50 p-6">
              <h3 className="font-serif text-lg font-bold text-[#2E1065]">Valores</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">{settings?.valuesText}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-white p-6">
            <h2 className="font-serif text-xl font-bold text-[#2E1065]">
              Estrutura Organizacional
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-700">{settings?.orgStructure}</p>
          </div>

          <div>
            <h2 className="font-serif text-xl font-bold text-[#2E1065]">Equipa de Liderança</h2>
            <p className="mt-1 text-xs text-stone-500">
              Conteúdo institucional editável no painel administrativo.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {(settings?.leadershipJson ?? []).map((leader, idx) => (
                <div key={idx} className="rounded-2xl border border-purple-100 bg-white p-5">
                  <p className="text-xs font-bold text-[#5B21B6]">{leader.role}</p>
                  <h3 className="mt-1 text-base font-bold text-[#2E1065]">{leader.name}</h3>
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
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-purple-100 pb-6">
            <h1 className="font-serif text-3xl font-bold text-[#2E1065]">Projectos e Programas</h1>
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      projectCat === cat
                        ? 'bg-[#5B21B6] text-white'
                        : 'border border-purple-200 bg-white text-[#2E1065] hover:bg-purple-50'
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      projectStatus === st
                        ? 'bg-[#2E1065] text-white'
                        : 'border border-purple-200 bg-white text-[#2E1065] hover:bg-purple-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-purple-100 bg-white p-10 text-center">
              <p className="text-sm text-stone-600">
                Nenhum projecto encontrado para os filtros selecionados.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((proj) => (
                <article
                  key={proj.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-xs"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-purple-50">
                    <SafeImage
                      src={proj.imageUrl}
                      alt={proj.title}
                      fallbackTitle={proj.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-semibold text-[#5B21B6]">
                        {proj.category} · {proj.status} · {proj.location}
                      </p>
                      <h2 className="mt-2 font-serif text-lg font-bold text-[#2E1065]">
                        {proj.title}
                      </h2>
                      <p className="mt-2 text-sm text-stone-600 line-clamp-3">{proj.description}</p>
                      <div className="mt-3 text-xs text-stone-500 tabular-nums">
                        Início: {proj.startDate}
                        {proj.endDate ? ` · Conclusão: ${proj.endDate}` : ''}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-purple-50">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(proj)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6] hover:underline"
                      >
                        Ver objectivos e resultados →
                      </button>
                      <PublicationEngagementBadge
                        summary={proj.engagement}
                        onClick={() => setSelectedProject(proj)}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* EDUCATION & COMMUNITY CAPACITY VIEW (NAV: FORMAÇÃO)                   */}
      {/* ===================================================================== */}
      {activePage === 'education' && (
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8 space-y-10">
          <div className="border-b border-purple-100 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5B21B6]">
                Educação, Mentoria e Acção Comunitária
              </p>
              <h1 className="mt-2 font-serif text-3xl font-bold text-[#2E1065]">
                Iniciativas de Educação e Liderança
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-stone-600">
                Projectos, rodas de conversa e actividades comunitárias focadas na permanência
                escolar, cidadania, prevenção à violência e empoderamento das raparigas.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-5 py-2.5 text-xs font-bold text-white shadow-sm whitespace-nowrap shrink-0"
            >
              Participar como Membro ou Voluntária
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.projects.map((proj) => (
              <article
                key={proj.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-xs"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-purple-50">
                  <SafeImage
                    src={proj.imageUrl}
                    alt={proj.title}
                    fallbackTitle={proj.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-xs font-semibold text-[#5B21B6]">
                      {proj.category} · {proj.status}
                    </p>
                    <h2 className="mt-2 font-serif text-lg font-bold text-[#2E1065]">
                      {proj.title}
                    </h2>
                    <p className="mt-2 text-sm text-stone-600">{proj.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(proj)}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6] hover:underline"
                  >
                    Ver detalhes da iniciativa →
                  </button>
                </div>
              </article>
            ))}
          </div>

          {data.activities.length > 0 && (
            <div className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/60 p-6">
              <h2 className="font-serif text-xl font-bold text-[#2E1065]">
                Sessões e Actividades Realizadas
              </h2>
              <div className="mt-4 divide-y divide-purple-100">
                {data.activities.map((act) => (
                  <div
                    key={act.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#2E1065]">{act.title}</p>
                      <p className="text-xs text-stone-600 mt-0.5">{act.description}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#5B21B6] tabular-nums">
                      {act.activityDate} · {act.location}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* NEWS PAGE                                                             */}
      {/* ===================================================================== */}
      {activePage === 'news' && (
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-purple-100 pb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#2E1065]">
                Notícias e Publicações
              </h1>
              <p className="mt-2 text-sm text-stone-600">
                Acompanhe comunicados, reportagens e atualizações da rede.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={newsSearch}
                  onChange={(e) => setNewsSearch(e.target.value)}
                  placeholder="Pesquisar notícias..."
                  className="w-full sm:w-64 rounded-full border border-purple-200 bg-white pl-9 pr-4 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {newsCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewsCategory(c)}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold ${
                      newsCategory === c
                        ? 'bg-[#5B21B6] text-white'
                        : 'border border-purple-200 bg-white text-[#2E1065]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredNews.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-purple-100 bg-white p-10 text-center text-sm text-stone-600">
              Nenhuma notícia encontrada para a pesquisa atual.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-xs"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-purple-50">
                    <SafeImage
                      src={item.coverImage}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-semibold text-[#5B21B6]">
                        {item.category} · {item.publishedAt} · Por {item.authorName}
                      </p>
                      <h2 className="mt-2 font-serif text-xl font-bold text-[#2E1065]">
                        {item.title}
                      </h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
                        {item.excerpt}
                      </p>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-purple-100 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(item)}
                        className="text-xs font-bold text-[#5B21B6] hover:underline"
                      >
                        Ler e comentar →
                      </button>
                      <div className="flex items-center gap-3">
                        <PublicationEngagementBadge
                          summary={item.engagement}
                          onClick={() => setSelectedArticle(item)}
                        />
                        <button
                          type="button"
                          onClick={() => handleShareArticle(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#5B21B6]"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {copiedArticleId === item.id ? 'Copiada' : 'Partilhar'}
                        </button>
                      </div>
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
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-purple-100 pb-6">
            <h1 className="font-serif text-3xl font-bold text-[#2E1065]">Calendário de Eventos</h1>
            <p className="mt-2 text-sm text-stone-600">
              Encontros comunitários, seminários e sessões abertas com inscrição online.
            </p>
          </div>

          {data.events.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-purple-100 bg-white p-10 text-center text-sm text-stone-600">
              Não existem eventos agendados de momento.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {data.events.map((ev) => {
                const countRegs = ev.registeredCount ?? 0;
                const isFull = ev.maxParticipants !== null && countRegs >= ev.maxParticipants;
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between rounded-2xl border border-purple-100 bg-white p-6 shadow-xs"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#5B21B6]">
                        {ev.category} · Estado: {ev.status}
                        {ev.isDemo ? ' · Demonstração' : ''}
                      </p>
                      <h2 className="mt-2 font-serif text-xl font-bold text-[#2E1065]">
                        {ev.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-stone-600">
                        {ev.description}
                      </p>
                      <div className="mt-4 space-y-1.5 text-xs text-stone-700 tabular-nums">
                        <p className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                          <span>
                            {ev.eventDate} às {ev.eventTime}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                          <span>{ev.location}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                          <span>
                            Inscritas: {countRegs}
                            {ev.maxParticipants ? ` / ${ev.maxParticipants} vagas` : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-purple-100 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={ev.status === 'Cancelado' || isFull}
                        onClick={() => {
                          setRegisteringEvent(ev);
                          setRegStatus(null);
                          setRegName(session?.user.displayName ?? '');
                          setRegEmail(session?.user.email ?? '');
                        }}
                        className="rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-5 py-2.5 text-xs font-bold text-white hover:from-[#4C1D95] hover:to-[#3B0764] disabled:bg-stone-300 disabled:text-stone-600"
                      >
                        {ev.status === 'Cancelado'
                          ? 'Evento Cancelado'
                          : isFull
                            ? 'Lotação Esgotada'
                            : 'Inscrever-me Online'}
                      </button>
                      <PublicationEngagementBadge
                        summary={ev.engagement}
                        onClick={() => setSelectedEventFeedback(ev)}
                      />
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
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-purple-100 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#2E1065]">Galeria Multimédia</h1>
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
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    galleryCategory === c
                      ? 'bg-[#5B21B6] text-white'
                      : 'border border-purple-200 bg-white text-[#2E1065]'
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
                className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-xs"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-purple-50">
                  <SafeImage
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="p-4">
                  <p className="text-xs font-semibold text-[#5B21B6]">
                    {item.album} · {item.category}
                  </p>
                  <p className="mt-1 font-serif text-sm font-bold text-[#2E1065]">{item.title}</p>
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
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="border-b border-purple-100 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#2E1065]">
                Parceiros Institucionais
              </h1>
              <p className="mt-2 text-sm text-stone-600">
                Organizações aprovadas que colaboram com a ORERA em projectos sociais e
                comunitários.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:from-[#4C1D95] hover:to-[#3B0764] whitespace-nowrap shrink-0"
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
                  className="rounded-2xl border border-purple-100 bg-white p-6 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#5B21B6]">{partner.sector}</p>
                      <h2 className="mt-1 font-serif text-xl font-bold text-[#2E1065]">
                        {partner.organizationName}
                      </h2>
                    </div>
                    <Building2 className="h-5 w-5 text-purple-300 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-sm leading-relaxed text-stone-600">{partner.description}</p>
                  {partner.website && (
                    <a
                      href={partner.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21B6] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      {partner.website}
                    </a>
                  )}
                  {related.length > 0 && (
                    <div className="border-t border-purple-100 pt-3">
                      <p className="text-xs font-bold text-[#2E1065]">Projectos em Colaboração:</p>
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
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-bold text-[#2E1065]">
                  Contactos e Documentos
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  Canal oficial de comunicação institucional da ORERA. Para situações urgentes de
                  violência, utilize o botão Pedir Socorro para resposta prioritária sem registo.
                </p>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3 text-sm">
                <p className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                  <span>{settings?.email || 'associacaoorera.org@gmail.com'}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                  <span>{settings?.phone}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
                  <span>{settings?.address}</span>
                </p>
              </div>

              <div className="rounded-2xl border border-purple-100 bg-white p-5">
                <h2 className="font-serif text-base font-bold text-[#2E1065]">
                  Documentos Públicos
                </h2>
                <div className="mt-3 divide-y divide-purple-100">
                  {data.documents.map((doc) => (
                    <div key={doc.id} className="py-3">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#2E1065]">
                        <FileText className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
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
                className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/50 p-6 sm:p-8 space-y-4"
              >
                <h2 className="font-serif text-xl font-bold text-[#2E1065]">Enviar Mensagem</h2>
                {contactFeedback && (
                  <div
                    className={`rounded-xl border px-4 py-2.5 text-sm ${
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
                    className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Correio electrónico *"
                    className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Telefone (opcional)"
                    className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    placeholder="Assunto *"
                    className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={5}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Escreva a sua mensagem... *"
                  className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={contactLoading}
                  className="rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:from-[#4C1D95] hover:to-[#3B0764] disabled:opacity-60"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E103C]/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-purple-100 px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-[#5B21B6]">
                  {selectedProject.category} · {selectedProject.status}
                </p>
                <h3 className="font-serif text-lg font-bold text-[#2E1065]">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-full p-1.5 text-stone-500 hover:bg-purple-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm text-stone-700">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-purple-50">
                <SafeImage
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="leading-relaxed">{selectedProject.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-purple-100 bg-[#FAF7FF] p-4 text-xs">
                <div>
                  <span className="font-bold text-[#2E1065]">Localização:</span>{' '}
                  {selectedProject.location}
                </div>
                <div>
                  <span className="font-bold text-[#2E1065]">Público-alvo:</span>{' '}
                  {selectedProject.targetAudience}
                </div>
                <div>
                  <span className="font-bold text-[#2E1065]">Responsável:</span>{' '}
                  {selectedProject.responsibleName}
                </div>
                <div>
                  <span className="font-bold text-[#2E1065]">Cronograma:</span>{' '}
                  {selectedProject.startDate}
                  {selectedProject.endDate ? ` até ${selectedProject.endDate}` : ''}
                </div>
              </div>
              <div>
                <h4 className="font-bold text-[#2E1065]">Objectivos</h4>
                <p className="mt-1 leading-relaxed">{selectedProject.objectives}</p>
              </div>
              {selectedProject.indicators && (
                <div>
                  <h4 className="font-bold text-[#2E1065]">Indicadores</h4>
                  <p className="mt-1 leading-relaxed">{selectedProject.indicators}</p>
                </div>
              )}
              {selectedProject.results && (
                <div>
                  <h4 className="font-bold text-[#2E1065]">Resultados Publicados</h4>
                  <p className="mt-1 leading-relaxed">{selectedProject.results}</p>
                </div>
              )}

              <PublicationFeedbackPanel
                entityType="project"
                entityId={selectedProject.id}
                session={session}
                onRequireAuth={onOpenAuth}
                onEngagementUpdated={onRefreshPublic}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* NEWS ARTICLE READER MODAL                                             */}
      {/* ===================================================================== */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E103C]/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-purple-100 px-6 py-4">
              <p className="text-xs font-semibold text-[#5B21B6]">
                {selectedArticle.category} · {selectedArticle.publishedAt} ·{' '}
                {selectedArticle.authorName}
              </p>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="rounded-full p-1.5 text-stone-500 hover:bg-purple-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <h2 className="font-serif text-2xl font-bold text-[#2E1065]">
                {selectedArticle.title}
              </h2>
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl bg-purple-50">
                <SafeImage
                  src={selectedArticle.coverImage}
                  alt={selectedArticle.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-4 text-base leading-relaxed text-stone-700 whitespace-pre-line">
                {selectedArticle.content}
              </div>

              <PublicationFeedbackPanel
                entityType="news"
                entityId={selectedArticle.id}
                session={session}
                onRequireAuth={onOpenAuth}
                onEngagementUpdated={onRefreshPublic}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* EVENT DISCUSSION & STAR RATING MODAL                                  */}
      {/* ===================================================================== */}
      {selectedEventFeedback && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E103C]/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-purple-100 px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-[#5B21B6]">
                  {selectedEventFeedback.category} · {selectedEventFeedback.eventDate} às{' '}
                  {selectedEventFeedback.eventTime}
                </p>
                <h3 className="font-serif text-lg font-bold text-[#2E1065]">
                  {selectedEventFeedback.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventFeedback(null)}
                className="rounded-full p-1.5 text-stone-500 hover:bg-purple-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 max-h-[78vh] overflow-y-auto">
              <p className="text-sm leading-relaxed text-stone-600">
                {selectedEventFeedback.description}
              </p>
              <PublicationFeedbackPanel
                entityType="event"
                entityId={selectedEventFeedback.id}
                session={session}
                onRequireAuth={onOpenAuth}
                onEngagementUpdated={onRefreshPublic}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* EVENT ONLINE REGISTRATION MODAL                                       */}
      {/* ===================================================================== */}
      {registeringEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E103C]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#2E1065]">
                  Inscrição no Evento
                </h3>
                <p className="mt-1 text-xs text-stone-500">{registeringEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setRegisteringEvent(null)}
                className="rounded-full p-1 text-stone-500 hover:bg-purple-50"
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
                  className="w-full rounded-full bg-[#4C1D95] py-2.5 text-sm font-semibold text-white"
                >
                  Concluir
                </button>
              </div>
            ) : (
              <form onSubmit={handleEventRegister} className="mt-4 space-y-3">
                {regStatus && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {regStatus.text}
                  </p>
                )}
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nome completo *"
                  className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Correio electrónico *"
                  className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="Telemóvel (opcional)"
                  className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] py-2.5 text-sm font-semibold text-white hover:from-[#4C1D95] hover:to-[#3B0764] disabled:opacity-60"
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
