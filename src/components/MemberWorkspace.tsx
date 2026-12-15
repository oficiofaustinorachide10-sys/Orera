import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MessageSquare,
  Printer,
  Settings,
  ShieldAlert,
  User,
} from 'lucide-react';
import { authFetch, logOut } from '../lib/firebase';
import { OreraLogo } from './OreraLogo';
import type {
  ActivityItem,
  AnnouncementItem,
  CourseEnrollment,
  CourseItem,
  DocumentItem,
  EventItem,
  SessionData,
} from '../types/orera';
import type { WorkspaceArea } from './Header';

type MemberTab =
  | 'overview'
  | 'profile'
  | 'card'
  | 'activities'
  | 'events'
  | 'courses'
  | 'documents'
  | 'certificates'
  | 'notifications'
  | 'messages'
  | 'suggestions'
  | 'support'
  | 'settings';

interface MemberDashboardPayload {
  isApprovedMember: boolean;
  activities: ActivityItem[];
  events: EventItem[];
  courses: CourseItem[];
  enrollments: CourseEnrollment[];
  documents: DocumentItem[];
  notifications: Array<{
    id: number;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    createdAt: string;
  }>;
  messages: Array<{
    id: number;
    recipientRole: string;
    subject: string;
    body: string;
    createdAt: string;
  }>;
  suggestions: Array<{
    id: number;
    category: string;
    title: string;
    description: string;
    status: string;
    createdAt: string;
  }>;
  supportRequests: Array<{
    id: number;
    referenceCode: string;
    violenceType: string;
    urgency: string;
    status: string;
    createdAt: string;
  }>;
  announcements: AnnouncementItem[];
}

interface MemberWorkspaceProps {
  session: SessionData;
  onSelectArea: (area: WorkspaceArea) => void;
  onOpenSOS: () => void;
  onOpenAuth: () => void;
  onSessionRefresh: () => Promise<void>;
  onVerifyCardToken: (token: string) => void;
}

