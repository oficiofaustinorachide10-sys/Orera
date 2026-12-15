import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch } from './lib/firebase';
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
import type { PublicBootstrapData, SessionData } from './types/orera';

export default function App() {
  const [publicData, setPublicData] = useState<PublicBootstrapData>(FALLBACK_PUBLIC_DATA);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [session, setSession] = useState<SessionData | null>(null);
  const [activeArea, setActiveArea] = useState<WorkspaceArea>('public');
  const [activePublicPage, setActivePublicPage] = useState<PublicPage>('home');

  const [sosOpen, setSosOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);

  const fetchPublicBootstrap = useCallback(async () => {
    try {
      setPublicError(null);
      const res = await fetch('./api/public/bootstrap');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        // Static hosting fallback (e.g. GitHub Pages without Express backend)
        setPublicData(FALLBACK_PUBLIC_DATA);
        return;
      }
      const json = (await res.json()) as PublicBootstrapData;
      setPublicData(json);
    } catch {
      // Keep fallback data visible rather than blanking the page
      setPublicData(FALLBACK_PUBLIC_DATA);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth || !auth.currentUser) {
      setSession(null);
      return;
    }
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = (await res.json()) as SessionData;
        setSession(data);
      }
    } catch (err) {
      console.error('Session refresh failed:', err);
    }
  }, []);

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
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await refreshSession();
      } else {
        setSession(null);
        setActiveArea('public');
      }
    });
    return () => unsub();
  }, [refreshSession]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Header
        activeArea={activeArea}
        activePublicPage={activePublicPage}
        session={session}
        onNavigatePublic={setActivePublicPage}
        onSelectArea={setActiveArea}
        onOpenSOS={() => setSosOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <div className="flex-1">
        {publicError && activeArea === 'public' && (
          <div className="pt-20 px-4 max-w-3xl mx-auto">
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center justify-between gap-4">
              <span>{publicError}</span>
              <button
                type="button"
                onClick={fetchPublicBootstrap}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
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
                <div className="h-64 rounded-2xl bg-stone-200/70 animate-pulse" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="h-40 rounded-xl bg-stone-200/70 animate-pulse" />
                  <div className="h-40 rounded-xl bg-stone-200/70 animate-pulse" />
                  <div className="h-40 rounded-xl bg-stone-200/70 animate-pulse" />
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
