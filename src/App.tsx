import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  authFetch,
  hasActiveAuthSession,
  isEmbeddedPreview,
  signInWithGoogleDirectRedirect,
  subscribeAuthChanges,
} from './lib/authClient';
import { AdminWorkspace } from './components/AdminWorkspace';
import { AuthModal } from './components/AuthModal';
import { CardVerifyView } from './components/CardVerifyView';
import { Footer } from './components/Footer';
import { Header, type PublicPage, type WorkspaceArea } from './components/Header';
import { MemberWorkspace } from './components/MemberWorkspace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PartnerWorkspace } from './components/PartnerWorkspace';
import { PublicPortal } from './components/PublicPortal';
import { SOSModal } from './components/SOSModal';
import { FALLBACK_PUBLIC_DATA } from './data/fallbackPublicData';
import type { NotificationItem, PublicBootstrapData, SessionData } from './types/orera';

export default function App() {
  const [publicData, setPublicData] = useState<PublicBootstrapData>(FALLBACK_PUBLIC_DATA);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [session, setSession] = useState<SessionData | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const seenNotifIdsRef = useRef<Set<number>>(new Set());

  const [activeArea, setActiveArea] = useState<WorkspaceArea>('public');
  const [activePublicPage, setActivePublicPage] = useState<PublicPage>('home');

  const [sosOpen, setSosOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [verifyToken, setVerifyToken] = useState<string | null>(null);

  const fetchPublicBootstrap = useCallback(async () => {
    try {
      setPublicError(null);
      const signedIn = await hasActiveAuthSession();
      const res = signedIn
        ? await authFetch('./api/public/bootstrap').catch(() => fetch('./api/public/bootstrap'))
        : await fetch('./api/public/bootstrap');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setPublicData(FALLBACK_PUBLIC_DATA);
        return;
      }
      const json = (await res.json()) as PublicBootstrapData;
      setPublicData(json);
    } catch {
      setPublicData(FALLBACK_PUBLIC_DATA);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const signedIn = await hasActiveAuthSession();
    if (!signedIn) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await authFetch('/api/notifications/me');
      if (res.ok) {
        const data = (await res.json()) as {
          notifications: NotificationItem[];
          unreadCount: number;
        };
        const items = data.notifications ?? [];
        // Emit native browser notification only for brand-new unread event alerts after initial load
        if (
          seenNotifIdsRef.current.size > 0 &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          for (const item of items) {
            if (!item.isRead && item.type === 'evento' && !seenNotifIdsRef.current.has(item.id)) {
              try {
                new Notification(item.title, { body: item.message });
              } catch {
                // Ignore Notification construction errors
              }
            }
          }
        }
        for (const item of items) {
          seenNotifIdsRef.current.add(item.id);
        }
        setNotifications(items);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      // Ignore transient notification fetch failure
    }
  }, []);

  const refreshInFlightRef = useRef<Promise<void> | null>(null);

  const refreshSession = useCallback(async () => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const task = (async () => {
      const signedIn = await hasActiveAuthSession();
      if (!signedIn) {
        setSession(null);
        setNotifications([]);
        setUnreadCount(0);
        return;
      }
      try {
        const res = await authFetch('/api/me');
        if (res.ok) {
          const data = (await res.json()) as SessionData;
          setSession(data);
          await Promise.all([refreshNotifications(), fetchPublicBootstrap()]);
        }
      } catch (err) {
        console.error('Session refresh failed:', err);
      }
    })().finally(() => {
      refreshInFlightRef.current = null;
    });

    refreshInFlightRef.current = task;
    return task;
  }, [fetchPublicBootstrap, refreshNotifications]);

  useEffect(() => {
    fetchPublicBootstrap();
  }, [fetchPublicBootstrap]);

  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#verificar/')) {
        setVerifyToken(hash.replace('#verificar/', '').trim());
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  useEffect(() => {
    const unsub = subscribeAuthChanges(async (signedIn) => {
      if (signedIn) {
        await refreshSession();
      } else {
        setSession(null);
        setNotifications([]);
        setUnreadCount(0);
        setActiveArea('public');
      }
    });
    return () => unsub();
  }, [refreshSession]);

  // If opened in a top-level tab with ?auth=google, launch direct redirect login automatically
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('auth') !== 'google') return;
    url.searchParams.delete('auth');
    window.history.replaceState(null, '', url.toString());

    if (!isEmbeddedPreview()) {
      void hasActiveAuthSession().then((signedIn) => {
        if (!signedIn) {
          void signInWithGoogleDirectRedirect().catch(() => {
            setAuthOpen(true);
          });
        }
      });
    }
  }, []);

  // Periodically check for new event update notifications while signed in
  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      void refreshNotifications();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [session, refreshNotifications]);

  const handleMarkNotificationRead = async (id: number) => {
    await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await refreshNotifications();
  };

  const handleMarkAllNotificationsRead = async () => {
    await authFetch('/api/notifications/read-all', { method: 'PATCH' });
    await refreshNotifications();
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{ kind: string; title: string; page: PublicPage }> = [];
    for (const p of publicData.projects) {
      if (p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) {
        items.push({ kind: 'Projecto', title: p.title, page: 'projects' });
      }
    }
    for (const n of publicData.news) {
      if (n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q)) {
        items.push({ kind: 'Notícia', title: n.title, page: 'news' });
      }
    }
    for (const ev of publicData.events) {
      if (ev.title.toLowerCase().includes(q) || ev.description.toLowerCase().includes(q)) {
        items.push({ kind: 'Evento', title: ev.title, page: 'events' });
      }
    }
    for (const pt of publicData.partners) {
      if (pt.organizationName.toLowerCase().includes(q) || pt.sector.toLowerCase().includes(q)) {
        items.push({ kind: 'Parceiro', title: pt.organizationName, page: 'partners' });
      }
    }
    return items.slice(0, 8);
  }, [publicData, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1917]">
      <Header
        activeArea={activeArea}
        activePublicPage={activePublicPage}
        session={session}
        notifications={notifications}
        unreadCount={unreadCount}
        onNavigatePublic={setActivePublicPage}
        onSelectArea={setActiveArea}
        onOpenSOS={() => setSosOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
      />

      <div className="flex-1">
        {publicError && activeArea === 'public' && (
          <div className="pt-24 px-4 max-w-3xl mx-auto">
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center justify-between gap-4">
              <span>{publicError}</span>
              <button
                type="button"
                onClick={fetchPublicBootstrap}
                className="rounded-full bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        )}

        {activeArea === 'public' && (
          <>
            {loadingPublic && !publicData.settings ? (
              <div className="pt-24 mx-auto max-w-7xl px-4 py-12 space-y-6">
                <div className="h-64 rounded-2xl bg-purple-100/60 animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="h-40 rounded-xl bg-purple-100/60 animate-pulse" />
                  <div className="h-40 rounded-xl bg-purple-100/60 animate-pulse" />
                  <div className="h-40 rounded-xl bg-purple-100/60 animate-pulse" />
                </div>
              </div>
            ) : (
              <PublicPortal
                data={publicData}
                activePage={activePublicPage}
                session={session}
                onNavigate={setActivePublicPage}
                onOpenSOS={() => setSosOpen(true)}
                onOpenAuth={() => setAuthOpen(true)}
                onRefreshPublic={fetchPublicBootstrap}
              />
            )}
          </>
        )}

        {activeArea === 'member' && session && (
          <MemberWorkspace
            session={session}
            onSelectArea={setActiveArea}
            onOpenSOS={() => setSosOpen(true)}
            onOpenAuth={() => setAuthOpen(true)}
            onSessionRefresh={refreshSession}
            onVerifyCardToken={(token) => setVerifyToken(token)}
          />
        )}

        {activeArea === 'partner' && session && (
          <PartnerWorkspace
            session={session}
            onSelectArea={setActiveArea}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}

        {activeArea === 'admin' && session && (
          <AdminWorkspace
            session={session}
            publicData={publicData}
            onSelectArea={setActiveArea}
            onRefreshPublic={fetchPublicBootstrap}
          />
        )}
      </div>

      {activeArea === 'public' && (
        <Footer
          settings={publicData.settings}
          onNavigatePublic={setActivePublicPage}
          onOpenSOS={() => setSosOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
        />
      )}

      <SOSModal isOpen={sosOpen} onClose={() => setSosOpen(false)} />

      <AuthModal
        isOpen={authOpen}
        session={session}
        onClose={() => setAuthOpen(false)}
        onSessionRefresh={refreshSession}
      />

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#1E103C]/60 p-4 pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Pesquisar na plataforma ORERA"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl border border-purple-100">
            <div className="flex items-center gap-2 border-b border-purple-100 pb-3">
              <Search className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar projectos, notícias, eventos ou parceiros..."
                className="flex-1 text-sm text-stone-900 outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-full p-1 text-stone-500 hover:bg-purple-50"
                aria-label="Fechar pesquisa"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-purple-50">
              {!searchQuery.trim() ? (
                <p className="py-4 text-xs text-stone-500">
                  Escreva uma palavra-chave para pesquisar na plataforma.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="py-4 text-xs text-stone-500">
                  Sem resultados para &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={`${res.kind}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveArea('public');
                      setActivePublicPage(res.page);
                      setSearchOpen(false);
                      setSearchQuery('');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex w-full items-center justify-between py-2.5 text-left hover:bg-purple-50/70 px-2 rounded-lg"
                  >
                    <span className="text-sm font-medium text-[#2E1065]">{res.title}</span>
                    <span className="text-[11px] font-bold text-[#5B21B6] ml-3 shrink-0">
                      {res.kind}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {verifyToken && (
        <CardVerifyView
          token={verifyToken}
          onClose={() => {
            setVerifyToken(null);
            if (window.location.hash.startsWith('#verificar/')) {
              history.replaceState(null, '', window.location.pathname);
            }
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