export const MemberWorkspace: React.FC<MemberWorkspaceProps> = ({
  session,
  onSelectArea,
  onOpenSOS,
  onOpenAuth,
  onSessionRefresh,
  onVerifyCardToken,
}) => {
  const [tab, setTab] = useState<MemberTab>('overview');
  const [data, setData] = useState<MemberDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Profile form state
  const [displayName, setDisplayName] = useState(session.user.displayName);
  const [phone, setPhone] = useState(session.user.phone ?? '');
  const [province, setProvince] = useState(session.user.province ?? '');
  const [district, setDistrict] = useState(session.user.district ?? '');
  const [bio, setBio] = useState(session.user.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(session.user.avatarUrl ?? '');
  const [photoConsent, setPhotoConsent] = useState(session.user.photoConsent);
  const [isMinor, setIsMinor] = useState(session.user.isMinor);
  const [guardianConsent, setGuardianConsent] = useState(session.user.guardianConsent);
  const [prefs, setPrefs] = useState(
    session.user.notificationPrefs ?? {
      emailAlerts: true,
      eventAlerts: true,
      trainingAlerts: true,
    },
  );

  // Internal message & suggestion forms
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sugCategory, setSugCategory] = useState('Melhoria');
  const [sugTitle, setSugTitle] = useState('');
  const [sugDesc, setSugDesc] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/member/dashboard');
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        displayName,
        phone,
        province,
        district,
        bio,
        avatarUrl,
        photoConsent,
        isMinor,
        guardianConsent,
        notificationPrefs: prefs,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      await onSessionRefresh();
      showNotice(json.message || 'Perfil atualizado.');
    }
  };

  const handleEnrollCourse = async (courseId: number) => {
    const res = await authFetch(`/api/courses/${courseId}/enroll`, { method: 'POST' });
    if (res.ok) {
      await loadDashboard();
      showNotice('Inscrição na formação realizada com sucesso.');
    }
  };

  const handleToggleModule = async (courseId: number, moduleId: string) => {
    const res = await authFetch(`/api/courses/${courseId}/toggle-module`, {
      method: 'POST',
      body: JSON.stringify({ moduleId }),
    });
    if (res.ok) {
      await loadDashboard();
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ recipientRole: 'coordenacao', subject: msgSubject, body: msgBody }),
    });
    if (res.ok) {
      setMsgSubject('');
      setMsgBody('');
      await loadDashboard();
      showNotice('Mensagem interna enviada à coordenação.');
    }
  };

  const handleSendSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/suggestions', {
      method: 'POST',
      body: JSON.stringify({ category: sugCategory, title: sugTitle, description: sugDesc }),
    });
    if (res.ok) {
      setSugTitle('');
      setSugDesc('');
      await loadDashboard();
      showNotice('Sugestão registada com sucesso.');
    }
  };

  const handleReadNotification = async (id: number) => {
    await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await loadDashboard();
    await onSessionRefresh();
  };

  const menuItems: Array<{ id: MemberTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Visão Geral', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'profile', label: 'Meu Perfil', icon: <User className="h-4 w-4" /> },
    { id: 'card', label: 'Meu Cartão', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'activities', label: 'Actividades', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'events', label: 'Eventos', icon: <Calendar className="h-4 w-4" /> },
    { id: 'courses', label: 'Formações', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'documents', label: 'Documentos', icon: <FileText className="h-4 w-4" /> },
    { id: 'certificates', label: 'Certificados', icon: <Award className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notificações', icon: <Bell className="h-4 w-4" /> },
    { id: 'messages', label: 'Mensagens', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'suggestions', label: 'Sugestões', icon: <Lightbulb className="h-4 w-4" /> },
    { id: 'support', label: 'Pedidos de Apoio', icon: <ShieldAlert className="h-4 w-4" /> },
    { id: 'settings', label: 'Configurações', icon: <Settings className="h-4 w-4" /> },
  ];

  const isStaff = ['administrador', 'superadministrador', 'coordenador', 'editor'].includes(
    session.user.role,
  );
  const verifyUrl = session.card
    ? `${window.location.origin}/#verificar/${session.card.verificationToken}`
    : '';

  const completedCerts =
    data?.enrollments.filter((en) => en.status === 'Concluído' && en.certificateCode) ?? [];

  return (
    <div className="pt-16 min-h-screen bg-[#F8F7FB]">
      {/* Workspace Top Bar */}
      <div className="border-b border-stone-200 bg-white no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs text-stone-500">Área Privada de Membros · Perfil: {session.user.role}</p>
            <h1 className="text-lg font-bold text-stone-950">{session.user.displayName}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectArea('public')}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              Portal Público
            </button>
            {(session.partner || session.user.role === 'parceiro') && (
              <button
                type="button"
                onClick={() => onSelectArea('partner')}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Área de Parceiros
              </button>
            )}
            {isStaff && (
              <button
                type="button"
                onClick={() => onSelectArea('admin')}
                className="rounded-lg bg-[#4C1D95] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3B0764]"
              >
                Painel Administrativo
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await logOut();
                onSelectArea('public');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Menu */}
          <aside className="lg:col-span-3 no-print">
            <div className="rounded-xl border border-stone-200 bg-white p-2 flex lg:flex-col gap-1 overflow-x-auto">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tab === item.id
                      ? 'bg-[#4C1D95] text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.id === 'notifications' && session.unreadNotifications > 0 && (
                    <span className="ml-auto font-mono text-xs opacity-90 tabular-nums">
                      ({session.unreadNotifications})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-9 space-y-6">
            {loading && !data ? (
              <div className="rounded-xl border border-stone-200 bg-white p-8 text-sm text-stone-500">
                A carregar a sua área de membro...
              </div>
            ) : (
              <>
                {/* VISÃO GERAL */}
                {tab === 'overview' && (
                  <div className="space-y-6">
                    {!data?.isApprovedMember && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                        <h2 className="text-base font-semibold text-stone-900">
                          Estado da Adesão:{' '}
                          {session.membership ? session.membership.status : 'Ainda não solicitada'}
                        </h2>
                        <p className="mt-1 text-sm text-stone-700">
                          {session.membership?.status === 'pendente'
                            ? 'A sua candidatura foi recebida e encontra-se em análise pela administração para emissão do Cartão Digital.'
                            : 'Para receber o seu Cartão Digital de Membro ORERA e acesso completo a documentos internos, submeta a sua candidatura.'}
                        </p>
                        {!session.membership && (
                          <button
                            type="button"
                            onClick={onOpenAuth}
                            className="mt-3 rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764]"
                          >
                            Candidatar-me a Membro / Voluntária
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div className="rounded-xl border border-stone-200 bg-white p-4">
                        <p className="text-xs text-stone-500">Cartão Digital</p>
                        <p className="mt-1 font-mono text-sm font-bold text-stone-950">
                          {session.card ? session.card.cardNumber : 'Pendente'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-stone-200 bg-white p-4">
                        <p className="text-xs text-stone-500">Formações Inscritas</p>
                        <p className="mt-1 font-mono text-2xl font-bold text-stone-950 tabular-nums">
                          {data?.enrollments.length ?? 0}
                        </p>
                      </div>
                      <div className="rounded-xl border border-stone-200 bg-white p-4">
                        <p className="text-xs text-stone-500">Certificados</p>
                        <p className="mt-1 font-mono text-2xl font-bold text-stone-950 tabular-nums">
                          {completedCerts.length}
                        </p>
                      </div>
                      <div className="rounded-xl border border-stone-200 bg-white p-4">
                        <p className="text-xs text-stone-500">Notificações</p>
                        <p className="mt-1 font-mono text-2xl font-bold text-[#4C1D95] tabular-nums">
                          {session.unreadNotifications}
                        </p>
                      </div>
                    </div>

                    {data && data.announcements.length > 0 && (
                      <div className="rounded-xl border border-stone-200 bg-white p-6">
                        <h2 className="text-base font-semibold text-stone-950">
                          Comunicados Internos
                        </h2>
                        <div className="mt-4 divide-y divide-stone-100">
                          {data.announcements.map((ann) => (
                            <div key={ann.id} className="py-3">
                              <p className="text-sm font-semibold text-stone-900">{ann.title}</p>
                              <p className="mt-1 text-sm text-stone-600">{ann.content}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* MEU PERFIL */}
                {tab === 'profile' && (
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-xl border border-stone-200 bg-white p-6 space-y-4"
                  >
                    <h2 className="text-xl font-semibold text-stone-950">Meu Perfil</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Nome Completo
                        </label>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Telemóvel
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Província
                        </label>
                        <input
                          type="text"
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Distrito / Cidade
                        </label>
                        <input
                          type="text"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        URL da Fotografia de Perfil (para Cartão Digital)
                      </label>
                      <input
                        type="url"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Biografia / Apresentação
                      </label>
                      <textarea
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="space-y-2 border-t border-stone-200 pt-4 text-sm text-stone-700">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={photoConsent}
                          onChange={(e) => setPhotoConsent(e.target.checked)}
                        />
                        <span>Autorizo a utilização institucional da minha imagem fotográfica.</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isMinor}
                          onChange={(e) => setIsMinor(e.target.checked)}
                        />
                        <span>Sou menor de 18 anos (aplica proteção reforçada de dados).</span>
                      </label>
                      {isMinor && (
                        <label className="flex items-center gap-2 pl-5">
                          <input
                            type="checkbox"
                            checked={guardianConsent}
                            onChange={(e) => setGuardianConsent(e.target.checked)}
                          />
                          <span>Consentimento verificado do encarregado de educação.</span>
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="rounded-lg bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764]"
                    >
                      Guardar Alterações
                    </button>
                  </form>
                )}

                {/* MEU CARTÃO DIGITAL */}
                {tab === 'card' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 no-print">
                      <div>
                        <h2 className="text-xl font-semibold text-stone-950">
                          Cartão Digital de Membro
                        </h2>
                        <p className="text-xs text-stone-500">
                          QR Code de verificação de autenticidade sem exposição de dados privados.
                        </p>
                      </div>
                      {session.card && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onVerifyCardToken(session.card!.verificationToken)}
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                          >
                            Testar Verificação Pública
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4C1D95] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Imprimir
                          </button>
                        </div>
                      )}
                    </div>

                    {!session.card ? (
                      <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 p-6 text-sm text-stone-600">
                        O cartão digital é emitido automaticamente assim que a sua adesão for
                        aprovada pela administração.
                      </div>
                    ) : (
                      <div className="mt-6 mx-auto max-w-md overflow-hidden rounded-2xl border border-purple-200 bg-gradient-to-br from-white via-[#FBF9F5] to-purple-50 p-6 shadow-md">
                        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                          <OreraLogo variant="header" />
                          <span className="font-mono text-xs font-semibold uppercase text-[#4C1D95]">
                            {session.card.status}
                          </span>
                        </div>

                        <div className="mt-5 flex items-center gap-4">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 flex items-center justify-center">
                            {session.user.avatarUrl ? (
                              <img
                                src={session.user.avatarUrl}
                                alt={session.user.displayName}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <User className="h-8 w-8 text-stone-400" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase text-[#4C1D95]">
                              {session.user.role}
                            </p>
                            <h3 className="text-lg font-bold text-stone-950">
                              {session.user.displayName}
                            </h3>
                            <p className="mt-1 font-mono text-xs font-semibold text-stone-700 tabular-nums">
                              ID: {session.card.cardNumber}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 flex items-center justify-between gap-4 border-t border-stone-200 pt-4 text-xs text-stone-600">
                          <div className="space-y-1 tabular-nums">
                            <p>
                              <span className="font-semibold text-stone-800">Adesão:</span>{' '}
                              {new Date(session.card.issuedAt).toLocaleDateString('pt-PT')}
                            </p>
                            <p>
                              <span className="font-semibold text-stone-800">Validade:</span>{' '}
                              {new Date(session.card.expiresAt).toLocaleDateString('pt-PT')}
                            </p>
                          </div>
                          <div className="rounded-lg border border-stone-200 bg-white p-2">
                            <QRCodeSVG value={verifyUrl} size={78} level="M" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ACTIVIDADES */}
                {tab === 'activities' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <h2 className="text-xl font-semibold text-stone-950">
                      Actividades Associativas
                    </h2>
                    <div className="mt-4 divide-y divide-stone-200">
                      {(data?.activities ?? []).map((act) => (
                        <div key={act.id} className="py-4">
                          <p className="text-xs text-stone-500 tabular-nums">
                            {act.activityDate} · {act.location} · {act.status}
                          </p>
                          <h3 className="mt-1 text-base font-semibold text-stone-900">
                            {act.title}
                          </h3>
                          <p className="mt-1 text-sm text-stone-600">{act.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* EVENTOS */}
                {tab === 'events' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <h2 className="text-xl font-semibold text-stone-950">Eventos Disponíveis</h2>
                    <div className="mt-4 divide-y divide-stone-200">
                      {(data?.events ?? []).map((ev) => (
                        <div key={ev.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <p className="text-xs text-stone-500 tabular-nums">
                              {ev.eventDate} {ev.eventTime} · {ev.location}
                            </p>
                            <h3 className="text-base font-semibold text-stone-900">{ev.title}</h3>
                            <p className="text-xs text-stone-600">{ev.description}</p>
                          </div>
                          <span className="text-xs font-semibold text-[#4C1D95]">{ev.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* FORMAÇÕES */}
                {tab === 'courses' && (
                  <div className="space-y-4">
                    {(data?.courses ?? []).map((course) => {
                      const enrollment = data?.enrollments.find((e) => e.courseId === course.id);
                      return (
                        <div
                          key={course.id}
                          className="rounded-xl border border-stone-200 bg-white p-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <p className="text-xs text-stone-500">
                                {course.category} · {course.durationHours}h · Formador:{' '}
                                {course.instructorName}
                              </p>
                              <h3 className="mt-1 text-lg font-semibold text-stone-950">
                                {course.title}
                              </h3>
                              <p className="mt-1 text-sm text-stone-600">{course.description}</p>
                            </div>
                            {!enrollment ? (
                              <button
                                type="button"
                                onClick={() => handleEnrollCourse(course.id)}
                                className="rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764]"
                              >
                                Inscrever-me
                              </button>
                            ) : (
                              <div className="text-right tabular-nums">
                                <span className="font-mono text-sm font-bold text-[#4C1D95]">
                                  {enrollment.progressPercent}%
                                </span>
                                <p className="text-xs text-stone-500">{enrollment.status}</p>
                              </div>
                            )}
                          </div>

                          {enrollment && (
                            <div className="mt-4 space-y-2 border-t border-stone-100 pt-4">
                              <p className="text-xs font-semibold text-stone-800">
                                Módulos do Curso (marque os módulos concluídos para emitir o
                                certificado):
                              </p>
                              {course.modulesJson.map((mod) => {
                                const done = enrollment.completedModules?.includes(mod.id);
                                return (
                                  <label
                                    key={mod.id}
                                    className="flex items-start gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={done}
                                      onChange={() => handleToggleModule(course.id, mod.id)}
                                      className="mt-1"
                                    />
                                    <div>
                                      <p className="text-sm font-medium text-stone-900">
                                        {mod.title} ({mod.duration})
                                      </p>
                                      <p className="text-xs text-stone-600">{mod.summary}</p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* DOCUMENTOS */}
                {tab === 'documents' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <h2 className="text-xl font-semibold text-stone-950">Biblioteca Documental</h2>
                    <div className="mt-4 divide-y divide-stone-200">
                      {(data?.documents ?? []).map((doc) => (
                        <div key={doc.id} className="py-4">
                          <p className="text-xs text-stone-500">
                            {doc.category} · Visibilidade: {doc.visibility}
                          </p>
                          <h3 className="mt-1 text-base font-semibold text-stone-900">
                            {doc.title}
                          </h3>
                          <p className="mt-1 text-sm text-stone-600">{doc.description}</p>
                          {doc.contentSummary && (
                            <p className="mt-2 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
                              {doc.contentSummary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CERTIFICADOS */}
                {tab === 'certificates' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <h2 className="text-xl font-semibold text-stone-950">Meus Certificados</h2>
                    {completedCerts.length === 0 ? (
                      <p className="mt-4 text-sm text-stone-600">
                        Conclua 100% dos módulos de uma formação para gerar automaticamente o seu
                        certificado digital.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-4">
                        {completedCerts.map((cert) => {
                          const course = data?.courses.find((c) => c.id === cert.courseId);
                          return (
                            <div
                              key={cert.id}
                              className="rounded-xl border border-purple-200 bg-[#FBF9F5] p-6"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-[#4C1D95]">
                                  CERTIFICADO DE CONCLUSÃO · ORERA
                                </span>
                                <span className="font-mono text-xs text-stone-600">
                                  {cert.certificateCode}
                                </span>
                              </div>
                              <h3 className="mt-3 text-xl font-bold text-stone-950">
                                {course?.title}
                              </h3>
                              <p className="mt-2 text-sm text-stone-700">
                                Conferido a <strong>{session.user.displayName}</strong> pela
                                conclusão integral da formação ({course?.durationHours} horas).
                              </p>
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white no-print"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Imprimir Certificado
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* NOTIFICAÇÕES */}
                {tab === 'notifications' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6">
                    <h2 className="text-xl font-semibold text-stone-950">Notificações</h2>
                    {(data?.notifications.length ?? 0) === 0 ? (
                      <p className="mt-4 text-sm text-stone-500">Sem notificações de momento.</p>
                    ) : (
                      <div className="mt-4 divide-y divide-stone-200">
                        {data?.notifications.map((n) => (
                          <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-stone-900">{n.title}</p>
                              <p className="text-sm text-stone-600">{n.message}</p>
                            </div>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleReadNotification(n.id)}
                                className="text-xs font-semibold text-[#4C1D95] whitespace-nowrap"
                              >
                                Marcar como lida
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* MENSAGENS */}
                {tab === 'messages' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleSendMessage}
                      className="rounded-xl border border-stone-200 bg-white p-6 space-y-4"
                    >
                      <h2 className="text-xl font-semibold text-stone-950">
                        Enviar Mensagem Interna à Coordenação
                      </h2>
                      <input
                        type="text"
                        required
                        value={msgSubject}
                        onChange={(e) => setMsgSubject(e.target.value)}
                        placeholder="Assunto *"
                        className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
                      />
                      <textarea
                        required
                        rows={3}
                        value={msgBody}
                        onChange={(e) => setMsgBody(e.target.value)}
                        placeholder="Escreva a sua mensagem..."
                        className="w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Enviar Mensagem
                      </button>
                    </form>

                    <div className="rounded-xl border border-stone-200 bg-white p-6">
                      <h3 className="text-base font-semibold text-stone-950">
                        Mensagens Enviadas
                      </h3>
                      <div className="mt-3 divide-y divide-stone-100">
                        {(data?.messages ?? []).map((m) => (
                          <div key={m.id} className="py-3">
                            <p className="text-sm font-semibold text-stone-900">{m.subject}</p>
                            <p className="text-sm text-stone-600">{m.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUGESTÕES */}
                {tab === 'suggestions' && (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleSendSuggestion}
                      className="rounded-xl border border-stone-200 bg-white p-6 space-y-4"
                    >
                      <h2 className="text-xl font-semibold text-stone-950">Caixa de Sugestões</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <select
                          value={sugCategory}
                          onChange={(e) => setSugCategory(e.target.value)}
                          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        >
                          <option value="Melhoria">Melhoria na Plataforma</option>
                          <option value="Actividade">Nova Actividade Comunitária</option>
                          <option value="Formação">Tema de Formação</option>
                        </select>
                        <input
                          type="text"
                          required
                          value={sugTitle}
                          onChange={(e) => setSugTitle(e.target.value)}
                          placeholder="Título da sugestão *"
                          className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <textarea
                        required
                        rows={3}
                        value={sugDesc}
                        onChange={(e) => setSugDesc(e.target.value)}
                        placeholder="Descreva a sua proposta..."
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Submeter Sugestão
                      </button>
                    </form>
                  </div>
                )}

                {/* PEDIDOS DE APOIO */}
                {tab === 'support' && (
                  <div className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-semibold text-stone-950">
                          Pedidos de Apoio e Socorro
                        </h2>
                        <p className="text-xs text-stone-500">
                          Canal confidencial para apoio psicossocial, jurídico ou situações de risco.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenSOS}
                        className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        Novo Pedido de Socorro
                      </button>
                    </div>
                    <div className="divide-y divide-stone-200">
                      {(data?.supportRequests ?? []).length === 0 ? (
                        <p className="py-4 text-sm text-stone-500">
                          Nenhum pedido registado com esta conta.
                        </p>
                      ) : (
                        data?.supportRequests.map((sr) => (
                          <div key={sr.id} className="py-3 flex items-center justify-between">
                            <div>
                              <p className="font-mono text-sm font-semibold text-stone-900">
                                {sr.referenceCode}
                              </p>
                              <p className="text-xs text-stone-600">
                                {sr.violenceType} · Urgência: {sr.urgency}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-[#4C1D95]">{sr.status}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* CONFIGURAÇÕES */}
                {tab === 'settings' && (
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-xl border border-stone-200 bg-white p-6 space-y-4"
                  >
                    <h2 className="text-xl font-semibold text-stone-950">
                      Preferências de Notificação e Conta
                    </h2>
                    <div className="space-y-3 text-sm text-stone-700">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={prefs.emailAlerts}
                          onChange={(e) =>
                            setPrefs((p) => ({ ...p, emailAlerts: e.target.checked }))
                          }
                        />
                        <span>Receber alertas gerais e comunicados da associação</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={prefs.eventAlerts}
                          onChange={(e) =>
                            setPrefs((p) => ({ ...p, eventAlerts: e.target.checked }))
                          }
                        />
                        <span>Alertas de novos eventos e encontros</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={prefs.trainingAlerts}
                          onChange={(e) =>
                            setPrefs((p) => ({ ...p, trainingAlerts: e.target.checked }))
                          }
                        />
                        <span>Alertas de novas formações disponíveis</span>
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Guardar Preferências
                    </button>
                  </form>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
