import {
  ensureSupabaseClient,
  getSupabaseAccessToken,
  getSupabaseClient,
  isInIframe,
  isSupabaseConfigured,
  signInWithGoogleSupabase,
  signOutSupabase,
} from './supabase';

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

export async function ensureAuthInitialized(): Promise<boolean> {
  const sb = await ensureSupabaseClient();
  return Boolean(sb);
}

export function isAuthConfigured(): boolean {
  return isSupabaseConfigured();
}

export function isEmbeddedPreview(): boolean {
  return isInIframe();
}

export function signInWithGoogle(): Promise<GoogleAuthOutcome> {
  return signInWithGoogleSupabase();
}

export async function signInWithGoogleDirectRedirect(): Promise<void> {
  const sb = (await ensureSupabaseClient()) ?? getSupabaseClient();
  if (!sb) {
    const err = new Error(
      'Supabase Auth ainda não está configurado neste ambiente.',
    ) as Error & { code?: string };
    err.code = 'supabase/not-configured';
    throw err;
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;
}

export function formatGoogleAuthError(err: unknown): {
  message: string;
  canRetryRedirect: boolean;
  suggestNewTab: boolean;
  notConfigured: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message?: unknown }).message || '')
      : '';

  if (code === 'supabase/not-configured') {
    return {
      message:
        'A autenticação Google via Supabase ainda não tem as credenciais configuradas neste ambiente (SUPABASE_URL e SUPABASE_ANON_KEY).',
      canRetryRedirect: false,
      suggestNewTab: false,
      notConfigured: true,
    };
  }

  if (/provider is not enabled|unsupported provider/i.test(rawMessage)) {
    return {
      message:
        'O provedor Google ainda não está activado no painel do Supabase (Authentication → Providers → Google).',
      canRetryRedirect: false,
      suggestNewTab: false,
      notConfigured: false,
    };
  }

  if (/network|fetch/i.test(rawMessage)) {
    return {
      message:
        'Sem ligação à internet para contactar o servidor Supabase/Google. Verifique a sua rede e tente novamente.',
      canRetryRedirect: false,
      suggestNewTab: false,
      notConfigured: false,
    };
  }

  return {
    message: rawMessage || 'Não foi possível concluir a autenticação Google via Supabase.',
    canRetryRedirect: !isInIframe(),
    suggestNewTab: isInIframe(),
    notConfigured: false,
  };
}

export async function logOut(): Promise<void> {
  await signOutSupabase();
}

export async function getCurrentAccessToken(): Promise<string | null> {
  return getSupabaseAccessToken();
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
  let unsubscribeSupabase: (() => void) | null = null;

  const emit = async () => {
    const ok = await hasActiveAuthSession();
    if (active) callback(ok);
  };

  void ensureSupabaseClient().then((sb) => {
    if (!active) return;
    if (sb) {
      const { data } = sb.auth.onAuthStateChange(() => {
        void emit();
      });
      unsubscribeSupabase = () => data.subscription.unsubscribe();
    }
    void emit();
  });

  return () => {
    active = false;
    if (unsubscribeSupabase) unsubscribeSupabase();
  };
}
