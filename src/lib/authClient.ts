import { onAuthStateChanged } from 'firebase/auth';
import {
  auth as firebaseAuth,
  isRunningInIframe,
  logOut as logOutFirebase,
  signInWithGoogle as signInWithGoogleFirebase,
  signInWithGoogleRedirect as signInWithGoogleRedirectFirebase,
  waitForRedirectSignIn,
} from './firebase';
import {
  getSupabaseAccessToken,
  isSupabaseConfigured,
  signInWithGoogleSupabase,
  signOutSupabase,
  supabase,
} from './supabase';

export const activeGoogleAuthProvider: 'supabase' | 'firebase-fallback' = isSupabaseConfigured
  ? 'supabase'
  : 'firebase-fallback';

export type GoogleAuthOutcome =
  | { status: 'signed-in' }
  | { status: 'redirecting' }
  | { status: 'needs-new-tab'; redirectUrl: string };

export function getDirectGoogleAuthUrl(): string {
  if (typeof window === 'undefined') return '?auth=google';
  const url = new URL(window.location.href);
  url.searchParams.set('auth', 'google');
  return url.toString();
}

export function signInWithGoogle(): Promise<GoogleAuthOutcome> {
  if (isSupabaseConfigured && supabase) {
    return signInWithGoogleSupabase();
  }
  return signInWithGoogleFirebase().then((res) =>
    res.status === 'needs-new-tab'
      ? { status: 'needs-new-tab', redirectUrl: getDirectGoogleAuthUrl() }
      : res,
  );
}

export async function signInWithGoogleDirectRedirect(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await signInWithGoogleSupabase();
    return;
  }
  await signInWithGoogleRedirectFirebase();
}

export function isEmbeddedPreview(): boolean {
  return isRunningInIframe();
}

export function formatGoogleAuthError(err: unknown): {
  message: string;
  canRetryRedirect: boolean;
  suggestNewTab: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message?: unknown }).message || '')
      : '';

  if (code === 'auth/popup-closed-by-user') {
    return {
      message:
        'A janela de autenticação Google foi fechada antes de concluir. Clique novamente em Continuar com Conta Google.',
      canRetryRedirect: !isRunningInIframe(),
      suggestNewTab: isRunningInIframe(),
    };
  }

  if (code === 'auth/cancelled-popup-request') {
    return {
      message: 'Já existe uma tentativa de início de sessão em curso. Aguarde um instante.',
      canRetryRedirect: false,
      suggestNewTab: false,
    };
  }

  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return {
      message: `O domínio "${host}" ainda não está autorizado para início de sessão Google.`,
      canRetryRedirect: false,
      suggestNewTab: false,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      message: 'Sem ligação à internet para contactar o Google. Verifique a sua ligação e tente novamente.',
      canRetryRedirect: false,
      suggestNewTab: false,
    };
  }

  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return {
      message: isRunningInIframe()
        ? 'Este navegador bloqueou a janela do Google dentro da pré-visualização. Abra num separador seguro para sincronizar num clique.'
        : 'Não foi possível abrir a janela do Google. Clique abaixo para entrar por redirecionamento directo.',
      canRetryRedirect: !isRunningInIframe(),
      suggestNewTab: isRunningInIframe(),
    };
  }

  return {
    message:
      rawMessage && !rawMessage.includes('Firebase:')
        ? rawMessage
        : 'Não foi possível concluir a sincronização com a conta Google. Tente novamente.',
    canRetryRedirect: !isRunningInIframe(),
    suggestNewTab: isRunningInIframe(),
  };
}

export async function logOut(): Promise<void> {
  await Promise.allSettled([signOutSupabase(), logOutFirebase()]);
}

export async function getCurrentAccessToken(): Promise<string | null> {
  await waitForRedirectSignIn();
  if (isSupabaseConfigured && supabase) {
    const supaToken = await getSupabaseAccessToken();
    if (supaToken) return supaToken;
  }
  if (firebaseAuth) {
    await firebaseAuth.authStateReady();
    if (firebaseAuth.currentUser) {
      return firebaseAuth.currentUser.getIdToken();
    }
  }
  return null;
}

export async function hasActiveAuthSession(): Promise<boolean> {
  const token = await getCurrentAccessToken();
  return Boolean(token);
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getCurrentAccessToken();
  if (!token) {
    throw new Error('É necessário iniciar sessão para continuar.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export function subscribeAuthChanges(callback: (signedIn: boolean) => void): () => void {
  let active = true;

  const emit = async () => {
    const ok = await hasActiveAuthSession();
    if (active) callback(ok);
  };

  const unsubs: Array<() => void> = [];

  if (supabase) {
    const { data } = supabase.auth.onAuthStateChange(() => {
      void emit();
    });
    unsubs.push(() => data.subscription.unsubscribe());
  }

  if (firebaseAuth) {
    const unsubFb = onAuthStateChanged(firebaseAuth, () => {
      void emit();
    });
    unsubs.push(unsubFb);
  }

  void waitForRedirectSignIn().finally(() => {
    void emit();
  });

  return () => {
    active = false;
    for (const u of unsubs) u();
  };
}
